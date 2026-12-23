import { useDispatch, useSelector } from 'react-redux';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  selectAttendanceState,
  selectBelowThresholdStudents,
  selectOverallAttendanceKPIs,
  selectStudentAttendanceSummary,
  selectSubjectAttendanceSummary,
  selectThreshold,
} from '../store/selectors';
import { setLowAttendanceThreshold } from '../store/slices/filtersSlice';
import { fetchAttendanceRecordsAsync, syncAttendanceAsync } from '../store/slices/attendanceSlice';
import { formatPercent } from '../utils/formatters';

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  color: '#101828',
  fontSize: '0.82rem',
};

export default function OverviewTab({ onJumpToMark }) {
  const dispatch = useDispatch();
  const kpis = useSelector(selectOverallAttendanceKPIs);
  const threshold = useSelector(selectThreshold);
  const studentSummaries = useSelector(selectStudentAttendanceSummary);
  const belowThreshold = useSelector(selectBelowThresholdStudents);
  const subjectSummaries = useSelector(selectSubjectAttendanceSummary);
  const attendanceState = useSelector(selectAttendanceState);

  const studentChartData = studentSummaries.map((s) => ({
    name: s.name.split(' ')[0],
    fullName: s.name,
    studentId: s.studentId,
    percentage: s.percentage,
    below: s.belowThreshold,
  }));

  const statusPieData = [
    { name: 'Present (P)', value: kpis.present, fill: '#15803d' },
    { name: 'Absent (A)', value: kpis.absent, fill: '#b42318' },
    { name: 'Internship (PL)', value: kpis.pl, fill: '#1d4ed8' },
    { name: 'Engagement (E)', value: kpis.engaged, fill: '#7e22ce' },
  ].filter((d) => d.value > 0);

  return (
    <div className="section-stack">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Students</div>
          <div className="kpi-value">{kpis.totalStudents}</div>
          <div className="kpi-note">{kpis.totalSessions} recorded class sessions</div>
        </div>
        <div className="kpi-card present">
          <div className="kpi-label">Present Records (P)</div>
          <div className="kpi-value">{kpis.present}</div>
          <div className="kpi-note">
            +{kpis.pl} PL &amp; {kpis.engaged} E (excused)
          </div>
        </div>
        <div className="kpi-card absent">
          <div className="kpi-label">Absent Records (A)</div>
          <div className="kpi-value">{kpis.absent}</div>
          <div className="kpi-note">Excluded from attendance %</div>
        </div>
        <div className="kpi-card late">
          <div className="kpi-label">Late Arrivals</div>
          <div className="kpi-value">{kpis.late}</div>
          <div className="kpi-note">Tracked across attended entries</div>
        </div>
        <div className="kpi-card pl">
          <div className="kpi-label">Overall Attendance</div>
          <div className="kpi-value">{formatPercent(kpis.percentage)}</div>
          <div className="kpi-note">
            {kpis.attended} / {kpis.total} total entries
          </div>
        </div>
        <div className="kpi-card alert">
          <div className="kpi-label">Below {threshold}% Alert</div>
          <div className="kpi-value">{belowThreshold.length}</div>
          <div className="kpi-note">
            {belowThreshold.length === 0 ? 'All students above threshold' : 'Needs faculty review'}
          </div>
        </div>
      </div>

      {/* Configurable Threshold & Async API Controls */}
      <div className="chart-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header" style={{ marginBottom: '0.6rem' }}>
            <div>
              <h2 className="card-title">Low-Attendance Alert Threshold</h2>
              <p className="card-subtitle">
                P, PL (Internship Placed), and E (Official Engagement) count as attended.
              </p>
            </div>
            <span className="threshold-pill">{threshold}%</span>
          </div>
          <div className="threshold-row">
            <label htmlFor="threshold-range" className="sr-only">
              Low attendance threshold percentage
            </label>
            <input
              id="threshold-range"
              type="range"
              min="20"
              max="90"
              step="5"
              value={threshold}
              onChange={(e) => dispatch(setLowAttendanceThreshold(e.target.value))}
            />
            <input
              type="number"
              min="0"
              max="100"
              value={threshold}
              onChange={(e) => dispatch(setLowAttendanceThreshold(e.target.value))}
              aria-label="Threshold percentage input"
              style={{ width: '74px', padding: '0.36rem 0.5rem', borderRadius: '6px', border: '1px solid #b8c5d6' }}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ marginBottom: '0.6rem' }}>
            <div>
              <h2 className="card-title">Async API Sync (<code>createAsyncThunk</code>)</h2>
              <p className="card-subtitle">
                Last synced:{' '}
                {attendanceState.lastSyncedAt
                  ? new Date(attendanceState.lastSyncedAt).toLocaleString('en-IN')
                  : 'Not synced yet'}
              </p>
            </div>
            <span
              className={`badge ${
                attendanceState.syncStatus === 'failed' || attendanceState.fetchStatus === 'failed'
                  ? 'badge-risk'
                  : attendanceState.syncStatus === 'loading' || attendanceState.fetchStatus === 'loading'
                    ? 'badge-late'
                    : 'badge-ok'
              }`}
            >
              {attendanceState.syncStatus === 'loading' || attendanceState.fetchStatus === 'loading'
                ? 'Loading…'
                : attendanceState.syncStatus === 'failed' || attendanceState.fetchStatus === 'failed'
                  ? 'Error'
                  : 'Ready'}
            </span>
          </div>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={attendanceState.syncStatus === 'loading'}
              onClick={() => dispatch(syncAttendanceAsync())}
            >
              Sync Ledger
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={attendanceState.fetchStatus === 'loading'}
              onClick={() => dispatch(fetchAttendanceRecordsAsync())}
            >
              Refresh Snapshot
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={attendanceState.syncStatus === 'loading'}
              onClick={() => dispatch(syncAttendanceAsync({ simulateError: true }))}
              title="Demonstrate rejected thunk and retry UI"
            >
              Simulate Error
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onJumpToMark}
            >
              Mark Today →
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="chart-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Student Attendance Percentages</h2>
              <p className="card-subtitle">
                Red bars highlight students below the {threshold}% threshold
              </p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentChartData} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#334155' }}
                  angle={-25}
                  textAnchor="end"
                  height={48}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#334155' }} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Attendance']}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload;
                    return row ? `${row.fullName} (${row.studentId})` : '';
                  }}
                />
                <ReferenceLine
                  y={threshold}
                  stroke="#8c1d30"
                  strokeDasharray="4 4"
                  label={{ value: `${threshold}%`, position: 'right', fill: '#8c1d30', fontSize: 11 }}
                />
                <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                  {studentChartData.map((entry) => (
                    <Cell
                      key={entry.studentId}
                      fill={entry.below ? '#b42318' : '#0f2544'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Attendance Status Distribution</h2>
              <p className="card-subtitle">Breakdown across all recorded entries</p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={56}
                  outerRadius={92}
                  paddingAngle={statusPieData.length > 1 ? 2 : 0}
                >
                  {statusPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '0.8rem', color: '#334155' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Below-Threshold Alert Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Students Below {threshold}% Threshold</h2>
            <p className="card-subtitle">
              Automatic risk detection powered by memoized Redux selectors
            </p>
          </div>
          <span className={`badge ${belowThreshold.length > 0 ? 'badge-risk' : 'badge-ok'}`}>
            {belowThreshold.length} flagged
          </span>
        </div>
        {belowThreshold.length === 0 ? (
          <div className="empty-state">
            Every student currently meets or exceeds the {threshold}% attendance threshold.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Sem / Sec</th>
                  <th className="num">P / PL / E</th>
                  <th className="num">Absent</th>
                  <th className="num">Late</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {belowThreshold.map((stu) => (
                  <tr key={stu.studentId} className="row-alert">
                    <td className="mono">{stu.studentId}</td>
                    <td><strong>{stu.name}</strong></td>
                    <td>{stu.department}</td>
                    <td>Sem {stu.semester} · {stu.section}</td>
                    <td className="num">{stu.present} / {stu.pl} / {stu.engaged}</td>
                    <td className="num">{stu.absent}</td>
                    <td className="num">{stu.late}</td>
                    <td>
                      <div className="pct-bar-wrap">
                        <div className="pct-track">
                          <div
                            className="pct-fill"
                            style={{ width: `${stu.percentage}%`, background: '#b42318' }}
                          />
                        </div>
                        <span className="pct-text" style={{ color: '#912018' }}>
                          {formatPercent(stu.percentage)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subject Summary Snapshot */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Subject-wise Attendance Summary</h2>
            <p className="card-subtitle">Aggregated across all recorded dates</p>
          </div>
        </div>
        <div className="chart-container" style={{ height: '250px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjectSummaries} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#334155' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#334155' }} unit="%" />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Attendance']}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload;
                  return row ? `${row.code} — ${row.name}` : '';
                }}
              />
              <Bar dataKey="percentage" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
