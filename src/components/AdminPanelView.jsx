import React, { useEffect, useState } from 'react';
import {
  Plus,
  Save,
  Lock,
  Unlock,
  Trash2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Calculator,
  RotateCcw,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react';
import {
  computeScoreFromCounts,
  formatPercentage,
  formatScore,
  normalizeMarkingConfig,
  validateMarkingConfig,
} from '../utils/markingEngine';
import {
  enrichQuestionWithBangla,
  parseBulkVocabLines,
  selectQuestionsFromWordBank,
} from '../data/greVocabData';
import FirebaseSettingsCard from './FirebaseSettingsCard';

export default function AdminPanelView({
  exams,
  initialExamId,
  firebaseStatus,
  isSyncing,
  syncInfo,
  onSyncFirebase,
  onFirebaseConfigChanged,
  onSaveExam,
  onDeleteExam,
  onResetDefaults,
}) {
  const [selectedExamId, setSelectedExamId] = useState(
    initialExamId || exams[0]?.id || ''
  );

  useEffect(() => {
    if (initialExamId && exams.some((e) => e.id === initialExamId)) {
      setSelectedExamId(initialExamId);
    }
  }, [initialExamId, exams]);

  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  const [draftExam, setDraftExam] = useState(null);
  const [unlockPublished, setUnlockPublished] = useState(false);
  const [errors, setErrors] = useState({});
  const [saveNotice, setSaveNotice] = useState('');

  // Simulator counts
  const [simCorrect, setSimCorrect] = useState(35);
  const [simWrong, setSimWrong] = useState(10);
  const [simUnanswered, setSimUnanswered] = useState(5);

  // Word bank generator state
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(50);
  const [sampleCount, setSampleCount] = useState(0);
  const [shuffleSelection, setShuffleSelection] = useState(false);

  // Single question & inline editor state
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [newWord, setNewWord] = useState('');
  const [newOptions, setNewOptions] = useState(['', '', '', '']);
  const [newOptionBns, setNewOptionBns] = useState(['', '', '', '']);
  const [newCorrectIndex, setNewCorrectIndex] = useState(0);
  const [newExplanationBn, setNewExplanationBn] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [qSearch, setQSearch] = useState('');

  useEffect(() => {
    if (activeExam) {
      setDraftExam(JSON.parse(JSON.stringify(activeExam)));
      setUnlockPublished(false);
      setEditingQuestion(null);
      setErrors({});
      setSaveNotice('');
    }
  }, [activeExam?.id, exams]);

  if (!draftExam) {
    return (
      <div className="card">
        <p>No examinations available.</p>
      </div>
    );
  }

  const isPublished = draftExam.status === 'published';
  const isLocked = isPublished && !unlockPublished;
  const cfg = draftExam.markingConfig;
  const stepValue = cfg.allowDecimalMarks ? '0.01' : '1';

  const updateConfigField = (field, value) => {
    setDraftExam((prev) => {
      const nextCfg = { ...prev.markingConfig, [field]: value };

      if (field === 'enableNegativeMarking' && !value) {
        nextCfg.negativeMarks = 0;
      }

      if (field === 'allowDecimalMarks' && !value) {
        nextCfg.correctMarks = Math.trunc(Number(nextCfg.correctMarks) || 1);
        nextCfg.negativeMarks = Math.trunc(Number(nextCfg.negativeMarks) || 0);
        nextCfg.unansweredMarks = Math.trunc(Number(nextCfg.unansweredMarks) || 0);
      }

      if (
        nextCfg.autoCalculateMaxMarks &&
        (field === 'correctMarks' ||
          field === 'autoCalculateMaxMarks' ||
          field === 'allowDecimalMarks')
      ) {
        nextCfg.maximumMarks =
          prev.questions.length * (Number(nextCfg.correctMarks) || 0);
      }

      return { ...prev, markingConfig: nextCfg };
    });
    setSaveNotice('');
  };

  const handleSave = (targetStatus = draftExam.status) => {
    const normalizedCfg = normalizeMarkingConfig(
      draftExam.markingConfig,
      draftExam.questions.length
    );
    const validation = validateMarkingConfig(
      normalizedCfg,
      draftExam.questions.length
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (targetStatus === 'published' && draftExam.questions.length === 0) {
      setErrors({ questions: 'Add at least 1 question before publishing.' });
      return;
    }

    const updated = {
      ...draftExam,
      status: targetStatus,
      updatedAt: new Date().toISOString(),
      markingConfig: normalizedCfg,
    };

    onSaveExam(updated);
    setDraftExam(updated);
    setUnlockPublished(false);
    setErrors({});
    setSaveNotice(
      targetStatus === 'published'
        ? 'Examination saved & published! All past completed results remain unchanged via their immutable snapshots.'
        : 'Draft examination and marking configuration saved.'
    );
  };

  // --- Exam CRUD Handlers ---
  const handleCreateNewDraft = () => {
    const newId = `exam-custom-${Date.now()}`;
    const newExam = {
      id: newId,
      title: 'New Custom GRE Vocabulary Exam',
      subtitle: 'Dynamic custom exam — configure marking rules & word set',
      status: 'draft',
      durationMinutes: 20,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      markingConfig: {
        enableNegativeMarking: true,
        allowDecimalMarks: true,
        correctMarks: 1,
        negativeMarks: 0.25,
        unansweredMarks: 0,
        passMarkPercentage: 50,
        maximumMarks: 0,
        autoCalculateMaxMarks: true,
      },
      questions: [],
    };
    onSaveExam(newExam);
    setSelectedExamId(newId);
  };

  const handleDuplicateExam = () => {
    const copyId = `exam-copy-${Date.now()}`;
    const copy = {
      ...JSON.parse(JSON.stringify(draftExam)),
      id: copyId,
      title: `${draftExam.title} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveExam(copy);
    setSelectedExamId(copyId);
  };

  // --- Question Bank & Editing Handlers ---
  const handleGenerateFrom333Bank = (mode = 'replace') => {
    const picked = selectQuestionsFromWordBank({
      startNo: rangeStart,
      endNo: rangeEnd,
      count: sampleCount,
      shuffle: shuffleSelection,
    });
    if (picked.length === 0) return;

    setDraftExam((prev) => {
      const existingIds = new Set(prev.questions.map((q) => q.id));
      const nextQuestions =
        mode === 'replace'
          ? picked
          : [...prev.questions, ...picked.filter((q) => !existingIds.has(q.id))];

      const nextCfg = { ...prev.markingConfig };
      if (nextCfg.autoCalculateMaxMarks) {
        nextCfg.maximumMarks = nextQuestions.length * Number(nextCfg.correctMarks || 0);
      }
      return { ...prev, questions: nextQuestions, markingConfig: nextCfg };
    });
    setSaveNotice(
      `${mode === 'replace' ? 'Loaded' : 'Appended'} ${picked.length} question(s) from Words #${rangeStart}–#${rangeEnd}.`
    );
  };

  const handleAddSingleQuestion = (e) => {
    e.preventDefault();
    if (!newWord.trim() || newOptions.some((o) => !o.trim())) return;

    const q = enrichQuestionWithBangla({
      id: `q-${Date.now()}`,
      docNo: null,
      word: newWord.trim(),
      prompt: `Which English synonym or definition best matches the GRE word '${newWord.trim()}'?`,
      options: newOptions.map((o) => o.trim()),
      optionMeaningsBn: newOptionBns.map((b) => b.trim()),
      correctIndex: Number(newCorrectIndex),
      explanation: `'${newWord.trim()}' means ${newOptions[Number(newCorrectIndex)].trim()}.`,
      explanationBn: newExplanationBn.trim(),
    });

    setDraftExam((prev) => {
      const nextQuestions = [...prev.questions, q];
      const nextCfg = { ...prev.markingConfig };
      if (nextCfg.autoCalculateMaxMarks) {
        nextCfg.maximumMarks = nextQuestions.length * Number(nextCfg.correctMarks || 0);
      }
      return { ...prev, questions: nextQuestions, markingConfig: nextCfg };
    });
    setNewWord('');
    setNewOptions(['', '', '', '']);
    setNewOptionBns(['', '', '', '']);
    setNewCorrectIndex(0);
    setNewExplanationBn('');
  };

  const handleSaveEditedQuestion = (e) => {
    e.preventDefault();
    if (!editingQuestion) return;

    setDraftExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === editingQuestion.id ? editingQuestion : q
      ),
    }));
    setEditingQuestion(null);
    setSaveNotice('Question updated in editor. Click Save to persist changes.');
  };

  const handleBulkImport = () => {
    const imported = parseBulkVocabLines(bulkText);
    if (imported.length === 0) return;

    setDraftExam((prev) => {
      const nextQuestions = [...prev.questions, ...imported];
      const nextCfg = { ...prev.markingConfig };
      if (nextCfg.autoCalculateMaxMarks) {
        nextCfg.maximumMarks = nextQuestions.length * Number(nextCfg.correctMarks || 0);
      }
      return { ...prev, questions: nextQuestions, markingConfig: nextCfg };
    });
    setBulkText('');
    setSaveNotice(`Imported ${imported.length} question(s) into this exam.`);
  };

  const handleRemoveQuestion = (qId) => {
    setDraftExam((prev) => {
      const nextQuestions = prev.questions.filter((q) => q.id !== qId);
      const nextCfg = { ...prev.markingConfig };
      if (nextCfg.autoCalculateMaxMarks) {
        nextCfg.maximumMarks = nextQuestions.length * Number(nextCfg.correctMarks || 0);
      }
      return { ...prev, questions: nextQuestions, markingConfig: nextCfg };
    });
  };

  // Live Simulator Calculation using shared markingEngine
  const simTotal = Number(simCorrect) + Number(simWrong) + Number(simUnanswered);
  const simConfigForPreview = {
    ...cfg,
    maximumMarks: cfg.autoCalculateMaxMarks
      ? simTotal * (Number(cfg.correctMarks) || 0)
      : Number(cfg.maximumMarks) || simTotal * (Number(cfg.correctMarks) || 0),
  };
  const simResult = computeScoreFromCounts({
    correctCount: Math.max(0, Number(simCorrect) || 0),
    wrongCount: Math.max(0, Number(simWrong) || 0),
    unansweredCount: Math.max(0, Number(simUnanswered) || 0),
    markingConfig: simConfigForPreview,
  });

  const filteredQuestionsList = draftExam.questions.filter((q) => {
    if (!qSearch.trim()) return true;
    const s = qSearch.trim().toLowerCase();
    return (
      q.word?.toLowerCase().includes(s) ||
      q.options?.[q.correctIndex]?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Admin Panel — Dynamic Marking &amp; Exams</h1>
          <p className="page-desc">
            Edit any examination&apos;s marking rules, negative penalties, pass threshold,
            and questions directly—nothing is hardcoded.
          </p>
        </div>

        <div className="row-gap">
          <button className="btn" onClick={handleCreateNewDraft}>
            <Plus size={15} />
            New Draft Exam
          </button>
          <button className="btn" onClick={onResetDefaults}>
            <RotateCcw size={15} />
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Exam Selector Bar */}
      <div className="card">
        <div className="row-between">
          <div className="field exam-select-field">
            <label className="field-label">Select Examination to Configure</label>
            <select
              className="select"
              value={draftExam.id}
              onChange={(e) => setSelectedExamId(e.target.value)}
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  [{ex.status.toUpperCase()}] {ex.title} ({ex.questions.length} Qs)
                </option>
              ))}
            </select>
          </div>

          <div className="row-gap" style={{ alignSelf: 'flex-end' }}>
            <button className="btn" onClick={handleDuplicateExam}>
              <Copy size={15} />
              Duplicate as Draft
            </button>
            {exams.length > 1 && (
              <button
                className="btn btn-danger"
                onClick={() => {
                  const remaining = exams.filter((e) => e.id !== draftExam.id);
                  onDeleteExam(draftExam.id);
                  if (remaining[0]) setSelectedExamId(remaining[0].id);
                }}
              >
                <Trash2 size={15} />
                Delete
              </button>
            )}
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          {isPublished ? (
            <div className={`alert ${unlockPublished ? 'alert-info' : 'alert-warning'}`}>
              {unlockPublished ? (
                <Unlock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <div style={{ flex: 1 }}>
                {unlockPublished ? (
                  <>
                    <strong>Editing Published Exam (Future Attempts Only):</strong>{' '}
                    Modify any marking rules or questions below and click{' '}
                    <strong>Save &amp; Publish Exam</strong>. All previously completed
                    exam results remain unchanged via their saved snapshots.
                  </>
                ) : (
                  <>
                    <strong>Published Examination:</strong> Unlock below to edit rules
                    for future attempts, or unpublish to Draft. Existing submitted
                    results are always protected by their marking snapshots.
                  </>
                )}
              </div>
              <div className="row-gap">
                {!unlockPublished ? (
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => setUnlockPublished(true)}
                  >
                    <Pencil size={14} />
                    Edit Published Rules
                  </button>
                ) : (
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      setDraftExam(JSON.parse(JSON.stringify(activeExam)));
                      setUnlockPublished(false);
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  className="btn btn-sm"
                  onClick={() => handleSave('draft')}
                >
                  <Unlock size={14} />
                  Unpublish to Draft
                </button>
              </div>
            </div>
          ) : (
            <div className="alert alert-info">
              <Unlock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <strong>Draft Mode (Editable):</strong> Configure marking rules,
                negative marking, decimal precision, pass percentage, and questions
                below, then save or publish.
              </div>
              <button
                className="btn btn-sm btn-success"
                onClick={() => handleSave('published')}
              >
                <CheckCircle2 size={14} />
                Publish Exam
              </button>
            </div>
          )}
        </div>

        {saveNotice && (
          <div className="alert alert-success" style={{ marginTop: 12 }}>
            <CheckCircle2 size={17} />
            <span>{saveNotice}</span>
          </div>
        )}
      </div>

      {/* Exam Metadata */}
      <div className="card stack">
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          1. Examination Details
        </h2>
        <div className="form-grid">
          <div className="field field-span-2">
            <label className="field-label">Examination Title</label>
            <input
              className="input"
              disabled={isLocked}
              value={draftExam.title}
              onChange={(e) =>
                setDraftExam((p) => ({ ...p, title: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label className="field-label">Duration (Minutes)</label>
            <input
              type="number"
              min="1"
              className="input mono"
              disabled={isLocked}
              value={draftExam.durationMinutes}
              onChange={(e) =>
                setDraftExam((p) => ({
                  ...p,
                  durationMinutes: Number(e.target.value) || 15,
                }))
              }
            />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label">Description / Source Note</label>
            <input
              className="input"
              disabled={isLocked}
              value={draftExam.subtitle}
              onChange={(e) =>
                setDraftExam((p) => ({ ...p, subtitle: e.target.value }))
              }
            />
          </div>
        </div>
      </div>

      {/* Marking Rules Configuration */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              2. Dynamic Marking &amp; Negative Marking Rules
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              Configure every marking rule directly for this examination.
            </p>
          </div>
        </div>

        {/* Toggles: Enable Negative Marking & Allow Decimal Marks */}
        <div className="form-grid">
          <label className="toggle-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Enable Negative Marking
              </div>
              <div className="field-hint">
                Disable completely to apply 0 deduction on wrong answers
              </div>
            </div>
            <input
              type="checkbox"
              disabled={isLocked}
              checked={Boolean(cfg.enableNegativeMarking)}
              onChange={(e) =>
                updateConfigField('enableNegativeMarking', e.target.checked)
              }
              style={{ width: 20, height: 20 }}
            />
          </label>

          <label className="toggle-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Allow Decimal Marks
              </div>
              <div className="field-hint">
                Supports values like 0.25, 0.50, 0.75, 1.25
              </div>
            </div>
            <input
              type="checkbox"
              disabled={isLocked}
              checked={Boolean(cfg.allowDecimalMarks)}
              onChange={(e) =>
                updateConfigField('allowDecimalMarks', e.target.checked)
              }
              style={{ width: 20, height: 20 }}
            />
          </label>
        </div>

        {/* All Numeric Marking Inputs */}
        <div className="form-grid">
          <div className="field">
            <label className="field-label">Correct Answer Marks (+)</label>
            <input
              type="number"
              step={stepValue}
              min="0"
              disabled={isLocked}
              className="input mono"
              value={cfg.correctMarks}
              onChange={(e) => updateConfigField('correctMarks', e.target.value)}
            />
            <span className="field-hint">Marks awarded per correct answer</span>
            {errors.correctMarks && (
              <span className="field-error">{errors.correctMarks}</span>
            )}
          </div>

          <div className="field">
            <label className="field-label">Wrong Answer Penalty (-)</label>
            <input
              type="number"
              step={stepValue}
              min="0"
              disabled={isLocked || !cfg.enableNegativeMarking}
              className="input mono"
              value={cfg.enableNegativeMarking ? cfg.negativeMarks : 0}
              onChange={(e) => updateConfigField('negativeMarks', e.target.value)}
            />
            <span className="field-hint">
              {cfg.enableNegativeMarking
                ? `Deducted per wrong answer (-${formatScore(cfg.negativeMarks)})`
                : 'Negative marking is disabled (0.00 deducted)'}
            </span>
            {errors.negativeMarks && (
              <span className="field-error">{errors.negativeMarks}</span>
            )}
          </div>

          <div className="field">
            <label className="field-label">Unanswered Question Marks</label>
            <input
              type="number"
              step={stepValue}
              disabled={isLocked}
              className="input mono"
              value={cfg.unansweredMarks}
              onChange={(e) => updateConfigField('unansweredMarks', e.target.value)}
            />
            <span className="field-hint">
              Default is 0 (no deduction unless explicitly configured)
            </span>
            {errors.unansweredMarks && (
              <span className="field-error">{errors.unansweredMarks}</span>
            )}
          </div>

          <div className="field">
            <label className="field-label">Pass Mark Percentage (Optional)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="e.g. 50 (leave empty for none)"
              disabled={isLocked}
              className="input mono"
              value={cfg.passMarkPercentage ?? ''}
              onChange={(e) =>
                updateConfigField(
                  'passMarkPercentage',
                  e.target.value === '' ? null : e.target.value
                )
              }
            />
            <span className="field-hint">Optional Pass/Fail threshold (%)</span>
            {errors.passMarkPercentage && (
              <span className="field-error">{errors.passMarkPercentage}</span>
            )}
          </div>

          <div className="field">
            <label className="field-label">Maximum Examination Marks</label>
            <input
              type="number"
              step={stepValue}
              min="0"
              disabled={isLocked || Boolean(cfg.autoCalculateMaxMarks)}
              className="input mono"
              value={
                cfg.autoCalculateMaxMarks
                  ? draftExam.questions.length * (Number(cfg.correctMarks) || 0)
                  : cfg.maximumMarks
              }
              onChange={(e) => updateConfigField('maximumMarks', e.target.value)}
            />
            <label
              className="row-gap"
              style={{ fontSize: 12, color: '#475569', marginTop: 2 }}
            >
              <input
                type="checkbox"
                disabled={isLocked}
                checked={Boolean(cfg.autoCalculateMaxMarks)}
                onChange={(e) =>
                  updateConfigField('autoCalculateMaxMarks', e.target.checked)
                }
              />
              Auto-calculate (Questions × Correct Marks)
            </label>
            {errors.maximumMarks && (
              <span className="field-error">{errors.maximumMarks}</span>
            )}
          </div>
        </div>

        {Number(cfg.unansweredMarks) < 0 && (
          <div className="alert alert-warning">
            <AlertTriangle size={17} />
            <span>
              You explicitly configured negative marks ({cfg.unansweredMarks}) for
              unanswered questions. Normally unanswered questions are 0.
            </span>
          </div>
        )}

        {!isLocked && (
          <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => handleSave('draft')}>
              <Save size={15} />
              Save as Draft
            </button>
            <button
              className="btn btn-success"
              onClick={() => handleSave('published')}
            >
              <CheckCircle2 size={15} />
              Save &amp; Publish Exam
            </button>
          </div>
        )}
      </div>

      {/* Live Formula Simulator */}
      <div className="card stack">
        <div className="row-between">
          <div className="row-gap">
            <Calculator size={18} className="text-primary" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Live Marking Formula Simulator
            </h2>
          </div>
          <span className="text-muted" style={{ fontSize: 12.5 }}>
            Preview exact score &amp; percentage with current rules
          </span>
        </div>

        <div className="form-grid">
          <div className="field">
            <label className="field-label">Simulated Correct Answers</label>
            <input
              type="number"
              min="0"
              className="input mono"
              value={simCorrect}
              onChange={(e) => setSimCorrect(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label">Simulated Wrong Answers</label>
            <input
              type="number"
              min="0"
              className="input mono"
              value={simWrong}
              onChange={(e) => setSimWrong(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label">Simulated Unanswered Questions</label>
            <input
              type="number"
              min="0"
              className="input mono"
              value={simUnanswered}
              onChange={(e) => setSimUnanswered(e.target.value)}
            />
          </div>
        </div>

        <div className="formula-box">
          <div>
            ({simResult.correctAnswers} × {cfg.correctMarks}) - ({simResult.wrongAnswers} ×{' '}
            {simResult.effectiveNegativePenalty}) + ({simResult.unansweredQuestions} ×{' '}
            {cfg.unansweredMarks}) ={' '}
            <span className={simResult.finalScore < 0 ? 'formula-neg' : 'formula-pos'}>
              {formatScore(simResult.finalScore)}
            </span>{' '}
            / {formatScore(simResult.maximumPossibleMarks)} (
            <span className={simResult.percentage < 0 ? 'formula-neg' : 'formula-highlight'}>
              {formatPercentage(simResult.percentage)}
            </span>
            )
            {simResult.passStatus && ` • ${simResult.passStatus}`}
          </div>
        </div>
      </div>

      {/* Question Management, 333-Word Generator, Inline Editor & Bulk Importer */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              3. Examination Questions ({draftExam.questions.length})
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              Generate from any slice of the 333-word GRE bank, edit any question
              inline, or import custom lines.
            </p>
          </div>

          <input
            type="search"
            className="input review-search-input"
            placeholder="Filter questions..."
            value={qSearch}
            onChange={(e) => setQSearch(e.target.value)}
          />
        </div>

        {errors.questions && <div className="alert alert-danger">{errors.questions}</div>}

        {!isLocked && (
          <div className="stack" style={{ gap: 16 }}>
            {/* Dynamic 333-Word Bank Generator */}
            <div className="card-muted stack">
              <div className="row-gap">
                <Sparkles size={16} className="text-primary" />
                <h4 style={{ margin: 0, fontSize: 15 }}>
                  Dynamic Generator from 333-Word Master Bank
                </h4>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label">From Word # (1–333)</label>
                  <input
                    type="number"
                    min="1"
                    max="333"
                    className="input mono"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">To Word # (1–333)</label>
                  <input
                    type="number"
                    min="1"
                    max="333"
                    className="input mono"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Question Count (0 = all in range)</label>
                  <input
                    type="number"
                    min="0"
                    max="333"
                    className="input mono"
                    value={sampleCount}
                    onChange={(e) => setSampleCount(e.target.value)}
                  />
                </div>
                <label className="toggle-row" style={{ alignSelf: 'end' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>Shuffle Order</span>
                  <input
                    type="checkbox"
                    checked={shuffleSelection}
                    onChange={(e) => setShuffleSelection(e.target.checked)}
                    style={{ width: 18, height: 18 }}
                  />
                </label>
              </div>
              <div className="row-gap">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleGenerateFrom333Bank('replace')}
                >
                  Replace Questions with Selection
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleGenerateFrom333Bank('append')}
                >
                  Append Selection to Exam
                </button>
              </div>
            </div>

            <div className="form-grid" style={{ alignItems: 'start' }}>
              {/* Single Question Form */}
              <form className="card-muted stack" onSubmit={handleAddSingleQuestion}>
                <h4 style={{ margin: 0, fontSize: 15 }}>Add Single GRE Question</h4>
                <div className="field">
                  <label className="field-label">GRE Word</label>
                  <input
                    className="input"
                    placeholder="e.g. Bolster"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                  />
                </div>
                {newOptions.map((opt, idx) => (
                  <div className="field" key={idx}>
                    <label className="field-label">
                      Option {idx + 1} {idx === Number(newCorrectIndex) ? '(Correct)' : ''}
                    </label>
                    <div className="option-edit-row">
                      <input
                        type="radio"
                        name="newCorrectIdx"
                        checked={Number(newCorrectIndex) === idx}
                        onChange={() => setNewCorrectIndex(idx)}
                      />
                      <input
                        className="input"
                        placeholder={`English meaning ${idx + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...newOptions];
                          next[idx] = e.target.value;
                          setNewOptions(next);
                        }}
                      />
                      <input
                        className="input"
                        placeholder="বাংলা অর্থ (ঐচ্ছিক)"
                        value={newOptionBns[idx]}
                        onChange={(e) => {
                          const next = [...newOptionBns];
                          next[idx] = e.target.value;
                          setNewOptionBns(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div className="field">
                  <label className="field-label">Bangla Explanation (Optional)</label>
                  <input
                    className="input"
                    placeholder="বাংলা ব্যাখ্যা লিখুন (ঐচ্ছিক)"
                    value={newExplanationBn}
                    onChange={(e) => setNewExplanationBn(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Add Question
                </button>
              </form>

              {/* Bulk Doc Importer */}
              <div className="card-muted stack">
                <h4 style={{ margin: 0, fontSize: 15 }}>
                  Bulk Import from Barron&apos;s Doc / Table
                </h4>
                <p className="field-hint" style={{ margin: 0 }}>
                  Paste lines formatted as <code>No | Word | English Synonym</code> or{' '}
                  <code>Word | Synonym</code> (or tab/CSV). Distractors are auto-generated.
                </p>
                <textarea
                  className="textarea mono"
                  rows={8}
                  placeholder={'39 | Bolster | support; reinforce\n42 | Burgeon | grow forth; send out buds\n63 | Contrite | penitent'}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleBulkImport}
                  disabled={!bulkText.trim()}
                >
                  <Upload size={14} /> Import Questions
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Inline Question Editor */}
        {editingQuestion && !isLocked && (
          <form className="card-muted stack" onSubmit={handleSaveEditedQuestion}>
            <div className="row-between">
              <h4 style={{ margin: 0, fontSize: 15 }}>
                Edit Question: {editingQuestion.word}
              </h4>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEditingQuestion(null)}
              >
                <X size={14} /> Cancel
              </button>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label">Word</label>
                <input
                  className="input"
                  value={editingQuestion.word}
                  onChange={(e) =>
                    setEditingQuestion((p) => ({ ...p, word: e.target.value }))
                  }
                />
              </div>
              <div className="field field-span-2">
                <label className="field-label">English Prompt</label>
                <input
                  className="input"
                  value={editingQuestion.prompt}
                  onChange={(e) =>
                    setEditingQuestion((p) => ({ ...p, prompt: e.target.value }))
                  }
                />
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label className="field-label">Bangla Prompt (বাংলা প্রশ্ন)</label>
                <input
                  className="input"
                  value={editingQuestion.banglaPrompt || ''}
                  onChange={(e) =>
                    setEditingQuestion((p) => ({ ...p, banglaPrompt: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              {editingQuestion.options.map((opt, idx) => (
                <div className="option-edit-row" key={idx}>
                  <input
                    type="radio"
                    name="editCorrectIdx"
                    checked={Number(editingQuestion.correctIndex) === idx}
                    onChange={() =>
                      setEditingQuestion((p) => ({ ...p, correctIndex: idx }))
                    }
                  />
                  <input
                    className="input"
                    value={opt}
                    onChange={(e) => {
                      const next = [...editingQuestion.options];
                      next[idx] = e.target.value;
                      setEditingQuestion((p) => ({ ...p, options: next }));
                    }}
                  />
                  <input
                    className="input"
                    placeholder="বাংলা অর্থ"
                    value={editingQuestion.optionMeaningsBn?.[idx] || ''}
                    onChange={(e) => {
                      const next = [...(editingQuestion.optionMeaningsBn || ['', '', '', ''])];
                      next[idx] = e.target.value;
                      setEditingQuestion((p) => ({ ...p, optionMeaningsBn: next }));
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label">English Explanation</label>
                <input
                  className="input"
                  value={editingQuestion.explanation || ''}
                  onChange={(e) =>
                    setEditingQuestion((p) => ({ ...p, explanation: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">Bangla Explanation (বাংলা ব্যাখ্যা)</label>
                <input
                  className="input"
                  value={editingQuestion.explanationBn || ''}
                  onChange={(e) =>
                    setEditingQuestion((p) => ({ ...p, explanationBn: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary btn-sm">
                <Save size={14} /> Update Question
              </button>
            </div>
          </form>
        )}

        {/* Question List */}
        <div className="table-wrap" style={{ maxHeight: 460, overflowY: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Word</th>
                <th>Correct Synonym / Answer</th>
                {!isLocked && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredQuestionsList.map((q, idx) => (
                <tr key={q.id}>
                  <td className="mono">{idx + 1}</td>
                  <td>
                    <strong>{q.word}</strong>
                    {q.docNo && (
                      <span className="text-muted" style={{ fontSize: 12, marginLeft: 6 }}>
                        (Doc #{q.docNo})
                      </span>
                    )}
                  </td>
                  <td>
                    <div>{q.options[q.correctIndex]}</div>
                    {q.optionMeaningsBn?.[q.correctIndex] && (
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        বাংলা: {q.optionMeaningsBn[q.correctIndex]}
                      </div>
                    )}
                  </td>
                  {!isLocked && (
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ marginRight: 6 }}
                        onClick={() =>
                          setEditingQuestion(JSON.parse(JSON.stringify(q)))
                        }
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemoveQuestion(q.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filteredQuestionsList.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-muted" style={{ textAlign: 'center' }}>
                    No matching questions in this examination.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FirebaseSettingsCard
        firebaseStatus={firebaseStatus}
        isSyncing={isSyncing}
        syncInfo={syncInfo}
        onSyncFirebase={onSyncFirebase}
        onConfigChanged={onFirebaseConfigChanged}
      />
    </div>
  );
}
