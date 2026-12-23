import { createSlice } from '@reduxjs/toolkit';
import { INITIAL_SUBJECTS } from '../../data/seedData';

const initialState = {
  items: INITIAL_SUBJECTS,
};

const subjectsSlice = createSlice({
  name: 'subjects',
  initialState,
  reducers: {
    addSubject(state, action) {
      const code = String(action.payload.code || '').trim().toUpperCase();
      if (!code || state.items.some((s) => s.code === code)) return;
      state.items.push({
        code,
        name: String(action.payload.name || '').trim(),
        department: String(action.payload.department || '').trim(),
        semester: Number(action.payload.semester),
      });
    },
    deleteSubject(state, action) {
      const code = action.payload;
      state.items = state.items.filter((s) => s.code !== code);
    },
  },
});

export const { addSubject, deleteSubject } = subjectsSlice.actions;
export default subjectsSlice.reducer;
