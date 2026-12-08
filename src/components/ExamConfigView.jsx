import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Sliders,
  AlertCircle,
  BookOpen,
  Shuffle,
  Repeat,
  CheckCircle2,
} from 'lucide-react';
import {
  ALL_GRE_WORDS,
  QUICK_WORD_RANGES,
  WORD_RANGE_MAX,
  WORD_RANGE_MIN,
  generateWordRangeQuestions,
  getDefaultWordRangeForExam,
  validateWordRange,
} from '../data/greVocabData';
import MarkingSummaryStrip from './MarkingSummaryStrip';
import { formatScore } from '../utils/markingEngine';

export default function ExamConfigView({
  exam,
  onBack,
  onBeginExam,
  onEditExam,
}) {
  const defaultRange = useMemo(() => getDefaultWordRangeForExam(exam), [exam]);

  const [startInput, setStartInput] = useState(String(defaultRange.start));
  const [endInput, setEndInput] = useState(String(defaultRange.end));
  const [customFocused, setCustomFocused] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState(false);
  const [repeatMode, setRepeatMode] = useState(false);
  const [repeatRounds, setRepeatRounds] = useState(2);

  const startInputRef = useRef(null);

  const validation = validateWordRange(startInput, endInput);

  const matchedPreset = QUICK_WORD_RANGES.find(
    (p) =>
      validation.valid &&
      p.start === validation.startWord &&
      p.end === validation.endWord
  );
  const isCustomActive = customFocused || !matchedPreset;

  const firstWordEntry = validation.valid
    ? ALL_GRE_WORDS[validation.startWord - 1]
    : null;
  const lastWordEntry = validation.valid
    ? ALL_GRE_WORDS[validation.endWord - 1]
    : null;

  const totalGeneratedQuestions = validation.valid
    ? repeatMode
      ? validation.totalWords * repeatRounds
      : validation.totalWords
    : 0;

  const cfg = exam.markingConfig;
  const dynamicMaxMarks = cfg.autoCalculateMaxMarks
    ? totalGeneratedQuestions * Number(cfg.correctMarks || 0)
    : Number(cfg.maximumMarks || 0);

  const previewConfig = {
    ...cfg,
    maximumMarks: dynamicMaxMarks,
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
    if (!validation.valid) return;

    const questions = generateWordRangeQuestions({
      startWord: validation.startWord,
      endWord: validation.endWord,
      shuffle: shuffleOrder,
      repeatMode,
      repeatRounds,
    });

    const effectiveMax = cfg.autoCalculateMaxMarks
      ? questions.length * Number(cfg.correctMarks || 0)
      : Number(cfg.maximumMarks || 0);

    const configuredExam = {
      ...exam,
      title: `${exam.title} (Words #${validation.startWord}–#${validation.endWord})`,
      subtitle: `Barron's GRE 333 • Selected Range: Words #${validation.startWord}–#${validation.endWord} (${validation.totalWords} unique words)`,
      markingConfig: {
        ...cfg,
        maximumMarks: effectiveMax,
      },
      questions,
      selectedWordRange: {
        startWord: validation.startWord,
        endWord: validation.endWord,
        totalWords: validation.totalWords,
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
          </div>
          <h1 className="page-title">Exam Configuration — Word Range Selection</h1>
          <p className="page-desc">
            Configuring: <strong>{exam.title}</strong>. Choose your starting and ending
            vocabulary word numbers ({WORD_RANGE_MIN}–{WORD_RANGE_MAX}) before starting.
          </p>
        </div>

        {onEditExam && (
          <button
            type="button"
            className="btn"
            onClick={() => onEditExam(exam.id)}
          >
            <Sliders size={15} />
            Edit Marking Rules
          </button>
        )}
      </div>

      {/* Quick Range Selection */}
      <div className="card stack">
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            1. Quick Range Selection
          </h2>
          <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            Pick a predefined vocabulary range or choose Custom Range to enter any
            numbers between {WORD_RANGE_MIN} and {WORD_RANGE_MAX}.
          </p>
        </div>

        <div className="preset-grid">
          {QUICK_WORD_RANGES.map((preset) => {
            const selected = !customFocused && matchedPreset?.id === preset.id;
            const count = preset.end - preset.start + 1;
            return (
              <button
                key={preset.id}
                type="button"
                className={`preset-btn ${selected ? 'selected' : ''}`}
                onClick={() => handleSelectQuickRange(preset)}
              >
                <div style={{ fontWeight: 700, fontSize: 14 }}>{preset.label}</div>
                <div className="mono text-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                  Words #{preset.start}–#{preset.end} ({count} words)
                </div>
              </button>
            );
          })}

          <button
            type="button"
            className={`preset-btn ${isCustomActive ? 'selected' : ''}`}
            onClick={handleSelectCustomMode}
          >
            <div style={{ fontWeight: 700, fontSize: 14 }}>Custom Range</div>
            <div className="text-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
              Enter any Start &amp; End word (e.g. 15–32, 100–200)
            </div>
          </button>
        </div>
      </div>

      {/* Manual Range Inputs & Live Summary */}
      <div className="card stack">
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          2. Word Range &amp; Question Count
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
            {validation.errors.start && (
              <span className="field-error">{validation.errors.start}</span>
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
            {validation.errors.end && (
              <span className="field-error">{validation.errors.end}</span>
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
                color: validation.valid ? '#4338ca' : '#dc2626',
              }}
            >
              {validation.valid
                ? `${validation.totalWords} Word${validation.totalWords === 1 ? '' : 's'} (#${validation.startWord}–#${validation.endWord})`
                : 'Invalid Range'}
            </div>
            <span className="field-hint">
              Formula: Ending Word − Starting Word + 1
            </span>
          </div>
        </div>

        {validation.errors.range && (
          <div className="alert alert-danger">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{validation.errors.range}</span>
          </div>
        )}

        {validation.valid && firstWordEntry && lastWordEntry && (
          <div className="alert alert-success">
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                Selected Range: Words #{validation.startWord} to #{validation.endWord} (
                {validation.totalWords} unique words)
              </strong>
              <div style={{ fontSize: 13, marginTop: 3 }}>
                Starts with <strong>#{firstWordEntry.id} {firstWordEntry.word}</strong> (
                {firstWordEntry.banglaMeaning}) and ends with{' '}
                <strong>#{lastWordEntry.id} {lastWordEntry.word}</strong> (
                {lastWordEntry.banglaMeaning}). Only words in this range will appear.
              </div>
            </div>
          </div>
        )}

        {/* Practice Options */}
        <div className="form-grid">
          <label className="toggle-row">
            <div className="row-gap" style={{ gap: 10 }}>
              <Shuffle size={16} className="text-primary" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Shuffle Question Order
                </div>
                <div className="field-hint">
                  Off preserves original word serial order (#{validation.startWord || 1}→#
                  {validation.endWord || 50})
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
                  Off = each word appears exactly once ({validation.totalWords} Qs)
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
      </div>

      {/* Active Marking Rules & Launch */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              3. Active Marking Rules &amp; Start
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              Snapshot of these marking rules will be stored permanently with your exam
              result.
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
            disabled={!validation.valid || totalGeneratedQuestions === 0}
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
