import React, { useEffect, useState } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  RotateCcw,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import { formatScore } from '../utils/markingEngine';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function ExamRunnerView({ exam, onSubmitExam, onCancel }) {
  const questions = exam.questions || [];
  const cfg = exam.markingConfig;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const totalDurationSeconds = Math.max(1, Number(exam.durationMinutes || 15)) * 60;
  const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (elapsedSeconds >= totalDurationSeconds) {
      onSubmitExam(answers, totalDurationSeconds);
    }
  }, [elapsedSeconds, totalDurationSeconds]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] !== null
  ).length;
  const unansweredCount = questions.length - answeredCount;

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleSelectOption = (optionIdx) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIdx,
    }));
  };

  const handleClearSelection = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  if (!currentQuestion) {
    return (
      <div className="card">
        <p>This examination has no questions.</p>
        <button className="btn" onClick={onCancel}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const selectedOption = answers[currentQuestion.id];
  const isSelected = selectedOption !== undefined && selectedOption !== null;

  return (
    <div className="stack">
      {/* Top Exam Header & Live Marking Banner */}
      <div className="card" style={{ padding: '16px 22px' }}>
        <div className="row-between">
          <div>
            <div className="row-gap" style={{ marginBottom: 4 }}>
              <button className="btn btn-sm" onClick={onCancel}>
                <ArrowLeft size={14} /> Exit
              </button>
              {cfg.enableNegativeMarking ? (
                <span className="pill pill-danger">
                  Wrong: -{formatScore(cfg.negativeMarks)}
                </span>
              ) : (
                <span className="pill pill-success">Negative Marking Disabled</span>
              )}
            </div>
            <h2 style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 800 }}>
              {exam.title}
            </h2>
          </div>

          <div className="row-gap exam-runner-top-actions">
            <div
              className={`pill mono ${remainingSeconds <= 60 ? 'pill-danger' : ''}`}
              style={{ fontSize: 15, padding: '8px 14px', fontWeight: 700 }}
            >
              <Clock size={16} />
              {formatTimer(remainingSeconds)}
            </div>
            <button
              className="btn btn-success"
              onClick={() => setShowConfirmModal(true)}
            >
              <Send size={15} />
              Submit Exam
            </button>
          </div>
        </div>

        <div
          className="row-gap"
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid #e2e8f0',
            fontSize: 13,
            color: '#475569',
          }}
        >
          <span>
            Marking Rules:{' '}
            <strong className="mono text-success">
              +{formatScore(cfg.correctMarks)} Correct
            </strong>{' '}
            |{' '}
            <strong className="mono text-danger">
              {cfg.enableNegativeMarking
                ? `-${formatScore(cfg.negativeMarks)} Wrong`
                : '0.00 Wrong'}
            </strong>{' '}
            |{' '}
            <strong className="mono">
              {Number(cfg.unansweredMarks) > 0
                ? `+${formatScore(cfg.unansweredMarks)}`
                : formatScore(cfg.unansweredMarks)}{' '}
              Unanswered
            </strong>
          </span>
          <span style={{ marginLeft: 'auto' }} className="mono">
            Max Marks: <strong>{formatScore(cfg.maximumMarks || questions.length * cfg.correctMarks)}</strong>
          </span>
        </div>
      </div>

      <div className="exam-layout">
        {/* Main Question Card */}
        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <span className="pill pill-primary">
              Question {currentIndex + 1} of {questions.length}
            </span>
            {currentQuestion.docNo && (
              <span className="pill mono">Doc Word #{currentQuestion.docNo}</span>
            )}
          </div>

          <h3 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800 }}>
            {currentQuestion.word}
          </h3>
          <p style={{ margin: 0, color: '#475569', fontSize: 15 }}>
            {currentQuestion.prompt}
          </p>

          <div className="option-list">
            {currentQuestion.options.map((opt, idx) => {
              const active = selectedOption === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`option-item ${active ? 'selected' : ''}`}
                  onClick={() => handleSelectOption(idx)}
                >
                  <span className="option-letter">{OPTION_LETTERS[idx] || idx + 1}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div
            className="row-between exam-actions-bar"
            style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}
          >
            <button
              type="button"
              className="btn"
              disabled={!isSelected}
              onClick={handleClearSelection}
            >
              <RotateCcw size={14} />
              Clear Selection (Leave Unanswered)
            </button>

            <div className="exam-nav-buttons">
              <button
                type="button"
                className="btn"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => setShowConfirmModal(true)}
                >
                  <Send size={15} />
                  Review &amp; Submit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <aside className="card">
          <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>
            Question Navigator
          </h4>

          <div className="row-gap" style={{ marginBottom: 14, fontSize: 12.5 }}>
            <span className="pill pill-success">Answered: {answeredCount}</span>
            <span className="pill">Unanswered: {unansweredCount}</span>
          </div>

          <div className="palette-grid">
            {questions.map((q, idx) => {
              const qAnswered = answers[q.id] !== undefined && answers[q.id] !== null;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`palette-btn ${qAnswered ? 'answered' : ''} ${
                    idx === currentIndex ? 'current' : ''
                  }`}
                  onClick={() => setCurrentIndex(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {cfg.enableNegativeMarking && (
            <div className="alert alert-warning" style={{ marginTop: 16, fontSize: 12.5 }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Negative marking is active (<strong>-{formatScore(cfg.negativeMarks)}</strong> per
                wrong answer). Unanswered questions earn{' '}
                <strong>{formatScore(cfg.unansweredMarks)}</strong>.
              </span>
            </div>
          )}
        </aside>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal-backdrop">
          <div className="modal-card stack">
            <div>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                Submit Examination?
              </h3>
              <p className="text-muted" style={{ margin: '6px 0 0', fontSize: 13.5 }}>
                Your score will be calculated immediately using this examination&apos;s
                marking snapshot.
              </p>
            </div>

            <div className="marking-strip">
              <div className="marking-strip-item">
                <span className="marking-strip-label">Total</span>
                <span className="marking-strip-val mono">{questions.length}</span>
              </div>
              <div className="marking-strip-item">
                <span className="marking-strip-label">Answered</span>
                <span className="marking-strip-val mono text-success">
                  {answeredCount}
                </span>
              </div>
              <div className="marking-strip-item">
                <span className="marking-strip-label">Unanswered</span>
                <span className="marking-strip-val mono">{unansweredCount}</span>
              </div>
            </div>

            <div className="row-between">
              <button
                type="button"
                className="btn"
                onClick={() => setShowConfirmModal(false)}
              >
                Continue Exam
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => {
                  setShowConfirmModal(false);
                  onSubmitExam(answers, elapsedSeconds);
                }}
              >
                <Send size={15} />
                Confirm &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
