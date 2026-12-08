import React from 'react';
import {
  Play,
  BookOpen,
  Clock,
  CheckCircle2,
  XCircle,
  Sliders,
  History,
  Award,
} from 'lucide-react';
import MarkingSummaryStrip from './MarkingSummaryStrip';
import { formatPercentage, formatScore, roundToTwo } from '../utils/markingEngine';

export default function DashboardView({
  exams,
  results,
  onStartExam,
  onEditExam,
  onViewResult,
  onNavigate,
}) {
  const publishedExams = exams.filter((e) => e.status === 'published');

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
          <h1 className="page-title">GRE Vocabulary Examination Portal</h1>
          <p className="page-desc">
            Practice Barron&apos;s High-Frequency GRE Vocabulary with per-exam dynamic marking,
            configurable negative penalties, and immutable snapshot-based results.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            className="btn btn-primary btn-hero-action"
            disabled={publishedExams.length === 0}
            onClick={() => publishedExams[0] && onStartExam(publishedExams[0])}
          >
            <Play size={16} />
            Custom Range Exam
          </button>
          <button className="btn" onClick={() => onNavigate('history')}>
            <History size={16} />
            Exam History ({results.length})
          </button>
          <button className="btn" onClick={() => onNavigate('admin')}>
            <Sliders size={16} />
            Admin Panel
          </button>
        </div>
      </div>

      {/* Consistent Summary Stats from Stored Result Snapshots */}
      <div className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <div className="stat-label">Published Exams</div>
          <div className="stat-value mono">{publishedExams.length}</div>
          <div className="stat-sub">
            {exams.length - publishedExams.length} draft exam(s) in Admin Panel
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Completed Attempts</div>
          <div className="stat-value mono">{totalAttempts}</div>
          <div className="stat-sub">Each stored with an immutable marking snapshot</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Average Percentage</div>
          <div
            className={`stat-value mono ${
              averagePercentage !== null && averagePercentage < 0 ? 'text-danger' : ''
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

      {/* Published Examinations */}
      <section className="stack" style={{ gap: 14 }}>
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
              Available Examinations
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: 13.5 }}>
              Review each exam&apos;s active marking &amp; negative marking rules before starting.
            </p>
          </div>
        </div>

        {publishedExams.length === 0 ? (
          <div className="card">
            <p style={{ margin: 0 }} className="text-muted">
              No published examinations available. Go to the Admin Panel to publish an exam.
            </p>
          </div>
        ) : (
          <div className="exams-grid">
            {publishedExams.map((exam) => {
              const cfg = exam.markingConfig;
              const attemptsForExam = results.filter((r) => r.examId === exam.id);
              return (
                <div key={exam.id} className="exam-card">
                  <div className="stack" style={{ gap: 12 }}>
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <span className="pill pill-primary">
                        +{formatScore(cfg.correctMarks)} /{' '}
                        {cfg.enableNegativeMarking
                          ? `-${formatScore(cfg.negativeMarks)}`
                          : '0.00'}
                      </span>
                      {cfg.enableNegativeMarking ? (
                        <span className="pill pill-danger">Negative Marking On</span>
                      ) : (
                        <span className="pill pill-success">No Negative Marking</span>
                      )}
                    </div>

                    <div>
                      <h3 className="exam-card-title">{exam.title}</h3>
                      <p className="exam-card-sub">{exam.subtitle}</p>
                    </div>

                    <div className="pill-row">
                      <span className="pill">
                        <BookOpen size={13} />
                        {exam.questions.length} Questions
                      </span>
                      <span className="pill">
                        <Clock size={13} />
                        {exam.durationMinutes} min
                      </span>
                      {attemptsForExam.length > 0 && (
                        <span className="pill">
                          <Award size={13} />
                          {attemptsForExam.length} attempt(s)
                        </span>
                      )}
                    </div>

                    <MarkingSummaryStrip
                      config={cfg}
                      questionCount={exam.questions.length}
                    />
                  </div>

                  <div className="exam-card-actions">
                    <button
                      className="btn btn-primary"
                      disabled={exam.questions.length === 0}
                      onClick={() => onStartExam(exam)}
                    >
                      <Play size={15} />
                      Configure &amp; Start
                    </button>
                    {onEditExam && (
                      <button
                        className="btn"
                        title="Edit exam marking rules & questions"
                        onClick={() => onEditExam(exam.id)}
                      >
                        <Sliders size={15} />
                        Edit Exam
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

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
                  <th>Marking Snapshot</th>
                  <th>C / W / U</th>
                  <th>Final Score</th>
                  <th>Percentage</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.examTitle}</strong>
                      <div style={{ fontSize: 12 }} className="text-muted">
                        {new Date(r.submittedAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12.5 }}>
                      +{formatScore(r.markingSnapshot.correctMarks)} /{' '}
                      {r.markingSnapshot.enableNegativeMarking
                        ? `-${formatScore(r.markingSnapshot.negativeMarks)}`
                        : '0.00'}{' '}
                      / {formatScore(r.markingSnapshot.unansweredMarks)}
                    </td>
                    <td className="mono">
                      <span className="text-success">{r.correctAnswers}</span> /{' '}
                      <span className="text-danger">{r.wrongAnswers}</span> /{' '}
                      <span>{r.unansweredQuestions}</span>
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
