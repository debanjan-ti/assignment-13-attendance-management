import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectClassStudents,
  selectFilters,
  selectSelectedClassAttendanceMap,
  selectSelectedClassKPIs,
  selectStudents,
  selectSubjects,
  selectUniqueOptions,
} from '../store/selectors';
import { setMarkClassFilter } from '../store/slices/filtersSlice';
import {
  addAttendanceRecord,
  bulkMarkClassStatus,
  upsertAttendanceRecord,
} from '../store/slices/attendanceSlice';
import { formatShortDate } from '../utils/formatters';

const STATUS_BUTTONS = [
  { code: 'P', title: 'Present' },
  { code: 'A', title: 'Absent' },
  { code: 'PL', title: 'Internship Placed' },
  { code: 'E', title: 'Official Engagement' },
];

export default function MarkAttendanceTab() {
  const dispatch = useDispatch();
  const filters = useSelector(selectFilters);
  const subjects = useSelector(selectSubjects);
  const allStudents = useSelector(selectStudents);
  const options = useSelector(selectUniqueOptions);
  const classStudents = useSelector(selectClassStudents);
  const attMap = useSelector(selectSelectedClassAttendanceMap);
  const classKpis = useSelector(selectSelectedClassKPIs);

  const [manualStudentId, setManualStudentId] = useState(allStudents[0]?.studentId || '');
  const [manualStatus, setManualStatus] = useState('P');
  const [manualLate, setManualLate] = useState(false);
  const [manualNote, setManualNote] = useState('');

  const selectedSubject = subjects.find((s) => s.code === filters.markSubjectCode);

  const handleStatusChange = (studentId, status) => {
    const existing = attMap[studentId];
    dispatch(
      upsertAttendanceRecord({
        studentId,
        subjectCode: filters.markSubjectCode,
        date: filters.markDate,
        status,
        late: status === 'A' ? false : existing?.late || false,
        note: existing?.note || '',
      }),
    );
  };

  const handleLateToggle = (studentId, checked) => {
    const existing = attMap[studentId];
    const status = existing?.status && existing.status !== 'A' ? existing.status : 'P';
    dispatch(
      upsertAttendanceRecord({
        studentId,
        subjectCode: filters.markSubjectCode,
        date: filters.markDate,
        status,
        late: checked,
        note: existing?.note || '',
      }),
    );
  };

  const handleNoteBlur = (studentId, noteValue) => {
    const existing = attMap[studentId];
    if (!existing || existing.note === noteValue) return;
    dispatch(
      upsertAttendanceRecord({
        studentId,
        subjectCode: filters.markSubjectCode,
        date: filters.markDate,
        status: existing.status,
        late: existing.late,
        note: noteValue,
      }),
    );
  };

  const handleSubjectChange = (nextCode) => {
    const nextSubject = subjects.find((s) => s.code === nextCode);
    const matchingStudent = nextSubject
      ? allStudents.find((s) => s.department === nextSubject.department && s.semester === nextSubject.semester)
      : null;
    dispatch(
      setMarkClassFilter({
        markSubjectCode: nextCode,
        ...(matchingStudent
          ? { markSemester: matchingStudent.semester, markSection: matchingStudent.section }
          : {}),
      }),
    );
  };

  const effectiveManualStudentId = allStudents.some((s) => s.studentId === manualStudentId)
    ? manualStudentId
    : allStudents[0]?.studentId || '';

  const handleManualAdd = (e) => {
    e.preventDefault();
    if (!effectiveManualStudentId) return;
    dispatch(
      addAttendanceRecord({
        studentId: effectiveManualStudentId,
        subjectCode: filters.markSubjectCode,
        date: filters.markDate,
        status: manualStatus,
        late: manualStatus !== 'A' && manualLate,
        note: manualNote,
      }),
    );
  };

  return (
    <div className="section-stack">
      {/* Class Selector */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Select Class Session</h2>
            <p className="card-subtitle">
              Choose date, subject, semester, and section to load registered students
            </p>
          </div>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={classStudents.length === 0}
              onClick={() =>
                dispatch(
                  bulkMarkClassStatus({
                    studentIds: classStudents.map((s) => s.studentId),
                    subjectCode: filters.markSubjectCode,
                    date: filters.markDate,
                    status: 'P',
                  }),
                )
              }
            >
              Mark All Present
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={classStudents.length === 0}
              onClick={() =>
                dispatch(
                  bulkMarkClassStatus({
                    studentIds: classStudents.map((s) => s.studentId),
                    subjectCode: filters.markSubjectCode,
                    date: filters.markDate,
                    status: 'A',
                  }),
                )
              }
            >
              Mark All Absent
            </button>
          </div>
        </div>

        <div className="controls-grid">
          <div className="field">
            <label htmlFor="mark-date">Date</label>
            <input
              id="mark-date"
              type="date"
              value={filters.markDate}
              onChange={(e) => dispatch(setMarkClassFilter({ markDate: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="mark-subject">Subject</label>
            <select
              id="mark-subject"
              value={filters.markSubjectCode}
              onChange={(e) => handleSubjectChange(e.target.value)}
            >
              {subjects.map((sub) => (
                <option key={sub.code} value={sub.code}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="mark-semester">Semester</label>
            <select
              id="mark-semester"
              value={filters.markSemester}
              onChange={(e) => dispatch(setMarkClassFilter({ markSemester: Number(e.target.value) }))}
            >
              {options.semesters.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="mark-section">Section</label>
            <select
              id="mark-section"
              value={filters.markSection}
              onChange={(e) => dispatch(setMarkClassFilter({ markSection: e.target.value }))}
            >
              {options.sections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divider-top legend-row" style={{ justifyContent: 'space-between' }}>
          <div className="legend-row">
            <span className="badge badge-P">P · Present</span>
            <span className="badge badge-A">A · Absent</span>
            <span className="badge badge-PL">PL · Internship Placed</span>
            <span className="badge badge-E">E · Official Engagement</span>
            <span className="badge badge-late">Late Flag</span>
          </div>
          <span className="sync-meta">
            {selectedSubject ? `${selectedSubject.code} (${selectedSubject.department})` : filters.markSubjectCode}{' '}
            · {formatShortDate(filters.markDate)}
          </span>
        </div>
      </div>

      {/* Live Class KPIs */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <div className="kpi-label">Class Strength</div>
          <div className="kpi-value">{classKpis.totalStudents}</div>
          <div className="kpi-note">{classKpis.unmarkedCount} unmarked</div>
        </div>
        <div className="kpi-card present">
          <div className="kpi-label">Present (P)</div>
          <div className="kpi-value">{classKpis.present}</div>
          <div className="kpi-note">Direct attendance</div>
        </div>
        <div className="kpi-card absent">
          <div className="kpi-label">Absent (A)</div>
          <div className="kpi-value">{classKpis.absent}</div>
          <div className="kpi-note">Marked absent</div>
        </div>
        <div className="kpi-card pl">
          <div className="kpi-label">Excused (PL / E)</div>
          <div className="kpi-value">{classKpis.pl + classKpis.engaged}</div>
          <div className="kpi-note">
            {classKpis.pl} PL · {classKpis.engaged} E
          </div>
        </div>
        <div className="kpi-card late">
          <div className="kpi-label">Late</div>
          <div className="kpi-value">{classKpis.late}</div>
          <div className="kpi-note">Flagged late arrival</div>
        </div>
      </div>

      {/* Attendance Roster Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Class Roster</h2>
            <p className="card-subtitle">
              Clicking a status saves immediately to Redux Toolkit and updates any existing entry without duplicating.
            </p>
          </div>
          <span className="badge badge-neutral">
            {classKpis.markedCount} / {classKpis.totalStudents} marked
          </span>
        </div>

        {classStudents.length === 0 ? (
          <div className="empty-state">
            No students match Semester {filters.markSemester}, Section {filters.markSection}.
            Adjust the selectors above or add students in the Student Directory tab.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Dept</th>
                  <th>Current Status</th>
                  <th>Mark Status</th>
                  <th>Late</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map((stu) => {
                  const rec = attMap[stu.studentId];
                  const isAbsent = rec?.status === 'A';
                  return (
                    <tr key={stu.studentId}>
                      <td className="mono">{stu.studentId}</td>
                      <td>
                        <strong>{stu.name}</strong>
                      </td>
                      <td>{stu.department}</td>
                      <td>
                        {rec ? (
                          <div className="inline-actions">
                            <span className={`badge badge-${rec.status}`}>{rec.status}</span>
                            {rec.late && <span className="badge badge-late">Late</span>}
                          </div>
                        ) : (
                          <span className="badge badge-neutral">Unmarked</span>
                        )}
                      </td>
                      <td>
                        <div className="status-toggle-group" role="group" aria-label={`Status for ${stu.name}`}>
                          {STATUS_BUTTONS.map((btn) => (
                            <button
                              key={btn.code}
                              type="button"
                              title={btn.title}
                              className={`status-btn ${rec?.status === btn.code ? `active-${btn.code}` : ''}`}
                              onClick={() => handleStatusChange(stu.studentId, btn.code)}
                            >
                              {btn.code}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        <label className={`late-label ${isAbsent ? 'disabled' : ''}`}>
                          <input
                            type="checkbox"
                            disabled={isAbsent}
                            checked={Boolean(rec?.late)}
                            onChange={(e) => handleLateToggle(stu.studentId, e.target.checked)}
                          />
                          Late
                        </label>
                      </td>
                      <td>
                        <input
                          key={`${stu.studentId}-${filters.markSubjectCode}-${filters.markDate}-${rec?.note || ''}`}
                          type="text"
                          defaultValue={rec?.note || ''}
                          placeholder="Optional note"
                          aria-label={`Remark for ${stu.name}`}
                          onBlur={(e) => handleNoteBlur(stu.studentId, e.target.value)}
                          style={{
                            padding: '0.32rem 0.5rem',
                            border: '1px solid #d8e0ea',
                            borderRadius: '6px',
                            fontSize: '0.82rem',
                            width: '100%',
                            minWidth: '140px',
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Strict Duplicate-Prevention Manual Add */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Add Single Entry (Duplicate-Prevention Check)</h2>
            <p className="card-subtitle">
              Attempts to insert a brand-new record for {filters.markSubjectCode} on {filters.markDate}.
              Duplicates for the same student, subject, and date are strictly blocked.
            </p>
          </div>
        </div>
        <form onSubmit={handleManualAdd} className="controls-grid">
          <div className="field">
            <label htmlFor="manual-stu">Student</label>
            <select
              id="manual-stu"
              value={effectiveManualStudentId}
              onChange={(e) => setManualStudentId(e.target.value)}
            >
              {allStudents.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.name} ({s.studentId})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="manual-status">Status</label>
            <select
              id="manual-status"
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value)}
            >
              <option value="P">Present (P)</option>
              <option value="A">Absent (A)</option>
              <option value="PL">Internship Placed (PL)</option>
              <option value="E">Official Engagement (E)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="manual-note">Note</label>
            <input
              id="manual-note"
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Optional remark"
            />
          </div>
          <div className="field">
            <label className="late-label" style={{ paddingBottom: '0.55rem' }}>
              <input
                type="checkbox"
                disabled={manualStatus === 'A'}
                checked={manualStatus !== 'A' && manualLate}
                onChange={(e) => setManualLate(e.target.checked)}
              />
              Mark Late Arrival
            </label>
          </div>
          <div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Add Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
