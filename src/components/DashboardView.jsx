import React, { useMemo, useState } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Sliders,
  History,
  Award,
  ListChecks,
} from 'lucide-react';
import {
  FIXED_10_WORD_SETS,
  resolveFixedSetsSelection,
} from '../data/greVocabData';
import { formatPercentage, formatScore, roundToTwo } from '../utils/markingEngine';
import { formatSetNameOnly } from '../utils/leaderboard';

export default function DashboardView({
  exams,
  results,
  onStartExam,
  onEditExam,
  onViewResult,
  onNavigate,
}) {
  const publishedExams = exams.filter((e) => e.status === 'published');
  const [quickSetIds, setQuickSetIds] = useState([FIXED_10_WORD_SETS[0].id]);

  const defaultBaseExam = publishedExams[0] || exams[0];

  const quickSummary = useMemo(
    () => resolveFixedSetsSelection(quickSetIds),
    [quickSetIds]
  );

  const toggleQuickSet = (id) => {
    setQuickSetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalAttempts = results.length;
  const averagePercentage =
    totalAttempts > 0
      ? roundToTwo(results.reduce((acc, r) => acc + r.percentageRaw, 0) / totalAttempts)
      : null;

  const bestResult =
    totalAttempts > 0
      ? results.reduce((best, curr) =>
        curr.percentageRaw > best.percentageRaw ? curr : best
      )
      : null;

  const configuredPassResults = results.filter((r) => r.passStatus !== null);
  const passedCount = configuredPassResults.filter((r) => r.passStatus === 'PASS').length;
  const passRate =
    configuredPassResults.length > 0
      ? roundToTwo((passedCount / configuredPassResults.length) * 100)
      : null;

  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">VocabVhai</h1>
          <p className="page-desc">
            Practice Barron&apos;s High-Frequency GRE Vocabulary (333 Words) with Fixed
            10-Word Sets, Custom Word Ranges, and Dynamic Marking.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            className="btn btn-primary btn-hero-action"
            disabled={publishedExams.length === 0}
            onClick={() => publishedExams[0] && onStartExam(publishedExams[0], 'custom')}
          >
            <Play size={16} />
            Custom Range Exam
          </button>
          <button className="btn" onClick={() => onNavigate('leaderboard')}>
            <Award size={16} />
            Leaderboard
          </button>
          <button className="btn" onClick={() => onNavigate('history')}>
            <History size={16} />
            History ({results.length})
          </button>
        </div>
      </div>

      {/* Consistent Summary Stats from Stored Result Snapshots */}
      <div className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <div className="stat-label">Completed Attempts</div>
          <div className="stat-value mono">{totalAttempts}</div>
          <div className="stat-sub">Each stored with an immutable marking snapshot</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Average Percentage</div>
          <div
            className={`stat-value mono ${averagePercentage !== null && averagePercentage < 0 ? 'text-danger' : ''
              }`}
          >
            {averagePercentage !== null ? formatPercentage(averagePercentage) : '—'}
          </div>
          <div className="stat-sub">
            {bestResult
              ? `Best: ${formatPercentage(bestResult.percentage)}`
              : 'Take an exam to see your score'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Pass Rate</div>
          <div className="stat-value mono">
            {passRate !== null ? `${passRate.toFixed(1)}%` : '—'}
          </div>
          <div className="stat-sub">
            {configuredPassResults.length > 0
              ? `${passedCount} of ${configuredPassResults.length} exams with pass mark`
              : 'No pass-configured attempts yet'}
          </div>
        </div>
      </div>

      {/* Fixed 10-Word Sets (1-10, 11-20, ..., 331-333) & Merge Launcher */}
      {publishedExams.length > 0 && (
        <section className="card stack" style={{ gap: 14 }}>
          <div className="row-between">
            <div>
              <div className="row-gap" style={{ marginBottom: 4 }}>
                <ListChecks size={18} className="text-primary" />
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  Fixed 10-Word Sets (1–10, 11–20, ..., 331–333) &amp; Merge
                </h2>
              </div>
              <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
                Choose any 10-word set from the dropdown or click multiple sets to merge
                them (e.g. 1–10 + 11–20).
              </p>
            </div>
            <span className="pill pill-primary mono">
              {quickSummary.selectedSets.length} Set(s) • {quickSummary.totalWords} Words
            </span>
          </div>

          <div className="form-grid" style={{ alignItems: 'end' }}>
            <div className="field field-span-2">
              <label className="field-label">Select Fixed Set (Dropdown)</label>
              <select
                className="select"
                value={
                  quickSummary.selectedSets.length === 1
                    ? quickSummary.selectedSets[0].id
                    : ''
                }
                onChange={(e) => {
                  if (e.target.value) setQuickSetIds([e.target.value]);
                }}
              >
                {quickSummary.selectedSets.length !== 1 && (
                  <option value="">
                    Merged: {quickSummary.rangeSummary} ({quickSummary.totalWords} words)
                  </option>
                )}
                {FIXED_10_WORD_SETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — {s.firstWord} → {s.lastWord}
                  </option>
                ))}
              </select>
            </div>

            <div className="row-gap">
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={quickSummary.selectedSets.length === 0 || !defaultBaseExam}
                onClick={() =>
                  defaultBaseExam &&
                  onStartExam(defaultBaseExam, 'fixed', quickSetIds)
                }
              >
                <Play size={15} />
                Configure &amp; Start ({quickSummary.totalWords} Qs)
              </button>
            </div>
          </div>

          <div>
            <div className="row-between" style={{ marginBottom: 8 }}>
              <span className="field-label">
                Merge Sets (Click sets to combine: e.g. 1–10 + 11–20)
              </span>
              <div className="row-gap">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    setQuickSetIds(FIXED_10_WORD_SETS.map((s) => s.id))
                  }
                >
                  All 34 Sets
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setQuickSetIds([FIXED_10_WORD_SETS[0].id])}
                >
                  Reset (1–10)
                </button>
              </div>
            </div>
            <div className="set-chips-grid">
              {FIXED_10_WORD_SETS.map((s) => {
                const active = quickSetIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`set-chip ${active ? 'selected' : ''}`}
                    onClick={() => toggleQuickSet(s.id)}
                    title={`${s.label}: ${s.firstWord} → ${s.lastWord}`}
                  >
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {s.shortLabel}
                    </span>
                    <span className="set-chip-sub">Set {s.setNumber}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Recent Results Preview */}
      {results.length > 0 && (
        <section className="stack" style={{ gap: 14 }}>
          <div className="row-between">
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
              Recent Exam Results
            </h2>
            <button className="btn btn-sm" onClick={() => onNavigate('history')}>
              View All History
            </button>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Examination</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{formatSetNameOnly(r.examTitle)}</strong>
                    </td>
                    <td className="mono text-muted" style={{ fontSize: 13 }}>
                      {new Date(r.submittedAt).toLocaleDateString()}
                    </td>
                    <td
                      className={`mono ${r.finalScore < 0 ? 'text-danger' : ''}`}
                      style={{ fontWeight: 700 }}
                    >
                      {formatScore(r.finalScore)} / {formatScore(r.maximumPossibleMarks)}
                    </td>
                    <td
                      className={`mono ${r.percentage < 0 ? 'text-danger' : ''}`}
                      style={{ fontWeight: 700 }}
                    >
                      {formatPercentage(r.percentage)}
                    </td>
                    <td>
                      {r.passStatus === 'PASS' && (
                        <span className="pill pill-success">
                          <CheckCircle2 size={13} /> PASS
                        </span>
                      )}
                      {r.passStatus === 'FAIL' && (
                        <span className="pill pill-danger">
                          <XCircle size={13} /> FAIL
                        </span>
                      )}
                      {r.passStatus === null && <span className="pill">No Pass Rule</span>}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => onViewResult(r.id)}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
