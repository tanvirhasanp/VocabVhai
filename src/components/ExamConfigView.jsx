import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  AlertCircle,
  BookOpen,
  Shuffle,
  Repeat,
  CheckCircle2,
  User,
  Layers,
  ListChecks,
} from 'lucide-react';
import {
  ALL_GRE_WORDS,
  FIXED_10_WORD_SETS,
  QUICK_WORD_RANGES,
  WORD_RANGE_MAX,
  WORD_RANGE_MIN,
  generateMergedSetQuestions,
  generateWordRangeQuestions,
  getDefaultWordRangeForExam,
  resolveFixedSetsSelection,
  validateWordRange,
} from '../data/greVocabData';
import MarkingSummaryStrip from './MarkingSummaryStrip';
import {
  formatScore,
  normalizeMarkingConfig,
  validateMarkingConfig,
} from '../utils/markingEngine';

export default function ExamConfigView({
  exam,
  initialMode = 'fixed',
  initialSetIds = null,
  candidateName = '',
  onChangeCandidateName,
  onBack,
  onBeginExam,
}) {
  const defaultRange = useMemo(() => getDefaultWordRangeForExam(exam), [exam]);

  // Mode: 'fixed' (10-word sets dropdown + merge) or 'custom' (arbitrary 1-333 range)
  const [selectionMode, setSelectionMode] = useState(
    initialMode === 'custom' ? 'custom' : 'fixed'
  );

  // Fixed 10-word sets state (supports single dropdown or multi-set merge)
  const defaultFixedIds = useMemo(() => {
    if (Array.isArray(initialSetIds) && initialSetIds.length > 0) {
      return initialSetIds;
    }
    const matchingSets = FIXED_10_WORD_SETS.filter(
      (s) => s.start >= defaultRange.start && s.end <= defaultRange.end
    );
    return matchingSets.length > 0
      ? matchingSets.map((s) => s.id)
      : [FIXED_10_WORD_SETS[0].id];
  }, [initialSetIds, defaultRange]);

  const [selectedSetIds, setSelectedSetIds] = useState(defaultFixedIds);

  // Custom range state
  const [startInput, setStartInput] = useState(
    initialMode === 'custom' ? '1' : String(defaultRange.start)
  );
  const [endInput, setEndInput] = useState(
    initialMode === 'custom' ? '14' : String(defaultRange.end)
  );
  const [customFocused, setCustomFocused] = useState(initialMode === 'custom');

  // Shared practice options
  const [shuffleOrder, setShuffleOrder] = useState(false);
  const [repeatMode, setRepeatMode] = useState(false);
  const [repeatRounds, setRepeatRounds] = useState(2);

  // Required candidate name validation
  const [nameTouched, setNameTouched] = useState(false);
  const nameInputRef = useRef(null);

  // User-friendly inline marking rules state (editable right before starting)
  const [localMarking, setLocalMarking] = useState(() => ({
    enableNegativeMarking: Boolean(exam.markingConfig?.enableNegativeMarking ?? true),
    allowDecimalMarks: Boolean(exam.markingConfig?.allowDecimalMarks ?? true),
    correctMarks: exam.markingConfig?.correctMarks ?? 1,
    negativeMarks: exam.markingConfig?.negativeMarks ?? 0.25,
    unansweredMarks: exam.markingConfig?.unansweredMarks ?? 0,
    passMarkPercentage: exam.markingConfig?.passMarkPercentage ?? 50,
    autoCalculateMaxMarks: true,
    maximumMarks: exam.markingConfig?.maximumMarks ?? 0,
  }));
  const [durationMinutes, setDurationMinutes] = useState(
    Number(exam.durationMinutes) || 15
  );

  const startInputRef = useRef(null);

  // Fixed set metadata
  const fixedSummary = useMemo(
    () => resolveFixedSetsSelection(selectedSetIds),
    [selectedSetIds]
  );

  // Custom range validation
  const customValidation = validateWordRange(startInput, endInput);
  const matchedPreset = QUICK_WORD_RANGES.find(
    (p) =>
      customValidation.valid &&
      p.start === customValidation.startWord &&
      p.end === customValidation.endWord
  );
  const isCustomInputActive = customFocused || !matchedPreset;

  const isValidSelection =
    selectionMode === 'fixed'
      ? fixedSummary.selectedSets.length > 0
      : customValidation.valid;

  const baseWordCount =
    selectionMode === 'fixed'
      ? fixedSummary.totalWords
      : customValidation.valid
        ? customValidation.totalWords
        : 0;

  const totalGeneratedQuestions = isValidSelection
    ? repeatMode
      ? baseWordCount * repeatRounds
      : baseWordCount
    : 0;

  // Fixed mode with Repeat Mode off ranks under Fixed Exam Leaderboard; Custom or Repeat ranks under Custom
  const examCategory =
    selectionMode === 'fixed' && !repeatMode ? 'fixed' : 'custom';

  const trimmedName = String(candidateName || '').trim();
  const isNameValid = trimmedName.length > 0;

  const cfg = localMarking;
  const stepValue = cfg.allowDecimalMarks ? '0.01' : '1';
  const dynamicMaxMarks = cfg.autoCalculateMaxMarks
    ? totalGeneratedQuestions * (Number(cfg.correctMarks) || 0)
    : Number(cfg.maximumMarks || 0);

  const previewConfig = {
    ...cfg,
    maximumMarks: dynamicMaxMarks,
  };

  const markingValidation = validateMarkingConfig(
    previewConfig,
    Math.max(1, totalGeneratedQuestions)
  );

  const updateRuleField = (field, value) => {
    setLocalMarking((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'enableNegativeMarking' && !value) {
        next.negativeMarks = 0;
      }
      if (field === 'allowDecimalMarks' && !value) {
        next.correctMarks = Math.trunc(Number(next.correctMarks) || 1);
        next.negativeMarks = Math.trunc(Number(next.negativeMarks) || 0);
        next.unansweredMarks = Math.trunc(Number(next.unansweredMarks) || 0);
      }
      return next;
    });
  };

  const applyQuickRulePreset = ({ enableNegative, correct, wrong, decimal }) => {
    setLocalMarking((prev) => ({
      ...prev,
      enableNegativeMarking: enableNegative,
      allowDecimalMarks: decimal,
      correctMarks: correct,
      negativeMarks: enableNegative ? wrong : 0,
      unansweredMarks: 0,
    }));
  };

  const firstWordEntry =
    selectionMode === 'custom' && customValidation.valid
      ? ALL_GRE_WORDS[customValidation.startWord - 1]
      : null;
  const lastWordEntry =
    selectionMode === 'custom' && customValidation.valid
      ? ALL_GRE_WORDS[customValidation.endWord - 1]
      : null;

  const handleToggleSetId = (setId) => {
    setSelectedSetIds((prev) =>
      prev.includes(setId) ? prev.filter((id) => id !== setId) : [...prev, setId]
    );
  };

  const handleSingleSetDropdown = (setId) => {
    if (!setId) return;
    setSelectedSetIds([setId]);
  };

  const handleSelectQuickRange = (preset) => {
    setCustomFocused(false);
    setStartInput(String(preset.start));
    setEndInput(String(preset.end));
  };

  const handleSelectCustomMode = () => {
    setCustomFocused(true);
    if (startInputRef.current) {
      startInputRef.current.focus();
      startInputRef.current.select();
    }
  };

  const handleStart = () => {
    if (!isNameValid) {
      setNameTouched(true);
      nameInputRef.current?.focus();
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!isValidSelection || !markingValidation.valid) return;

    const questions =
      selectionMode === 'fixed'
        ? generateMergedSetQuestions({
            setIds: selectedSetIds,
            shuffle: shuffleOrder,
            repeatMode,
            repeatRounds,
          })
        : generateWordRangeQuestions({
            startWord: customValidation.startWord,
            endWord: customValidation.endWord,
            shuffle: shuffleOrder,
            repeatMode,
            repeatRounds,
          });

    const normalizedMarking = normalizeMarkingConfig(
      {
        ...cfg,
        autoCalculateMaxMarks: true,
        maximumMarks: questions.length * (Number(cfg.correctMarks) || 0),
      },
      questions.length
    );

    const effectiveMax = normalizedMarking.maximumMarks;

    const configuredExam =
      selectionMode === 'fixed'
        ? {
            ...exam,
            baseExamId: fixedSummary.canonicalId,
            baseExamTitle: fixedSummary.title,
            examCategory,
            title: fixedSummary.title,
            subtitle: `Fixed 10-Word Sets (${fixedSummary.rangeSummary}) • ${fixedSummary.totalWords} Words`,
            wordRangeLabel: `${fixedSummary.rangeSummary}${repeatMode ? ' (Repeat)' : ''}`,
            durationMinutes: Math.max(1, Number(durationMinutes) || 15),
            markingConfig: {
              ...normalizedMarking,
              maximumMarks: effectiveMax,
            },
            questions,
            selectedWordRange: {
              mode: examCategory,
              setIds: selectedSetIds,
              startWord: fixedSummary.selectedSets[0]?.start || 1,
              endWord:
                fixedSummary.selectedSets[fixedSummary.selectedSets.length - 1]?.end ||
                10,
              totalWords: fixedSummary.totalWords,
              repeatMode,
              shuffleOrder,
            },
          }
        : {
            ...exam,
            baseExamId: exam.id,
            baseExamTitle: exam.title,
            examCategory,
            title: `Custom GRE Range (Words #${customValidation.startWord}–#${customValidation.endWord})`,
            subtitle: `Barron's GRE 333 • Selected Range: Words #${customValidation.startWord}–#${customValidation.endWord} (${customValidation.totalWords} unique words)`,
            wordRangeLabel: `Words #${customValidation.startWord}–#${customValidation.endWord}${repeatMode ? ' (Repeat)' : ''}`,
            durationMinutes: Math.max(1, Number(durationMinutes) || 15),
            markingConfig: {
              ...normalizedMarking,
              maximumMarks: effectiveMax,
            },
            questions,
            selectedWordRange: {
              mode: examCategory,
              startWord: customValidation.startWord,
              endWord: customValidation.endWord,
              totalWords: customValidation.totalWords,
              repeatMode,
              shuffleOrder,
            },
          };

    onBeginExam(configuredExam);
  };

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="row-gap" style={{ marginBottom: 8 }}>
            <button type="button" className="btn btn-sm" onClick={onBack}>
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <span className="pill pill-primary">
              Barron&apos;s GRE 333 (Words #{WORD_RANGE_MIN}–#{WORD_RANGE_MAX})
            </span>
            <span
              className={`pill ${
                examCategory === 'fixed' ? 'pill-success' : 'pill-warning'
              }`}
            >
              Leaderboard: {examCategory === 'fixed' ? 'Fixed Exam' : 'Custom Range'}
            </span>
          </div>
          <h1 className="page-title">Exam Configuration — Sets &amp; Marking Rules</h1>
          <p className="page-desc">
            Enter your name, pick Fixed 10-Word Sets or a Custom Word Range (
            {WORD_RANGE_MIN}–{WORD_RANGE_MAX}), and configure your marking rules below.
          </p>
        </div>
      </div>

      {/* Candidate Name & Mode Selector */}
      <div className="card stack">
        <div className="form-grid" style={{ alignItems: 'center' }}>
          <div className="field field-span-2">
            <label className="field-label" htmlFor="candidate-name-input">
              <span className="row-gap" style={{ gap: 6 }}>
                <User size={15} className="text-primary" />
                Candidate Name <span style={{ color: '#dc2626' }}>*</span>
                <span className="pill pill-danger" style={{ fontSize: 11, padding: '2px 8px' }}>
                  Required
                </span>
              </span>
            </label>
            <input
              id="candidate-name-input"
              ref={nameInputRef}
              required
              className="input"
              style={
                nameTouched && !isNameValid
                  ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' }
                  : undefined
              }
              placeholder="Enter your full name (e.g. Tanvir Hasan)"
              value={candidateName}
              onBlur={() => setNameTouched(true)}
              onChange={(e) => {
                setNameTouched(true);
                onChangeCandidateName?.(e.target.value);
              }}
            />
            {nameTouched && !isNameValid ? (
              <span className="field-error">
                Candidate Name is required for Leaderboard &amp; Exam History.
              </span>
            ) : (
              <span className="field-hint">
                Your name will appear on the Leaderboard &amp; saved Firebase History.
              </span>
            )}
          </div>

          <div className="field">
            <label className="field-label">Exam System Mode</label>
            <div className="leaderboard-cat-tabs">
              <button
                type="button"
                className={`btn btn-sm ${selectionMode === 'fixed' ? 'btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setSelectionMode('fixed')}
              >
                <ListChecks size={14} />
                Fixed 10-Word Sets
              </button>
              <button
                type="button"
                className={`btn btn-sm ${selectionMode === 'custom' ? 'btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setSelectionMode('custom')}
              >
                <Layers size={14} />
                Custom Range
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODE 1: FIXED 10-WORD SETS (DROPDOWN + MULTI-SET MERGE) */}
      {selectionMode === 'fixed' && (
        <div className="card stack">
          <div className="row-between">
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                1. Fixed 10-Word Sets (1–10, 11–20, ..., 331–333)
              </h2>
              <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                Select a single set from the dropdown or toggle multiple sets below to
                merge them (e.g. 1–10 + 11–20).
              </p>
            </div>

            <span className="pill pill-primary mono">
              {fixedSummary.selectedSets.length} Set(s) • {fixedSummary.totalWords} Words
            </span>
          </div>

          <div className="form-grid" style={{ alignItems: 'end' }}>
            <div className="field field-span-2">
              <label className="field-label" htmlFor="fixed-set-dropdown">
                Quick Select Single Set (Dropdown)
              </label>
              <select
                id="fixed-set-dropdown"
                className="select"
                value={
                  fixedSummary.selectedSets.length === 1
                    ? fixedSummary.selectedSets[0].id
                    : ''
                }
                onChange={(e) => handleSingleSetDropdown(e.target.value)}
              >
                {fixedSummary.selectedSets.length !== 1 && (
                  <option value="">
                    -- Merged Selection ({fixedSummary.selectedSets.length} sets: {fixedSummary.rangeSummary}) --
                  </option>
                )}
                {FIXED_10_WORD_SETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — {s.firstWord} to {s.lastWord} ({s.count} words)
                  </option>
                ))}
              </select>
            </div>

            <div className="row-gap">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  setSelectedSetIds(FIXED_10_WORD_SETS.map((s) => s.id))
                }
              >
                Select All 34 Sets (333)
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSelectedSetIds([])}
              >
                Clear
              </button>
            </div>
          </div>

          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>
              Merge Sets (Click sets to add/combine: e.g. 1–10 + 11–20)
            </div>
            <div className="set-chips-grid">
              {FIXED_10_WORD_SETS.map((s) => {
                const active = selectedSetIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`set-chip ${active ? 'selected' : ''}`}
                    onClick={() => handleToggleSetId(s.id)}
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

          {fixedSummary.selectedSets.length === 0 ? (
            <div className="alert alert-danger">
              <AlertCircle size={17} />
              <span>Please select at least 1 set (e.g. 1–10) to start the exam.</span>
            </div>
          ) : (
            <div className="alert alert-success">
              <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  Active Selection: {fixedSummary.rangeSummary} ({fixedSummary.totalWords}{' '}
                  words)
                </strong>
                <div style={{ fontSize: 13, marginTop: 3 }}>
                  {fixedSummary.selectedSets.length === 1
                    ? `Single Fixed Set: ${fixedSummary.selectedSets[0].firstWord} → ${fixedSummary.selectedSets[0].lastWord}`
                    : `Merged ${fixedSummary.selectedSets.length} sets (${fixedSummary.rangeSummary}) — ranked under Fixed Exam Leaderboard.`}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: CUSTOM WORD RANGE (1–333) */}
      {selectionMode === 'custom' && (
        <div className="card stack">
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            Custom Word Range &amp; Question Count
          </h2>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="start-word-input">
                  Starting Word Number ({WORD_RANGE_MIN}–{WORD_RANGE_MAX})
                </label>
                <input
                  id="start-word-input"
                  ref={startInputRef}
                  type="number"
                  step="1"
                  min={WORD_RANGE_MIN}
                  max={WORD_RANGE_MAX}
                  className="input mono"
                  value={startInput}
                  onChange={(e) => {
                    setCustomFocused(true);
                    setStartInput(e.target.value);
                  }}
                />
                {customValidation.errors.start && (
                  <span className="field-error">{customValidation.errors.start}</span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="end-word-input">
                  Ending Word Number ({WORD_RANGE_MIN}–{WORD_RANGE_MAX})
                </label>
                <input
                  id="end-word-input"
                  type="number"
                  step="1"
                  min={WORD_RANGE_MIN}
                  max={WORD_RANGE_MAX}
                  className="input mono"
                  value={endInput}
                  onChange={(e) => {
                    setCustomFocused(true);
                    setEndInput(e.target.value);
                  }}
                />
                {customValidation.errors.end && (
                  <span className="field-error">{customValidation.errors.end}</span>
                )}
              </div>

              <div className="field">
                <label className="field-label">Calculated Total Words</label>
                <div
                  className="card-muted mono"
                  style={{
                    padding: '10px 14px',
                    fontSize: 16,
                    fontWeight: 800,
                    color: customValidation.valid ? '#4338ca' : '#dc2626',
                  }}
                >
                  {customValidation.valid
                    ? `${customValidation.totalWords} Word${customValidation.totalWords === 1 ? '' : 's'} (#${customValidation.startWord}–#${customValidation.endWord})`
                    : 'Invalid Range'}
                </div>
                <span className="field-hint">
                  Formula: Ending Word − Starting Word + 1
                </span>
              </div>
            </div>

            {customValidation.errors.range && (
              <div className="alert alert-danger">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{customValidation.errors.range}</span>
              </div>
            )}

            {customValidation.valid && firstWordEntry && lastWordEntry && (
              <div className="alert alert-success">
                <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>
                    Selected Range: Words #{customValidation.startWord} to #
                    {customValidation.endWord} ({customValidation.totalWords} unique words)
                  </strong>
                  <div style={{ fontSize: 13, marginTop: 3 }}>
                    Starts with <strong>#{firstWordEntry.id} {firstWordEntry.word}</strong>{' '}
                    ({firstWordEntry.banglaMeaning}) and ends with{' '}
                    <strong>#{lastWordEntry.id} {lastWordEntry.word}</strong> (
                    {lastWordEntry.banglaMeaning}).
                  </div>
                </div>
              </div>
            )}
          </div>
      )}

      {/* Practice Options & Active Marking Rules */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Practice Options &amp; Marking Rules
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              Customize your marking rules below before starting. A snapshot is saved
              with your exam result.
            </p>
          </div>
          <div className="row-gap">
            <span className="pill">
              <BookOpen size={13} />
              {totalGeneratedQuestions} Questions
            </span>
            <span className="pill pill-primary mono">
              Max Marks: {formatScore(dynamicMaxMarks)}
            </span>
          </div>
        </div>

        {/* User-friendly Quick Rule Chips */}
        <div className="card-muted stack" style={{ gap: 14 }}>
          <div className="row-between">
            <strong style={{ fontSize: 14 }}>Configure Marking Rules</strong>
            <div className="row-gap">
              <button
                type="button"
                className={`btn btn-sm ${
                  !cfg.enableNegativeMarking && Number(cfg.correctMarks) === 1
                    ? 'btn-primary'
                    : ''
                }`}
                onClick={() =>
                  applyQuickRulePreset({
                    enableNegative: false,
                    correct: 1,
                    wrong: 0,
                    decimal: false,
                  })
                }
              >
                No Negative (+1 / 0)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  cfg.enableNegativeMarking &&
                  Number(cfg.correctMarks) === 1 &&
                  Number(cfg.negativeMarks) === 0.25
                    ? 'btn-primary'
                    : ''
                }`}
                onClick={() =>
                  applyQuickRulePreset({
                    enableNegative: true,
                    correct: 1,
                    wrong: 0.25,
                    decimal: true,
                  })
                }
              >
                Quarter (+1 / -0.25)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  cfg.enableNegativeMarking &&
                  Number(cfg.correctMarks) === 1 &&
                  Number(cfg.negativeMarks) === 0.5
                    ? 'btn-primary'
                    : ''
                }`}
                onClick={() =>
                  applyQuickRulePreset({
                    enableNegative: true,
                    correct: 1,
                    wrong: 0.5,
                    decimal: true,
                  })
                }
              >
                Half (+1 / -0.50)
              </button>
            </div>
          </div>

          <div className="form-grid">
            <label className="toggle-row" style={{ background: '#fff' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                  Negative Marking
                </div>
                <div className="field-hint">Deduct marks for wrong answers</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(cfg.enableNegativeMarking)}
                onChange={(e) =>
                  updateRuleField('enableNegativeMarking', e.target.checked)
                }
                style={{ width: 20, height: 20 }}
              />
            </label>

            <label className="toggle-row" style={{ background: '#fff' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                  Allow Decimal Marks
                </div>
                <div className="field-hint">Enable 0.25, 0.50, 0.75, 1.25 etc.</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(cfg.allowDecimalMarks)}
                onChange={(e) =>
                  updateRuleField('allowDecimalMarks', e.target.checked)
                }
                style={{ width: 20, height: 20 }}
              />
            </label>
          </div>

          <div className="form-grid">
            <div className="field">
              <label className="field-label">Correct Answer (+)</label>
              <input
                type="number"
                step={stepValue}
                min="0"
                className="input mono"
                value={cfg.correctMarks}
                onChange={(e) => updateRuleField('correctMarks', e.target.value)}
              />
              {markingValidation.errors.correctMarks && (
                <span className="field-error">
                  {markingValidation.errors.correctMarks}
                </span>
              )}
            </div>

            <div className="field">
              <label className="field-label">Wrong Penalty (-)</label>
              <input
                type="number"
                step={stepValue}
                min="0"
                disabled={!cfg.enableNegativeMarking}
                className="input mono"
                value={cfg.enableNegativeMarking ? cfg.negativeMarks : 0}
                onChange={(e) => updateRuleField('negativeMarks', e.target.value)}
              />
              {markingValidation.errors.negativeMarks && (
                <span className="field-error">
                  {markingValidation.errors.negativeMarks}
                </span>
              )}
            </div>

            <div className="field">
              <label className="field-label">Unanswered Marks</label>
              <input
                type="number"
                step={stepValue}
                className="input mono"
                value={cfg.unansweredMarks}
                onChange={(e) => updateRuleField('unansweredMarks', e.target.value)}
              />
              {markingValidation.errors.unansweredMarks && (
                <span className="field-error">
                  {markingValidation.errors.unansweredMarks}
                </span>
              )}
            </div>

            <div className="field">
              <label className="field-label">Pass Mark % (Optional)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="e.g. 50"
                className="input mono"
                value={cfg.passMarkPercentage ?? ''}
                onChange={(e) =>
                  updateRuleField(
                    'passMarkPercentage',
                    e.target.value === '' ? null : e.target.value
                  )
                }
              />
              {markingValidation.errors.passMarkPercentage && (
                <span className="field-error">
                  {markingValidation.errors.passMarkPercentage}
                </span>
              )}
            </div>

            <div className="field">
              <label className="field-label">Time Limit (Minutes)</label>
              <input
                type="number"
                min="1"
                className="input mono"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-grid">
          <label className="toggle-row">
            <div className="row-gap" style={{ gap: 10 }}>
              <Shuffle size={16} className="text-primary" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Shuffle Question Order
                </div>
                <div className="field-hint">
                  Off preserves original word serial order (#1 → #333)
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={shuffleOrder}
              onChange={(e) => setShuffleOrder(e.target.checked)}
              style={{ width: 20, height: 20 }}
            />
          </label>

          <div className="toggle-row">
            <div className="row-gap" style={{ gap: 10 }}>
              <Repeat size={16} className="text-primary" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Repeat Practice Mode
                </div>
                <div className="field-hint">
                  Off = each word appears once ({baseWordCount} Qs)
                </div>
              </div>
            </div>
            <div className="row-gap" style={{ gap: 8 }}>
              {repeatMode && (
                <select
                  className="select mono"
                  style={{ width: 82, padding: '5px 8px', fontSize: 13 }}
                  value={repeatRounds}
                  onChange={(e) => setRepeatRounds(Number(e.target.value))}
                >
                  <option value={2}>2× rounds</option>
                  <option value={3}>3× rounds</option>
                </select>
              )}
              <input
                type="checkbox"
                checked={repeatMode}
                onChange={(e) => setRepeatMode(e.target.checked)}
                style={{ width: 20, height: 20 }}
              />
            </div>
          </div>
        </div>

        <MarkingSummaryStrip
          config={previewConfig}
          questionCount={totalGeneratedQuestions}
        />

        <div className="exam-config-actions" style={{ paddingTop: 6 }}>
          <button type="button" className="btn" onClick={onBack}>
            <ArrowLeft size={15} />
            Cancel
          </button>

          <button
            type="button"
            className="btn btn-primary btn-begin-exam"
            disabled={
              !isValidSelection ||
              !markingValidation.valid ||
              totalGeneratedQuestions === 0
            }
            onClick={handleStart}
          >
            <Play size={16} />
            Begin Examination ({totalGeneratedQuestions} Questions)
          </button>
        </div>
      </div>
    </div>
  );
}
