import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectFilteredStudents,
  selectFilters,
  selectStudentAttendanceSummary,
  selectStudents,
  selectThreshold,
  selectUniqueOptions,
} from '../store/selectors';
import {
  resetStudentFilters,
  setDepartmentFilter,
  setSectionFilter,
  setSemesterFilter,
  setStudentSearch,
} from '../store/slices/filtersSlice';
import { addStudent, deleteStudent, updateStudent } from '../store/slices/studentsSlice';
import { formatPercent } from '../utils/formatters';
import StudentModal from './StudentModal';

export default function StudentsTab() {
  const dispatch = useDispatch();
  const allStudents = useSelector(selectStudents);
  const filteredStudents = useSelector(selectFilteredStudents);
  const summaries = useSelector(selectStudentAttendanceSummary);
  const filters = useSelector(selectFilters);
  const options = useSelector(selectUniqueOptions);
  const threshold = useSelector(selectThreshold);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const summaryMap = new Map(summaries.map((s) => [s.studentId, s]));

  const openAddModal = () => {
    setEditingStudent(null);
    setModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setModalOpen(true);
  };

  const handleSave = (payload) => {
    if (editingStudent) {
      dispatch(
        updateStudent({
          originalStudentId: editingStudent.studentId,
          updates: payload,
        }),
      );
    } else {
      dispatch(addStudent(payload));
    }
    setModalOpen(false);
    setEditingStudent(null);
  };

  const handleDeleteConfirmed = () => {
    if (!confirmDelete) return;
    dispatch(deleteStudent(confirmDelete.studentId));
    setConfirmDelete(null);
  };

  return (
    <div className="section-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Student Directory</h2>
            <p className="card-subtitle">
              Add, edit, delete, search, and filter registered Techno India University students
            </p>
          </div>
          <div className="inline-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => dispatch(resetStudentFilters())}>
              Reset Filters
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
              + Add Student
            </button>
          </div>
        </div>

        <div className="controls-grid">
          <div className="field" style={{ gridColumn: 'span 1' }}>
            <label htmlFor="stu-search">Search by ID or Name</label>
            <input
              id="stu-search"
              type="search"
              value={filters.search}
              onChange={(e) => dispatch(setStudentSearch(e.target.value))}
              placeholder="e.g. Debanjan or 231001..."
            />
          </div>

          <div className="field">
            <label htmlFor="filter-dept">Department</label>
            <select
              id="filter-dept"
              value={filters.department}
              onChange={(e) => dispatch(setDepartmentFilter(e.target.value))}
            >
              <option value="ALL">All Departments</option>
              {options.departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-sem">Semester</label>
            <select
              id="filter-sem"
              value={filters.semester}
              onChange={(e) => dispatch(setSemesterFilter(e.target.value))}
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
            <label htmlFor="filter-sec">Section</label>
            <select
              id="filter-sec"
              value={filters.section}
              onChange={(e) => dispatch(setSectionFilter(e.target.value))}
            >
              <option value="ALL">All Sections</option>
              {options.sections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Registered Records</h2>
            <p className="card-subtitle">
              Showing {filteredStudents.length} of {allStudents.length} students
            </p>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="empty-state">
            No students match your current search or filter criteria.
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
                  <th>Email</th>
                  <th>Attendance %</th>
                  <th>Status</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((stu) => {
                  const stats = summaryMap.get(stu.studentId);
                  const pct = stats?.percentage ?? 0;
                  const total = stats?.total ?? 0;
                  const isRisk = total > 0 && pct < threshold;
                  return (
                    <tr key={stu.studentId} className={isRisk ? 'row-alert' : ''}>
                      <td className="mono">{stu.studentId}</td>
                      <td>
                        <strong>{stu.name}</strong>
                      </td>
                      <td>{stu.department}</td>
                      <td>
                        Sem {stu.semester} · {stu.section}
                      </td>
                      <td style={{ color: '#475467', fontSize: '0.82rem' }}>{stu.email}</td>
                      <td>
                        {total === 0 ? (
                          <span style={{ color: '#475467', fontSize: '0.82rem' }}>No records</span>
                        ) : (
                          <div className="pct-bar-wrap">
                            <div className="pct-track">
                              <div
                                className="pct-fill"
                                style={{
                                  width: `${pct}%`,
                                  background: isRisk ? '#b42318' : '#0f2544',
                                }}
                              />
                            </div>
                            <span
                              className="pct-text"
                              style={{ color: isRisk ? '#912018' : '#101828' }}
                            >
                              {formatPercent(pct)}
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        {total === 0 ? (
                          <span className="badge badge-neutral">New</span>
                        ) : isRisk ? (
                          <span className="badge badge-risk">Below {threshold}%</span>
                        ) : (
                          <span className="badge badge-ok">Satisfactory</span>
                        )}
                      </td>
                      <td className="num">
                        <div className="inline-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(stu)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setConfirmDelete(stu)}
                          >
                            Delete
                          </button>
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

      <StudentModal
        isOpen={modalOpen}
        initialStudent={editingStudent}
        existingIds={allStudents.map((s) => s.studentId)}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false);
          setEditingStudent(null);
        }}
      />

      {confirmDelete && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-del-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h3 id="confirm-del-title">Delete Student?</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmDelete(null)}
                aria-label="Cancel delete"
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#344054' }}>
              Remove <strong>{confirmDelete.name}</strong> ({confirmDelete.studentId}) and all
              associated attendance records from the Redux store?
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConfirmed}
              >
                Delete Student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
