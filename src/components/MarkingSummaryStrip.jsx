import React from 'react';
import { formatScore } from '../utils/markingEngine';

export default function MarkingSummaryStrip({ config, questionCount = 0 }) {
  const effectiveMax =
    config.maximumMarks > 0
      ? config.maximumMarks
      : questionCount * Number(config.correctMarks || 0);

  return (
    <div className="marking-strip">
      <div className="marking-strip-item">
        <span className="marking-strip-label">Correct</span>
        <span className="marking-strip-val mono text-success">
          +{formatScore(config.correctMarks)}
        </span>
      </div>

      <div className="marking-strip-item">
        <span className="marking-strip-label">Wrong</span>
        {config.enableNegativeMarking ? (
          <span className="marking-strip-val mono text-danger">
            -{formatScore(config.negativeMarks)}
          </span>
        ) : (
          <span className="marking-strip-val mono text-muted">0.00 (Off)</span>
        )}
      </div>

      <div className="marking-strip-item">
        <span className="marking-strip-label">Unanswered</span>
        <span className="marking-strip-val mono">
          {Number(config.unansweredMarks) > 0
            ? `+${formatScore(config.unansweredMarks)}`
            : formatScore(config.unansweredMarks)}
        </span>
      </div>

      <div className="marking-strip-item" style={{ gridColumn: '1 / -1', borderTop: '1px solid #e2e8f0', paddingTop: 8, marginTop: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="marking-strip-label">
          Max Marks: <strong className="mono" style={{ color: '#0f172a' }}>{formatScore(effectiveMax)}</strong>
        </span>
        <span className="marking-strip-label">
          Pass:{' '}
          <strong className="mono" style={{ color: '#0f172a' }}>
            {config.passMarkPercentage !== null && config.passMarkPercentage !== undefined && config.passMarkPercentage !== ''
              ? `${Number(config.passMarkPercentage).toFixed(0)}%`
              : 'Not Set'}
          </strong>
        </span>
      </div>
    </div>
  );
}
