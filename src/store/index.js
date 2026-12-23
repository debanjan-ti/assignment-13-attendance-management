import { configureStore } from '@reduxjs/toolkit';
import studentsReducer from './slices/studentsSlice';
import subjectsReducer from './slices/subjectsSlice';
import attendanceReducer from './slices/attendanceSlice';
import filtersReducer from './slices/filtersSlice';
import { loggerMiddleware } from './middleware/loggerMiddleware';
import { INITIAL_STUDENTS, INITIAL_SUBJECTS, DEFAULT_MARK_DATE } from '../data/seedData';

const STORAGE_KEY = 'tiu_attendance_rtk_v1';

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadPersistedState() {
  if (!canUseStorage()) return undefined;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return undefined;

    const students = Array.isArray(parsed.students) ? parsed.students : INITIAL_STUDENTS;
    const subjects = Array.isArray(parsed.subjects) && parsed.subjects.length > 0
      ? parsed.subjects
      : INITIAL_SUBJECTS;
    const records = Array.isArray(parsed.attendanceRecords) ? parsed.attendanceRecords : undefined;
    const threshold =
      typeof parsed.lowAttendanceThreshold === 'number' &&
      parsed.lowAttendanceThreshold >= 0 &&
      parsed.lowAttendanceThreshold <= 100
        ? parsed.lowAttendanceThreshold
        : 45;

    if (!records) return undefined;

    return {
      students: { items: students, error: null },
      subjects: { items: subjects },
      attendance: {
        records,
        fetchStatus: 'idle',
        fetchError: null,
        syncStatus: 'idle',
        syncError: null,
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
        duplicateError: null,
        feedbackMessage: null,
      },
      filters: {
        search: '',
        department: 'ALL',
        semester: 'ALL',
        section: 'ALL',
        markDate: DEFAULT_MARK_DATE,
        markSubjectCode: subjects[0]?.code || 'BCA601',
        markSemester: 6,
        markSection: '4C',
        lowAttendanceThreshold: threshold,
        reportMode: 'daily',
        reportStudentId: 'ALL',
        reportSubjectCode: 'ALL',
        reportSemester: 'ALL',
        reportFromDate: '2026-11-23',
        reportToDate: '2026-12-23',
      },
    };
  } catch {
    return undefined;
  }
}

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: {
      students: studentsReducer,
      subjects: subjectsReducer,
      attendance: attendanceReducer,
      filters: filtersReducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(loggerMiddleware),
    preloadedState,
  });
}

export const store = createAppStore(loadPersistedState());

if (canUseStorage()) {
  let saveTimer = null;
  store.subscribe(() => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      try {
        const state = store.getState();
        const payload = {
          students: state.students.items,
          subjects: state.subjects.items,
          attendanceRecords: state.attendance.records,
          lastSyncedAt: state.attendance.lastSyncedAt,
          lowAttendanceThreshold: state.filters.lowAttendanceThreshold,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota or private-mode errors cleanly.
      }
    }, 150);
  });
}

export function resetPersistedAttendanceStorage() {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}
