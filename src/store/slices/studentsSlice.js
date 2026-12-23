import { createSlice } from '@reduxjs/toolkit';
import { INITIAL_STUDENTS } from '../../data/seedData';

const initialState = {
  items: INITIAL_STUDENTS,
  error: null,
};

const studentsSlice = createSlice({
  name: 'students',
  initialState,
  reducers: {
    addStudent(state, action) {
      const student = action.payload;
      const id = String(student.studentId || '').trim();
      if (!id) {
        state.error = 'Student ID is required.';
        return;
      }
      const exists = state.items.some((s) => s.studentId.toLowerCase() === id.toLowerCase());
      if (exists) {
        state.error = `A student with ID "${id}" already exists.`;
        return;
      }
      state.items.push({
        studentId: id,
        name: String(student.name || '').trim(),
        department: String(student.department || '').trim(),
        semester: Number(student.semester),
        section: String(student.section || '').trim().toUpperCase(),
        email: String(student.email || '').trim().toLowerCase(),
      });
      state.error = null;
    },
    updateStudent(state, action) {
      const { originalStudentId, updates } = action.payload;
      const idx = state.items.findIndex((s) => s.studentId === originalStudentId);
      if (idx === -1) {
        state.error = `Student "${originalStudentId}" was not found.`;
        return;
      }
      const nextId = String(updates.studentId ?? originalStudentId).trim();
      if (
        nextId.toLowerCase() !== originalStudentId.toLowerCase() &&
        state.items.some((s) => s.studentId.toLowerCase() === nextId.toLowerCase())
      ) {
        state.error = `Another student already uses ID "${nextId}".`;
        return;
      }
      state.items[idx] = {
        studentId: nextId,
        name: String(updates.name ?? state.items[idx].name).trim(),
        department: String(updates.department ?? state.items[idx].department).trim(),
        semester: Number(updates.semester ?? state.items[idx].semester),
        section: String(updates.section ?? state.items[idx].section).trim().toUpperCase(),
        email: String(updates.email ?? state.items[idx].email).trim().toLowerCase(),
      };
      state.error = null;
    },
    deleteStudent(state, action) {
      const studentId = action.payload;
      state.items = state.items.filter((s) => s.studentId !== studentId);
      state.error = null;
    },
    clearStudentError(state) {
      state.error = null;
    },
    resetStudents(state) {
      state.items = INITIAL_STUDENTS;
      state.error = null;
    },
  },
});

export const {
  addStudent,
  updateStudent,
  deleteStudent,
  clearStudentError,
  resetStudents,
} = studentsSlice.actions;

export default studentsSlice.reducer;
