import { useEffect, useState } from 'react';
import {
  clearActionLog,
  getActionLog,
  subscribeActionLog,
} from '../store/middleware/loggerMiddleware';

export default function ActionLogDrawer({ isOpen, onClose }) {
  const [entries, setEntries] = useState(() => getActionLog());

  useEffect(() => subscribeActionLog(setEntries), []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="overlay drawer-mode"
      role="dialog"
      aria-modal="true"
      aria-label="Redux Action Monitor"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <strong style={{ fontSize: '0.96rem' }}>Redux Action Monitor</strong>
            <div style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>
              Custom middleware log ({entries.length} recent actions)
            </div>
          </div>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => clearActionLog()}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={onClose}
              aria-label="Close action monitor"
            >
              Close
            </button>
          </div>
        </div>
        <div className="drawer-body">
          {entries.length === 0 ? (
            <div className="empty-state">
              No actions captured yet. Interact with the app to inspect dispatched Redux actions.
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className={`log-item ${entry.isError ? 'error' : ''}`}>
                <div className="log-top">
                  <span>{entry.type}</span>
                  <span style={{ color: '#475467', fontWeight: 500, fontSize: '0.72rem' }}>
                    {entry.timestamp} · {entry.durationMs}ms
                  </span>
                </div>
                {entry.payload && <div className="log-payload">{entry.payload}</div>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
