import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  selectFilteredReportRecords,
  selectFilters,
  selectReportBundle,
  selectStudentMap,
  selectStudents,
  selectSubjectMap,
  selectSubjects,
  selectThreshold,
  selectUniqueOptions,
} from '../store/selectors';
import { resetReportFilters, setReportFilters } from '../store/slices/filtersSlice';
import { deleteAttendanceRecord } from '../store/slices/attendanceSlice';
import {
  downloadCsvFile,
  formatMonthLabel,
  formatPercent,
  formatShortDate,
} from '../utils/formatters';

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  color: '#101828',
  fontSize: '0.82rem',
};

export default function ReportsTab() {
  const dispatch = useDispatch();
  const filters = useSelector(selectFilters);
  const students = useSelector(selectStudents);
  const subjects = useSelector(selectSubjects);
  const studentMap = useSelector(selectStudentMap);
  const subjectMap = useSelector(selectSubjectMap);
  const options = useSelector(selectUniqueOptions);
  const threshold = useSelector(selectThreshold);
  const filteredRecords = useSelector(selectFilteredReportRecords);
  const report = useSelector(selectReportBundle);

  const [summaryView, setSummaryView] = useState('student'); // 'student' | 'subject' | 'date' | 'ledger'

  const periodChartData = report.periodRows.map((row) => ({
    label: filters.reportMode === 'monthly' ? formatMonthLabel(row.period) : row.period.slice(5),
    period: row.period,
    percentage: row.percentage,
    present: row.present,
    absent: row.absent,
    excused: row.pl + row.engaged,
    late: row.late,
  }));

  const handleExportSummaryCsv = () => {
    const modeLabel = filters.reportMode;
    const filename = `tiu-attendance-${modeLabel}-summary-${filters.reportFromDate || 'all'}-to-${filters.reportToDate || 'all'}.csv`;
    const headers = ['Period', 'Total', 'Present (P)', 'Absent (A)', 'Internship (PL)', 'Engagement (E)', 'Late', 'Attendance %'];
    const rows = report.periodRows.map((r) => [
      filters.reportMode === 'monthly' ? formatMonthLabel(r.period) : r.period,
      r.total,
      r.present,
      r.absent,
      r.pl,
      r.engaged,
      r.late,
      r.percentage.toFixed(1),
    ]);
    downloadCsvFile(filename, headers, rows);
  };

  const handleExportRecordsCsv = () => {
    const filename = `tiu-attendance-detailed-${filters.reportFromDate || 'all'}-to-${filters.reportToDate || 'all'}.csv`;
    const headers = ['Date', 'Student ID', 'Student Name', 'Department', 'Semester', 'Section', 'Subject Code', 'Subject Name', 'Status', 'Late', 'Note'];
    const rows = filteredRecords.map((rec) => {
      const stu = studentMap[rec.studentId];
      const sub = subjectMap[rec.subjectCode];
      return [
        rec.date,
        rec.studentId,
        stu?.name || rec.studentId,
        stu?.department || '',
        stu?.semester ?? '',
        stu?.section || '',
        rec.subjectCode,
        sub?.name || '',
        rec.status,
        rec.late ? 'Yes' : 'No',
        rec.note || '',
      ];
    });
    downloadCsvFile(filename, headers, rows);
  };

  return (
    <div className="section-stack">
      {/* Report Filters */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Daily &amp; Monthly Attendance Reports</h2>
            <p className="card-subtitle">
              Filter by student, subject, semester, and date range — powered by memoized selectors
            </p>
          </div>
          <div className="inline-actions">
            <div className="segmented" role="group" aria-label="Report period granularity">
              <button
                type="button"
                className={filters.reportMode === 'daily' ? 'active' : ''}
                onClick={() => dispatch(setReportFilters({ reportMode: 'daily' }))}
              >
                Daily
              </button>
              <button
                type="button"
                className={filters.reportMode === 'monthly' ? 'active' : ''}
                onClick={() => dispatch(setReportFilters({ reportMode: 'monthly' }))}
              >
                Monthly
              </button>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => dispatch(resetReportFilters())}>
              Reset
            </button>
          </div>
        </div>

        <div className="controls-grid">
          <div className="field">
            <label htmlFor="rep-student">Student</label>
            <select
              id="rep-student"
              value={filters.reportStudentId}
              onChange={(e) => dispatch(setReportFilters({ reportStudentId: e.target.value }))}
            >
              <option value="ALL">All Students</option>
              {students.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.name} ({s.studentId})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="rep-subject">Subject</label>
            <select
              id="rep-subject"
              value={filters.reportSubjectCode}
              onChange={(e) => dispatch(setReportFilters({ reportSubjectCode: e.target.value }))}
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="rep-sem">Semester</label>
            <select
              id="rep-sem"
              value={filters.reportSemester}
              onChange={(e) => dispatch(setReportFilters({ reportSemester: e.target.value }))}
            >
              <option value="ALL">All Semesters</option>
              {options.semesters.map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="rep-from">From Date</label>
            <input
              id="rep-from"
              type="date"
              value={filters.reportFromDate}
              onChange={(e) => dispatch(setReportFilters({ reportFromDate: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="rep-to">To Date</label>
            <input
              id="rep-to"
              type="date"
              value={filters.reportToDate}
              onChange={(e) => dispatch(setReportFilters({ reportToDate: e.target.value }))}
            />
          </div>
        </div>

        <div className="divider-top inline-actions" style={{ justifyContent: 'space-between' }}>
          <span className="sync-meta">
            Matched <strong>{report.recordCount}</strong> records · Overall:{' '}
            <strong>{formatPercent(report.overall.percentage)}</strong> (P: {report.overall.present}, PL:{' '}
            {report.overall.pl}, E: {report.overall.engaged}, A: {report.overall.absent}, Late:{' '}
            {report.overall.late})
          </span>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={report.periodRows.length === 0}
              onClick={handleExportSummaryCsv}
            >
              Export Summary CSV
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={filteredRecords.length === 0}
              onClick={handleExportRecordsCsv}
            >
              Export Detailed CSV
            </button>
          </div>
        </div>
      </div>

      {/* Period Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {filters.reportMode === 'monthly' ? 'Monthly' : 'Daily'} Attendance Trend
            </h2>
            <p className="card-subtitle">Attendance percentage across the selected date window</p>
          </div>
        </div>
        {periodChartData.length === 0 ? (
          <div className="empty-state">No records match the selected filters.</div>
        ) : (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={periodChartData} margin={{ top: 8, right: 12, left: -12, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#334155' }} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) =>
                    name === 'percentage' ? [`${Number(value).toFixed(1)}%`, 'Attendance %'] : [value, name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                <Bar dataKey="percentage" name="Attendance %" radius={[4, 4, 0, 0]}>
                  {periodChartData.map((entry) => (
                    <Cell
                      key={entry.period}
                      fill={entry.percentage < threshold ? '#b42318' : '#0f2544'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Summaries by Student, Subject, Date, or Raw Ledger */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Summary Breakdown</h2>
            <p className="card-subtitle">Switch between student, subject, date, and detailed records</p>
          </div>
          <div className="segmented" role="group" aria-label="Summary view">
            <button
              type="button"
              className={summaryView === 'student' ? 'active' : ''}
              onClick={() => setSummaryView('student')}
            >
              By Student
            </button>
            <button
              type="button"
              className={summaryView === 'subject' ? 'active' : ''}
              onClick={() => setSummaryView('subject')}
            >
              By Subject
            </button>
            <button
              type="button"
              className={summaryView === 'date' ? 'active' : ''}
              onClick={() => setSummaryView('date')}
            >
              By Date
            </button>
            <button
              type="button"
              className={summaryView === 'ledger' ? 'active' : ''}
              onClick={() => setSummaryView('ledger')}
            >
              Records ({filteredRecords.length})
            </button>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="empty-state">No attendance records match the current report filters.</div>
        ) : summaryView === 'student' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Sem / Sec</th>
                  <th className="num">P</th>
                  <th className="num">PL</th>
                  <th className="num">E</th>
                  <th className="num">A</th>
                  <th className="num">Late</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {report.studentRows.map((row) => (
                  <tr key={row.studentId} className={row.belowThreshold ? 'row-alert' : ''}>
                    <td className="mono">{row.studentId}</td>
                    <td><strong>{row.name}</strong></td>
                    <td>{row.department}</td>
                    <td>Sem {row.semester} · {row.section}</td>
                    <td className="num">{row.present}</td>
                    <td className="num">{row.pl}</td>
                    <td className="num">{row.engaged}</td>
                    <td className="num">{row.absent}</td>
                    <td className="num">{row.late}</td>
                    <td>
                      <strong style={{ color: row.belowThreshold ? '#912018' : '#065f46' }}>
                        {formatPercent(row.percentage)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : summaryView === 'subject' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject</th>
                  <th>Department</th>
                  <th className="num">P</th>
                  <th className="num">PL</th>
                  <th className="num">E</th>
                  <th className="num">A</th>
                  <th className="num">Late</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {report.subjectRows.map((row) => (
                  <tr key={row.code}>
                    <td className="mono"><strong>{row.code}</strong></td>
                    <td>{row.name}</td>
                    <td>{row.department}</td>
                    <td className="num">{row.present}</td>
                    <td className="num">{row.pl}</td>
                    <td className="num">{row.engaged}</td>
                    <td className="num">{row.absent}</td>
                    <td className="num">{row.late}</td>
                    <td><strong>{formatPercent(row.percentage)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : summaryView === 'date' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Total</th>
                  <th className="num">P</th>
                  <th className="num">PL</th>
                  <th className="num">E</th>
                  <th className="num">A</th>
                  <th className="num">Late</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {report.dateRows.map((row) => (
                  <tr key={row.date}>
                    <td><strong>{formatShortDate(row.date)}</strong></td>
                    <td className="num">{row.total}</td>
                    <td className="num">{row.present}</td>
                    <td className="num">{row.pl}</td>
                    <td className="num">{row.engaged}</td>
                    <td className="num">{row.absent}</td>
                    <td className="num">{row.late}</td>
                    <td><strong>{formatPercent(row.percentage)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th className="num">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.slice(0, 120).map((rec) => {
                  const stu = studentMap[rec.studentId];
                  return (
                    <tr key={rec.id}>
                      <td className="mono">{rec.date}</td>
                      <td>
                        <strong>{stu?.name || rec.studentId}</strong>
                        <div className="sync-meta mono">{rec.studentId}</div>
                      </td>
                      <td className="mono">{rec.subjectCode}</td>
                      <td>
                        <div className="inline-actions">
                          <span className={`badge badge-${rec.status}`}>{rec.status}</span>
                          {rec.late && <span className="badge badge-late">Late</span>}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#475467' }}>{rec.note || '—'}</td>
                      <td className="num">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: '#912018' }}
                          onClick={() => dispatch(deleteAttendanceRecord(rec.id))}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredRecords.length > 120 && (
              <div style={{ padding: '0.65rem 0.9rem', fontSize: '0.8rem', color: '#475467', background: '#f8fafc' }}>
                Showing first 120 of {filteredRecords.length} records. Export Detailed CSV for the full set.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
