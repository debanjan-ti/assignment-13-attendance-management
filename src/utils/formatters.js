export const STATUS_META = {
  P: { code: 'P', label: 'Present', shortLabel: 'Present', color: '#15803d', bg: '#ecfdf3', border: '#bbf7d0' },
  A: { code: 'A', label: 'Absent', shortLabel: 'Absent', color: '#b42318', bg: '#fef3f2', border: '#fecdca' },
  PL: { code: 'PL', label: 'Internship Placed', shortLabel: 'Internship (PL)', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  E: { code: 'E', label: 'Official Engagement', shortLabel: 'Engagement (E)', color: '#7e22ce', bg: '#faf5ff', border: '#e9d5ff' },
};

export const ATTENDED_STATUSES = new Set(['P', 'PL', 'E']);

export function isAttendedStatus(status) {
  return ATTENDED_STATUSES.has(status);
}

export function makeAttendanceKey(studentId, subjectCode, date) {
  return `${String(studentId).trim()}::${String(subjectCode).trim().toUpperCase()}::${String(date).trim()}`;
}

export function formatPercent(value) {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(1)}%`;
}

export function formatShortDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d).padStart(2, '0')} ${months[m - 1] || m} ${y}`;
}

export function formatMonthLabel(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth || '—';
  const [y, m] = yearMonth.split('-').map(Number);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[m - 1] || m} ${y}`;
}

/**
 * Escapes CSV cell values and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value) {
  const raw = value == null ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildCsvContent(headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadCsvFile(filename, headers, rows) {
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
