import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Lock,
  Calculator,
  RotateCcw,
} from 'lucide-react';
import {
  formatPercentage,
  formatScore,
  formatSignedScore,
} from '../utils/markingEngine';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function ResultView({ result, onBack, onRetake }) {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  if (!result) {
    return (
      <div className="card">
        <p>Result record not found.</p>
        <button className="btn" onClick={onBack}>
          Back
        </button>
      </div>
    );
  }

  const snap = result.markingSnapshot;
  const query = searchTerm.trim().toLowerCase();
  const filteredQuestions = (result.questionResults || []).filter((q) => {
    const matchesStatus = filter === 'all' || q.status === filter;
    if (!matchesStatus) return false;
    if (!query) return true;
    return (
      q.word?.toLowerCase().includes(query) ||
      q.explanation?.toLowerCase().includes(query) ||
      q.explanationBn?.toLowerCase().includes(query)
    );
  });

  const isNegativeScore = result.finalScore < 0;
  const isNegativePct = result.percentage < 0;

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="row-gap" style={{ marginBottom: 8 }}>
            <button className="btn btn-sm" onClick={onBack}>
              <ArrowLeft size={14} /> Back
            </button>
            <span className="pill">
              <Lock size={12} /> Immutable Snapshot Saved
            </span>
          </div>
          <h1 className="page-title">{result.examTitle} — Result</h1>
          <p className="page-desc">
            Submitted on {new Date(result.submittedAt).toLocaleString()} • Time spent:{' '}
            {Math.floor(result.timeSpentSeconds / 60)}m {result.timeSpentSeconds % 60}s
          </p>
        </div>

        {onRetake && (
          <button className="btn btn-primary" onClick={() => onRetake(result.examId)}>
            <RotateCcw size={15} />
            Retake Exam
          </button>
        )}
      </div>

      {/* Hero Score & Pass/Fail Banner */}
      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 18,
          alignItems: 'center',
        }}
      >
        <div>
          <div className="stat-label">Final Score</div>
          <div
            className={`mono ${isNegativeScore ? 'text-danger' : 'text-primary'}`}
            style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.1 }}
          >
            {formatScore(result.finalScore)}
            <span style={{ fontSize: 18, color: '#64748b', fontWeight: 600 }}>
              {' '}
              / {formatScore(result.maximumPossibleMarks)}
            </span>
          </div>
          {isNegativeScore && (
            <div className="text-danger" style={{ fontSize: 12.5, marginTop: 6, fontWeight: 600 }}>
              Negative score preserved accurately due to wrong-answer deductions.
            </div>
          )}
        </div>

        <div>
          <div className="stat-label">Percentage Score</div>
          <div
            className={`mono ${isNegativePct ? 'text-danger' : ''}`}
            style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}
          >
            {formatPercentage(result.percentage)}
          </div>
          <div className="text-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
            Formula: (Final Score ÷ Maximum Possible Marks) × 100
          </div>
        </div>

        <div>
          <div className="stat-label">Pass / Fail Status</div>
          {result.passStatus === 'PASS' && (
            <div className="row-gap">
              <span
                className="pill pill-success"
                style={{ fontSize: 16, padding: '8px 16px', fontWeight: 800 }}
              >
                <CheckCircle2 size={18} /> PASS
              </span>
              <span className="text-muted" style={{ fontSize: 13 }}>
                Required: {result.passMarkPercentage}%
              </span>
            </div>
          )}
          {result.passStatus === 'FAIL' && (
            <div className="row-gap">
              <span
                className="pill pill-danger"
                style={{ fontSize: 16, padding: '8px 16px', fontWeight: 800 }}
              >
                <XCircle size={18} /> FAIL
              </span>
              <span className="text-muted" style={{ fontSize: 13 }}>
                Required: {result.passMarkPercentage}%
              </span>
            </div>
          )}
          {result.passStatus === null && (
            <span className="pill" style={{ fontSize: 14, padding: '7px 14px' }}>
              Not Configured
            </span>
          )}
        </div>
      </div>

      {/* All Required Result Fields */}
      <div className="card stack">
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          Complete Score &amp; Marking Breakdown
        </h2>

        <div className="breakdown-grid">
          <div className="breakdown-item">
            <div className="breakdown-label">Total Questions</div>
            <div className="breakdown-val mono">{result.totalQuestions}</div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Correct Answers</div>
            <div className="breakdown-val mono text-success">
              {result.correctAnswers}
            </div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Wrong Answers</div>
            <div className="breakdown-val mono text-danger">{result.wrongAnswers}</div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Unanswered Questions</div>
            <div className="breakdown-val mono">{result.unansweredQuestions}</div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Marks from Correct Answers</div>
            <div className="breakdown-val mono text-success">
              {formatSignedScore(result.marksFromCorrect)}
            </div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Marks Deducted for Wrong Answers</div>
            <div className="breakdown-val mono text-danger">
              {result.marksDeductedForWrong > 0
                ? `-${formatScore(result.marksDeductedForWrong)}`
                : '0.00'}
            </div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Marks from Unanswered Questions</div>
            <div className="breakdown-val mono">
              {formatSignedScore(result.marksFromUnanswered)}
            </div>
          </div>

          <div className="breakdown-item">
            <div className="breakdown-label">Maximum Possible Marks</div>
            <div className="breakdown-val mono">
              {formatScore(result.maximumPossibleMarks)}
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Formula Calculation Box */}
      <div className="card stack">
        <div className="row-between">
          <div className="row-gap">
            <Calculator size={18} className="text-primary" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Transparent Score Calculation
            </h2>
          </div>
          <span className="text-muted" style={{ fontSize: 12.5 }}>
            Intermediate values unrounded; final display rounded to 2 decimal places
          </span>
        </div>

        <div className="formula-box">
          <div>
            Final Score = (Correct × Correct Marks) - (Wrong × Negative Marks) +
            (Unanswered × Unanswered Marks)
          </div>
          <div style={{ marginTop: 8 }}>
            Correct Marks:{' '}
            <span className="formula-pos">
              {result.correctAnswers} × {snap.correctMarks} ={' '}
              {result.marksFromCorrectRaw}
            </span>
          </div>
          <div>
            Wrong Deduction:{' '}
            <span className="formula-neg">
              {result.wrongAnswers} ×{' '}
              {snap.enableNegativeMarking ? snap.negativeMarks : 0} ={' '}
              {result.marksDeductedWrongRaw}
            </span>
            {!snap.enableNegativeMarking && ' (Negative marking disabled)'}
          </div>
          <div>
            Unanswered Marks:{' '}
            <span className="formula-highlight">
              {result.unansweredQuestions} × {snap.unansweredMarks} ={' '}
              {result.marksFromUnansweredRaw}
            </span>
          </div>
          <div style={{ marginTop: 8, borderTop: '1px solid #334155', paddingTop: 8 }}>
            Final Score = {result.marksFromCorrectRaw} - {result.marksDeductedWrongRaw} +{' '}
            {result.marksFromUnansweredRaw} ={' '}
            <span className={isNegativeScore ? 'formula-neg' : 'formula-pos'}>
              {formatScore(result.finalScore)}
            </span>
          </div>
          <div>
            Percentage = ({result.finalScoreRaw} ÷ {result.maximumPossibleMarksRaw}) × 100
            ={' '}
            <span className={isNegativePct ? 'formula-neg' : 'formula-highlight'}>
              {formatPercentage(result.percentage)}
            </span>
          </div>
        </div>

        <div className="alert alert-info">
          <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Snapshot Guarantee:</strong> This result permanently stores the marking
            configuration active at submission (+{formatScore(snap.correctMarks)} correct,{' '}
            {snap.enableNegativeMarking
              ? `-${formatScore(snap.negativeMarks)} wrong`
              : '0.00 wrong (disabled)'}
            , {formatScore(snap.unansweredMarks)} unanswered, Max{' '}
            {formatScore(snap.maximumMarks)}). Editing the exam&apos;s marking settings in
            the Admin Panel later will not change this historical score.
          </span>
        </div>
      </div>

      {/* Question-by-Question Bilingual Review Cards */}
      <div className="stack" style={{ gap: 14 }}>
        <div className="card" style={{ padding: '18px 22px' }}>
          <div className="row-between">
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                Detailed Answer Review &amp; বাংলা ব্যাখ্যা
              </h2>
              <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                Each question shows all options with Bangla meanings and a bilingual
                explanation.
              </p>
            </div>

            <div className="row-gap review-filter-bar">
              <input
                type="search"
                className="input review-search-input"
                placeholder="Search word (e.g. Zealot)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button
                className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('all')}
              >
                All ({result.totalQuestions})
              </button>
              <button
                className={`btn btn-sm ${filter === 'correct' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('correct')}
              >
                Correct ({result.correctAnswers})
              </button>
              <button
                className={`btn btn-sm ${filter === 'wrong' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('wrong')}
              >
                Wrong ({result.wrongAnswers})
              </button>
              <button
                className={`btn btn-sm ${filter === 'unanswered' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('unanswered')}
              >
                Unanswered ({result.unansweredQuestions})
              </button>
            </div>
          </div>
        </div>

        <div className="review-list">
          {filteredQuestions.map((q) => {
            const banglaPrompt =
              q.banglaPrompt ||
              `GRE শব্দ '${q.word}'-এর সাথে কোন ইংরেজি সমার্থক শব্দ বা সংজ্ঞা সবচেয়ে ভালোভাবে মিলে?`;

            return (
              <div key={q.questionId} className="review-q-card">
                <div className="review-q-header">
                  <div className="review-q-main">
                    <h3 className="review-q-title">
                      <span className="review-q-num">Q{q.questionNumber}.</span>
                      {q.prompt ||
                        `Which English synonym or definition best matches the GRE word '${q.word}'?`}
                    </h3>
                    <div className="review-bn-prompt">
                      বাংলা প্রশ্ন: {banglaPrompt}
                    </div>
                  </div>

                  <div className="row-gap review-q-badges">
                    {q.docNo && (
                      <span className="pill mono">Word #{q.docNo}</span>
                    )}
                    <span
                      className={`pill mono ${
                        q.marksAwarded > 0
                          ? 'pill-success'
                          : q.marksAwarded < 0
                            ? 'pill-danger'
                            : ''
                      }`}
                    >
                      {formatSignedScore(q.marksAwarded)} marks
                    </span>

                    {q.status === 'correct' && (
                      <span className="pill pill-success">
                        Correct (সঠিক উত্তর)
                      </span>
                    )}
                    {q.status === 'wrong' && (
                      <span className="pill pill-danger">
                        Wrong (ভুল উত্তর)
                      </span>
                    )}
                    {q.status === 'unanswered' && (
                      <span className="pill">
                        Unanswered (উত্তর দেওয়া হয়নি)
                      </span>
                    )}
                  </div>
                </div>

                {/* 2x2 Options Grid */}
                <div className="review-options-grid">
                  {q.options.map((optText, idx) => {
                    const isCorrectOpt = idx === Number(q.correctIndex);
                    const isUserSelected =
                      q.selectedIndex !== null && idx === Number(q.selectedIndex);
                    const isWrongSelected = isUserSelected && !isCorrectOpt;

                    const bnMeaning = q.optionMeaningsBn?.[idx];
                    const letter = OPTION_LETTERS[idx] || idx + 1;

                    return (
                      <div
                        key={idx}
                        className={`review-opt-card ${
                          isCorrectOpt ? 'is-correct' : ''
                        } ${isWrongSelected ? 'is-wrong' : ''}`}
                      >
                        <div className="review-opt-top">
                          <div className="review-opt-en">
                            {letter}. {optText}
                          </div>

                          {isCorrectOpt && isUserSelected && (
                            <span className="review-opt-tag correct">
                              ✓ Your Answer • Correct
                            </span>
                          )}
                          {isCorrectOpt && !isUserSelected && (
                            <span className="review-opt-tag correct">✓ Correct</span>
                          )}
                          {isWrongSelected && (
                            <span className="review-opt-tag wrong">
                              ✗ Your Answer
                            </span>
                          )}
                        </div>

                        {bnMeaning && (
                          <div className="review-opt-bn">
                            বাংলা অর্থ: {bnMeaning}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Bilingual Explanation Footer */}
                {(q.explanation || q.explanationBn) && (
                  <div className="review-explanation">
                    {q.explanation && (
                      <div>
                        <strong>Explanation:</strong> {q.explanation}
                      </div>
                    )}
                    {q.explanationBn && (
                      <div>
                        <span className="review-bn-exp-label">বাংলা ব্যাখ্যা:</span>{' '}
                        {q.explanationBn}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
