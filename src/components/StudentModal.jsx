import { useEffect, useRef, useState } from 'react';

const EMPTY_FORM = {
  studentId: '',
  name: '',
  department: 'BCA (H)',
  semester: 6,
  section: '4C',
  email: '',
};

const DEPARTMENTS = ['BCA (H)', 'B.Tech CSE', 'B.Sc Data Science', 'MCA', 'BBA'];

export default function StudentModal({ isOpen, initialStudent, existingIds, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [validationError, setValidationError] = useState('');
  const firstInputRef = useRef(null);
  const openerRef = useRef(null);

  const isEditing = Boolean(initialStudent);

  useEffect(() => {
    if (!isOpen) return undefined;
    openerRef.current = document.activeElement;
    setForm(
      initialStudent
        ? {
            studentId: initialStudent.studentId,
            name: initialStudent.name,
            department: initialStudent.department,
            semester: initialStudent.semester,
            section: initialStudent.section,
            email: initialStudent.email,
          }
        : EMPTY_FORM,
    );
    setValidationError('');

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      firstInputRef.current?.focus();
    }, 0);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus();
      }
    };
  }, [isOpen, initialStudent, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = form.studentId.trim();
    const name = form.name.trim();
    const section = form.section.trim().toUpperCase();
    const email = form.email.trim().toLowerCase();

    if (!id) {
      setValidationError('Student ID is required.');
      return;
    }
    if (!name) {
      setValidationError('Student name is required.');
      return;
    }
    if (!section) {
      setValidationError('Section is required (e.g. 4C).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setValidationError('Please enter a valid email address.');
      return;
    }

    const originalId = initialStudent?.studentId?.toLowerCase();
    const duplicate = existingIds.some(
      (existing) => existing.toLowerCase() === id.toLowerCase() && existing.toLowerCase() !== originalId,
    );
    if (duplicate) {
      setValidationError(`Student ID "${id}" is already registered.`);
      return;
    }

    onSave({
      studentId: id,
      name,
      department: form.department.trim() || 'BCA (H)',
      semester: Number(form.semester),
      section,
      email,
    });
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h3 id="student-modal-title">{isEditing ? 'Edit Student Record' : 'Add New Student'}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        {validationError && (
          <div className="alert-banner error" role="alert">
            <span>{validationError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="section-stack" style={{ gap: '0.85rem' }}>
          <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))' }}>
            <div className="field">
              <label htmlFor="stu-id">Student ID</label>
              <input
                ref={firstInputRef}
                id="stu-id"
                type="text"
                value={form.studentId}
                onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
                placeholder="e.g. 231001102450"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="stu-name">Full Name</label>
              <input
                id="stu-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Sayan Banerjee"
                required
              />
            </div>
          </div>

          <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(130px, 100%), 1fr))' }}>
            <div className="field">
              <label htmlFor="stu-dept">Department</label>
              <select
                id="stu-dept"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="stu-sem">Semester</label>
              <select
                id="stu-sem"
                value={form.semester}
                onChange={(e) => setForm((f) => ({ ...f, semester: Number(e.target.value) }))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="stu-sec">Section</label>
              <input
                id="stu-sec"
                type="text"
                value={form.section}
                onChange={(e) => setForm((f) => ({ ...f, section: e.target.value.toUpperCase() }))}
                placeholder="e.g. 4C"
                maxLength={6}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="stu-email">University Email</label>
            <input
              id="stu-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="name@tiu.edu.in"
              required
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {isEditing ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
