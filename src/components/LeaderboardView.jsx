import React, { useMemo, useState } from 'react';
import {
  Trophy,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Cloud,
  CloudOff,
  Eye,
  Layers,
  Trash2,
} from 'lucide-react';
import {
  buildCategoryLeaderboard,
  formatCleanTitle,
  formatSetNameOnly,
  getLeaderboardFilterOptions,
} from '../utils/leaderboard';
import { formatPercentage, formatScore } from '../utils/markingEngine';

export default function LeaderboardView({
  results,
  firebaseStatus,
  syncInfo,
  isSyncing,
  onSyncFirebase,
  onViewResult,
  onDeleteResult,
}) {
  const [category, setCategory] = useState('fixed');
  const [subFilter, setSubFilter] = useState('all');

  const filterOptions = useMemo(
    () => getLeaderboardFilterOptions(results, category),
    [results, category]
  );

  const rankedRows = useMemo(
    () =>
      buildCategoryLeaderboard(results, {
        category,
        subFilter,
      }),
    [results, category, subFilter]
  );

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    setSubFilter('all');
  };

  const formatDuration = (sec = 0) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  };

  const getRankBadge = (rank) => {
    if (rank === 1) return '🥇 #1';
    if (rank === 2) return '🥈 #2';
    if (rank === 3) return '🥉 #3';
    return `#${rank}`;
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Exam Leaderboard</h1>
          <p className="page-desc">
            Separate leaderboards for <strong>Fixed Examinations</strong> and{' '}
            <strong>Custom Word Range Examinations</strong>. History is saved with a
            7-day (1-week) lifecycle—expired records are automatically removed and updated
            with new attempts.
          </p>
        </div>

        <div className="row-gap">
          {/* <span className="pill pill-success">
            <span className="live-dot" /> Live Firestore
          </span> */}
          {firebaseStatus.configured && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isSyncing}
              onClick={onSyncFirebase}
            >
              <RefreshCw size={14} />
              {isSyncing ? 'Syncing...' : 'Refresh'}
            </button>
          )}
        </div>
      </div>



      {/* Category Switcher + Sub-filter */}
      <div className="card stack" style={{ gap: 16 }}>
        <div className="row-between">
          <div className="leaderboard-cat-tabs">
            <button
              type="button"
              className={`btn ${category === 'fixed' ? 'btn-primary' : ''}`}
              onClick={() => handleCategoryChange('fixed')}
            >
              <Trophy size={15} />
              Fixed Exam Leaderboard
            </button>
            <button
              type="button"
              className={`btn ${category === 'custom' ? 'btn-primary' : ''}`}
              onClick={() => handleCategoryChange('custom')}
            >
              <Layers size={15} />
              Custom Range Leaderboard
            </button>
          </div>

          <div className="field leaderboard-filter-field">
            <select
              className="select"
              value={subFilter}
              onChange={(e) => setSubFilter(e.target.value)}
            >
              <option value="all">
                {category === 'fixed'
                  ? 'All Fixed Examinations'
                  : 'All Custom Word Ranges'}
              </option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Ranked Leaderboard Table */}
      {rankedRows.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <Trophy size={36} style={{ color: '#94a3b8', marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>
            No {category === 'fixed' ? 'Fixed Exam' : 'Custom Range'} Entries Yet
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: 14 }}>
            Complete a{' '}
            {category === 'fixed'
              ? 'Fixed Examination (using an exam card’s default range)'
              : 'Custom Range Examination'}{' '}
            to appear on this leaderboard. Records stay active for 7 days.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Candidate</th>
                <th>{category === 'fixed' ? 'Fixed Exam' : 'Custom Range'}</th>
                <th>Range</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Time</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Result</th>
              </tr>
            </thead>
            <tbody>
              {rankedRows.map((r) => (
                <tr key={r.id}>
                  <td className="mono" style={{ fontWeight: 800 }}>
                    {getRankBadge(r.rank)}
                  </td>
                  <td>
                    <strong>{r.candidateName || 'Anonymous Candidate'}</strong>
                    <div className="text-muted" style={{ fontSize: 11.5 }}>
                      {new Date(r.submittedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {formatSetNameOnly(
                        category === 'fixed'
                          ? r.baseExamTitle || r.examTitle
                          : r.examTitle
                      )}
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: 13 }}>
                    {formatCleanTitle(r.wordRangeLabel)}
                  </td>
                  <td
                    className={`mono ${r.finalScore < 0 ? 'text-danger' : ''}`}
                    style={{ fontWeight: 700 }}
                  >
                    {formatScore(r.finalScore)} / {formatScore(r.maximumPossibleMarks)}
                  </td>
                  <td
                    className={`mono ${r.percentage < 0 ? 'text-danger' : ''}`}
                    style={{ fontWeight: 800 }}
                  >
                    {formatPercentage(r.percentage)}
                  </td>
                  <td className="mono">{formatDuration(r.timeSpentSeconds)}</td>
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
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div className="row-gap" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onViewResult(r.id)}
                      >
                        <Eye size={14} /> View
                      </button>
                      {onDeleteResult && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          title="Delete this entry"
                          onClick={() => onDeleteResult(r.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
