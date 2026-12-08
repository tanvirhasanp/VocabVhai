/**
 * Category-based Leaderboard & 7-Day (1-Week) Auto-Retention Engine.
 *
 * Categories:
 * - 'fixed': Official Fixed Examinations (Part 1–5, Complete 333-Word Grand Exam)
 * - 'custom': Custom Word Range Examinations (e.g. Words #15–#32, #100–#200, Repeat Mode)
 *
 * Retention:
 * - Every record expires 7 days (1 week) after submission (expiresAt = submittedAt + 7d).
 * - Expired records are purged from both localStorage and Firebase Firestore and replaced
 *   with fresh attempts.
 */

export const RETENTION_DAYS = 7;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function computeExpiresAt(submittedAtIso = new Date().toISOString()) {
  const baseMs = new Date(submittedAtIso).getTime();
  const safeMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  return new Date(safeMs + RETENTION_MS).toISOString();
}

export function isRecordExpired(record, nowMs = Date.now()) {
  if (!record) return true;
  const expiryIso = record.expiresAt || computeExpiresAt(record.submittedAt);
  const expiryMs = new Date(expiryIso).getTime();
  if (!Number.isFinite(expiryMs)) return false;
  return nowMs >= expiryMs;
}

export function filterActiveHistory(records = [], nowMs = Date.now()) {
  return (records || []).filter((record) => !isRecordExpired(record, nowMs));
}

export function formatTimeRemaining(expiresAtIso, nowMs = Date.now()) {
  const expiryMs = new Date(expiresAtIso).getTime();
  if (!Number.isFinite(expiryMs)) return '7d 0h left';
  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) return 'Expired';

  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  return hours > 0 ? `${hours}h left` : `${mins}m left`;
}

export function formatCleanTitle(text = '') {
  return String(text || '')
    .replace(/\bFixed\s+Set\b/gi, 'Set')
    .replace(/\bWords\s*#/gi, '')
    .replace(/#/g, '')
    .replace(/\(1–10\)/g, '(01–10)')
    .replace(/^1–10$/, '01–10')
    .trim();
}

export function formatSetNameOnly(text = '') {
  return formatCleanTitle(text)
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
}

export function resolveRecordCategory(record) {
  if (record?.examCategory === 'custom' || record?.examCategory === 'fixed') {
    return record.examCategory;
  }
  if (record?.selectedWordRange?.mode === 'custom') {
    return 'custom';
  }
  return 'fixed';
}

export function resolveWordRangeLabel(record) {
  if (record?.wordRangeLabel) return record.wordRangeLabel;
  const range = record?.selectedWordRange;
  if (range?.startWord && range?.endWord) {
    return `Words #${range.startWord}–#${range.endWord}`;
  }
  return 'Standard Set';
}

export function buildCategoryLeaderboard(
  records = [],
  { category = 'fixed', subFilter = 'all', nowMs = Date.now() } = {}
) {
  const active = filterActiveHistory(records, nowMs);

  const byCategory = active.filter(
    (record) => resolveRecordCategory(record) === category
  );

  const filtered = byCategory.filter((record) => {
    if (!subFilter || subFilter === 'all') return true;
    if (category === 'fixed') {
      return record.baseExamId === subFilter || record.examId === subFilter;
    }
    return resolveWordRangeLabel(record) === subFilter;
  });

  const sorted = [...filtered].sort((a, b) => {
    const pctDiff = (b.percentageRaw ?? b.percentage ?? 0) - (a.percentageRaw ?? a.percentage ?? 0);
    if (Math.abs(pctDiff) > 1e-9) return pctDiff;

    const scoreDiff = (b.finalScoreRaw ?? b.finalScore ?? 0) - (a.finalScoreRaw ?? a.finalScore ?? 0);
    if (Math.abs(scoreDiff) > 1e-9) return scoreDiff;

    const timeDiff = (a.timeSpentSeconds ?? 0) - (b.timeSpentSeconds ?? 0);
    if (timeDiff !== 0) return timeDiff;

    return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
  });

  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    examCategory: resolveRecordCategory(entry),
    wordRangeLabel: resolveWordRangeLabel(entry),
  }));
}

export function getLeaderboardFilterOptions(
  records = [],
  category = 'fixed',
  nowMs = Date.now()
) {
  const active = filterActiveHistory(records, nowMs).filter(
    (r) => resolveRecordCategory(r) === category
  );

  if (category === 'fixed') {
    const map = new Map();
    for (const r of active) {
      const key = r.baseExamId || r.examId;
      if (key && !map.has(key)) {
        map.set(key, formatCleanTitle(r.baseExamTitle || r.examTitle));
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }

  const rangeSet = new Set();
  for (const r of active) {
    rangeSet.add(resolveWordRangeLabel(r));
  }
  return Array.from(rangeSet).map((label) => ({ value: label, label }));
}
