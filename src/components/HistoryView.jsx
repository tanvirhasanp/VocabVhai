import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  Lock,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import { formatPercentage, formatScore } from '../utils/markingEngine';

export default function HistoryView({ results, onViewResult, onClearHistory }) {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Examination History</h1>
          <p className="page-desc">
            Every submitted attempt stores its own marking configuration snapshot. Scores
            remain consistent across the Result Page, Dashboard, and Exam History even if
            an administrator updates an exam&apos;s rules later.
          </p>
        </div>

        {results.length > 0 && (
          <button className="btn btn-danger btn-sm" onClick={onClearHistory}>
            <Trash2 size={14} />
            Clear History
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <ClipboardList
            size={36}
            style={{ color: '#94a3b8', marginBottom: 10 }}
          />
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>No Exam Attempts Yet</h3>
          <p className="text-muted" style={{ margin: 0, fontSize: 14 }}>
            Complete any published GRE Vocabulary examination from the Dashboard to see
            your detailed score breakdown and snapshot history here.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Examination &amp; Date</th>
                <th>Stored Marking Snapshot</th>
                <th>Breakdown (C / W / U)</th>
                <th>Final Score</th>
                <th>Max Marks</th>
                <th>Percentage</th>
                <th>Pass / Fail</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const snap = r.markingSnapshot;
                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.examTitle}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {new Date(r.submittedAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div className="row-gap" style={{ gap: 6 }}>
                        <span className="pill">
                          <Lock size={11} /> Snapshot
                        </span>
                      </div>
                      <div className="mono text-muted" style={{ fontSize: 12, marginTop: 4 }}>
                        +{formatScore(snap.correctMarks)} /{' '}
                        {snap.enableNegativeMarking
                          ? `-${formatScore(snap.negativeMarks)}`
                          : '0.00 (Off)'}{' '}
                        / {formatScore(snap.unansweredMarks)}
                      </div>
                    </td>
                    <td className="mono">
                      <span className="text-success" title="Correct">
                        {r.correctAnswers}
                      </span>{' '}
                      /{' '}
                      <span className="text-danger" title="Wrong">
                        {r.wrongAnswers}
                      </span>{' '}
                      / <span title="Unanswered">{r.unansweredQuestions}</span>
                    </td>
                    <td
                      className={`mono ${r.finalScore < 0 ? 'text-danger' : ''}`}
                      style={{ fontWeight: 800 }}
                    >
                      {formatScore(r.finalScore)}
                    </td>
                    <td className="mono">{formatScore(r.maximumPossibleMarks)}</td>
                    <td
                      className={`mono ${r.percentage < 0 ? 'text-danger' : ''}`}
                      style={{ fontWeight: 700 }}
                    >
                      {formatPercentage(r.percentage)}
                    </td>
                    <td>
                      {r.passStatus === 'PASS' && (
                        <span className="pill pill-success">
                          <CheckCircle2 size={13} /> PASS ({r.passMarkPercentage}%)
                        </span>
                      )}
                      {r.passStatus === 'FAIL' && (
                        <span className="pill pill-danger">
                          <XCircle size={13} /> FAIL ({r.passMarkPercentage}%)
                        </span>
                      )}
                      {r.passStatus === null && (
                        <span className="pill">Not Configured</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => onViewResult(r.id)}
                      >
                        <Eye size={14} />
                        Result Page
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
