const MAX_ENTRIES = 80;
let entries = [];
const listeners = new Set();

function summarizePayload(payload) {
  if (payload == null) return '';
  if (typeof payload === 'string' || typeof payload === 'number' || typeof payload === 'boolean') {
    return String(payload);
  }
  if (Array.isArray(payload)) {
    return `Array(${payload.length})`;
  }
  if (typeof payload === 'object') {
    const keys = Object.keys(payload);
    if (keys.length === 0) return '{}';
    const preview = keys
      .slice(0, 3)
      .map((k) => {
        const val = payload[k];
        if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
          return `${k}: ${String(val).slice(0, 24)}`;
        }
        return k;
      })
      .join(', ');
    return keys.length > 3 ? `{ ${preview}, … }` : `{ ${preview} }`;
  }
  return '';
}

function notify() {
  for (const listener of listeners) {
    listener(entries);
  }
}

export function getActionLog() {
  return entries;
}

export function clearActionLog() {
  entries = [];
  notify();
}

export function subscribeActionLog(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const loggerMiddleware = () => (next) => (action) => {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const result = next(action);
  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (action && typeof action.type === 'string') {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: action.type,
      payload: summarizePayload(action.payload),
      durationMs: Math.max(0, Number((endedAt - startedAt).toFixed(2))),
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      isError: Boolean(action.error) || action.type.endsWith('/rejected'),
    };
    entries = [entry, ...entries].slice(0, MAX_ENTRIES);
    notify();
  }

  return result;
};
