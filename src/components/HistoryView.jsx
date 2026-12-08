import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';
import {
  formatCleanTitle,
  formatSetNameOnly,
  resolveRecordCategory,
  resolveWordRangeLabel,
} from '../utils/leaderboard';
import { formatPercentage, formatScore } from '../utils/markingEngine';

export default function HistoryView({
  results,
  firebaseStatus,
  isSyncing,
  onSyncFirebase,
  onViewResult,
  onDeleteResult,
  onClearHistory,
}) {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Examination History</h1>
          <p className="page-desc">
            Every submitted attempt stores its score, category (Fixed vs Custom), and
            bilingual review. Records are kept for 7 days and refreshed automatically.
          </p>
        </div>

        <div className="row-gap">
          {/* <span className="pill pill-success">
            <span className="live-dot" /> Live Firestore
          </span> */}
          {firebaseStatus?.configured && (
            <button
              className="btn btn-primary btn-sm"
              disabled={isSyncing}
              onClick={onSyncFirebase}
            >
              <RefreshCw size={14} />
              {isSyncing ? 'Syncing...' : 'Refresh'}
            </button>
          )}
          {results.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={onClearHistory}>
              <Trash2 size={14} />
              Clear History
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <ClipboardList
            size={36}
            style={{ color: '#94a3b8', marginBottom: 10 }}
          />
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>No Active Exam Attempts</h3>
          <p className="text-muted" style={{ margin: 0, fontSize: 14 }}>
            Complete any Fixed or Custom Range examination from the Dashboard to see
            your history and leaderboard ranking.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Examination</th>
                <th>Category</th>
                <th>Range</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Pass / Fail</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const cat = resolveRecordCategory(r);
                const rangeLabel = formatCleanTitle(resolveWordRangeLabel(r));
                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {r.candidateName || 'Anonymous Candidate'}
                      </div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {new Date(r.submittedAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {formatSetNameOnly(r.examTitle)}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`pill ${cat === 'fixed' ? 'pill-success' : 'pill-warning'
                          }`}
                      >
                        {cat === 'fixed' ? 'Fixed Exam' : 'Custom Range'}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: 13 }}>
                      {rangeLabel}
                    </td>
                    <td
                      className={`mono ${r.finalScore < 0 ? 'text-danger' : ''}`}
                      style={{ fontWeight: 800 }}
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
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div className="row-gap" style={{ justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => onViewResult(r.id)}
                        >
                          <Eye size={14} />
                          Result
                        </button>
                        {onDeleteResult && (
                          <button
                            className="btn btn-sm btn-danger"
                            title="Delete this attempt"
                            onClick={() => onDeleteResult(r.id)}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        )}
                      </div>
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
