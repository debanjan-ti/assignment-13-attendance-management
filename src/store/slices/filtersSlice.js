import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_MARK_DATE } from '../../data/seedData';

const initialState = {
  // Student directory filters
  search: '',
  department: 'ALL',
  semester: 'ALL',
  section: 'ALL',

  // Mark attendance class selectors
  markDate: DEFAULT_MARK_DATE,
  markSubjectCode: 'BCA601',
  markSemester: 6,
  markSection: '4C',

  // Configurable alert threshold (percentage)
  lowAttendanceThreshold: 45,

  // Report filters
  reportMode: 'daily', // 'daily' | 'monthly'
  reportStudentId: 'ALL',
  reportSubjectCode: 'ALL',
  reportSemester: 'ALL',
  reportFromDate: '2026-11-23',
  reportToDate: '2026-12-23',
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setStudentSearch(state, action) {
      state.search = action.payload;
    },
    setDepartmentFilter(state, action) {
      state.department = action.payload;
    },
    setSemesterFilter(state, action) {
      state.semester = action.payload;
    },
    setSectionFilter(state, action) {
      state.section = action.payload;
    },
    resetStudentFilters(state) {
      state.search = '';
      state.department = 'ALL';
      state.semester = 'ALL';
      state.section = 'ALL';
    },
    setMarkClassFilter(state, action) {
      const { markDate, markSubjectCode, markSemester, markSection } = action.payload;
      if (markDate !== undefined) state.markDate = markDate;
      if (markSubjectCode !== undefined) state.markSubjectCode = markSubjectCode;
      if (markSemester !== undefined) state.markSemester = Number(markSemester);
      if (markSection !== undefined) state.markSection = markSection;
    },
    setLowAttendanceThreshold(state, action) {
      const next = Number(action.payload);
      if (Number.isFinite(next)) {
        state.lowAttendanceThreshold = Math.min(100, Math.max(0, Math.round(next)));
      }
    },
    setReportFilters(state, action) {
      const {
        reportMode,
        reportStudentId,
        reportSubjectCode,
        reportSemester,
        reportFromDate,
        reportToDate,
      } = action.payload;
      if (reportMode !== undefined) state.reportMode = reportMode;
      if (reportStudentId !== undefined) state.reportStudentId = reportStudentId;
      if (reportSubjectCode !== undefined) state.reportSubjectCode = reportSubjectCode;
      if (reportSemester !== undefined) state.reportSemester = reportSemester;
      if (reportFromDate !== undefined) state.reportFromDate = reportFromDate;
      if (reportToDate !== undefined) state.reportToDate = reportToDate;
    },
    resetReportFilters(state) {
      state.reportMode = 'daily';
      state.reportStudentId = 'ALL';
      state.reportSubjectCode = 'ALL';
      state.reportSemester = 'ALL';
      state.reportFromDate = '2026-11-23';
      state.reportToDate = '2026-12-23';
    },
  },
});

export const {
  setStudentSearch,
  setDepartmentFilter,
  setSemesterFilter,
  setSectionFilter,
  resetStudentFilters,
  setMarkClassFilter,
  setLowAttendanceThreshold,
  setReportFilters,
  resetReportFilters,
} = filtersSlice.actions;

export default filtersSlice.reducer;
