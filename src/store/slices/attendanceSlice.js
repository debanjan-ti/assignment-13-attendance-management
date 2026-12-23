import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { buildSeedAttendanceRecords } from '../../data/seedData';
import { makeAttendanceKey } from '../../utils/formatters';
import { deleteStudent, updateStudent } from './studentsSlice';

const VALID_STATUSES = new Set(['P', 'A', 'PL', 'E']);

function normalizeStatus(status) {
  return VALID_STATUSES.has(status) ? status : 'P';
}

function generateRecordId() {
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Simulated async fetch from an attendance REST API.
 */
export const fetchAttendanceRecordsAsync = createAsyncThunk(
  'attendance/fetchRecords',
  async ({ simulateError = false, delayMs = 380 } = {}, { getState, rejectWithValue }) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (simulateError) {
      return rejectWithValue('Unable to reach the TIU Attendance Server (HTTP 503). Showing cached Redux data.');
    }
    const { attendance } = getState();
    return {
      records: attendance.records.length > 0 ? attendance.records : buildSeedAttendanceRecords(),
      syncedAt: new Date().toISOString(),
    };
  },
);

/**
 * Simulated async save/sync of the attendance ledger to an API.
 */
export const syncAttendanceAsync = createAsyncThunk(
  'attendance/syncRecords',
  async ({ simulateError = false, delayMs = 420 } = {}, { getState, rejectWithValue }) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (simulateError) {
      return rejectWithValue('Sync failed — network timeout while committing attendance batch. Retry to save.');
    }
    const count = getState().attendance.records.length;
    return {
      savedCount: count,
      syncedAt: new Date().toISOString(),
    };
  },
);

const initialState = {
  records: buildSeedAttendanceRecords(),
  fetchStatus: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  fetchError: null,
  syncStatus: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  syncError: null,
  lastSyncedAt: '2026-12-22T10:30:00.000Z',
  duplicateError: null,
  feedbackMessage: null,
};

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    /**
     * Strictly adds a new attendance entry. Rejects duplicates for the same
     * studentId + subjectCode + date combination.
     */
    addAttendanceRecord(state, action) {
      const { studentId, subjectCode, date, status = 'P', late = false, note = '' } = action.payload;
      const key = makeAttendanceKey(studentId, subjectCode, date);
      const duplicate = state.records.some(
        (r) => makeAttendanceKey(r.studentId, r.subjectCode, r.date) === key,
      );
      if (duplicate) {
        state.duplicateError = `Duplicate blocked: Attendance for ${studentId} in ${subjectCode.toUpperCase()} on ${date} already exists. Use Update instead.`;
        state.feedbackMessage = null;
        return;
      }
      const normalizedStatus = normalizeStatus(status);
      state.records.push({
        id: generateRecordId(),
        studentId: String(studentId).trim(),
        subjectCode: String(subjectCode).trim().toUpperCase(),
        date: String(date).trim(),
        status: normalizedStatus,
        late: normalizedStatus !== 'A' && Boolean(late),
        note: String(note || '').trim(),
        markedAt: new Date().toISOString(),
      });
      state.duplicateError = null;
      state.feedbackMessage = `Recorded ${normalizedStatus} for ${studentId} (${subjectCode.toUpperCase()}, ${date}).`;
    },

    /**
     * Marks attendance for the roster grid: updates the existing entry if one
     * already exists for studentId + subjectCode + date, otherwise creates it.
     * Guarantees zero duplicates.
     */
    upsertAttendanceRecord(state, action) {
      const { studentId, subjectCode, date, status, late, note } = action.payload;
      const normCode = String(subjectCode).trim().toUpperCase();
      const normId = String(studentId).trim();
      const normDate = String(date).trim();
      const key = makeAttendanceKey(normId, normCode, normDate);

      const existing = state.records.find(
        (r) => makeAttendanceKey(r.studentId, r.subjectCode, r.date) === key,
      );

      if (existing) {
        if (status !== undefined) existing.status = normalizeStatus(status);
        if (late !== undefined) {
          existing.late = existing.status !== 'A' && Boolean(late);
        } else if (existing.status === 'A') {
          existing.late = false;
        }
        if (note !== undefined) existing.note = String(note).trim();
        existing.markedAt = new Date().toISOString();
      } else {
        const normalizedStatus = normalizeStatus(status);
        state.records.push({
          id: generateRecordId(),
          studentId: normId,
          subjectCode: normCode,
          date: normDate,
          status: normalizedStatus,
          late: normalizedStatus !== 'A' && Boolean(late),
          note: String(note || '').trim(),
          markedAt: new Date().toISOString(),
        });
      }
      state.duplicateError = null;
      state.syncStatus = 'idle';
    },

    /**
     * Updates an existing record by ID while preventing collisions with another
     * record's studentId + subjectCode + date.
     */
    updateAttendanceRecord(state, action) {
      const { id, updates } = action.payload;
      const target = state.records.find((r) => r.id === id);
      if (!target) return;

      const nextStudentId = String(updates.studentId ?? target.studentId).trim();
      const nextSubjectCode = String(updates.subjectCode ?? target.subjectCode).trim().toUpperCase();
      const nextDate = String(updates.date ?? target.date).trim();
      const nextKey = makeAttendanceKey(nextStudentId, nextSubjectCode, nextDate);

      const collision = state.records.some(
        (r) => r.id !== id && makeAttendanceKey(r.studentId, r.subjectCode, r.date) === nextKey,
      );
      if (collision) {
        state.duplicateError = `Duplicate blocked: Another record already exists for ${nextStudentId} in ${nextSubjectCode} on ${nextDate}.`;
        return;
      }

      target.studentId = nextStudentId;
      target.subjectCode = nextSubjectCode;
      target.date = nextDate;
      if (updates.status !== undefined) target.status = normalizeStatus(updates.status);
      if (updates.late !== undefined) {
        target.late = target.status !== 'A' && Boolean(updates.late);
      } else if (target.status === 'A') {
        target.late = false;
      }
      if (updates.note !== undefined) target.note = String(updates.note).trim();
      target.markedAt = new Date().toISOString();
      state.duplicateError = null;
      state.syncStatus = 'idle';
    },

    bulkMarkClassStatus(state, action) {
      const { studentIds, subjectCode, date, status = 'P' } = action.payload;
      const normCode = String(subjectCode).trim().toUpperCase();
      const normDate = String(date).trim();
      const normalizedStatus = normalizeStatus(status);
      const indexByKey = new Map(
        state.records.map((r, idx) => [makeAttendanceKey(r.studentId, r.subjectCode, r.date), idx]),
      );
      const now = new Date().toISOString();

      for (const rawId of studentIds) {
        const studentId = String(rawId).trim();
        const key = makeAttendanceKey(studentId, normCode, normDate);
        if (indexByKey.has(key)) {
          const existing = state.records[indexByKey.get(key)];
          existing.status = normalizedStatus;
          if (normalizedStatus === 'A') existing.late = false;
          existing.markedAt = now;
        } else {
          state.records.push({
            id: generateRecordId(),
            studentId,
            subjectCode: normCode,
            date: normDate,
            status: normalizedStatus,
            late: false,
            note: '',
            markedAt: now,
          });
          indexByKey.set(key, state.records.length - 1);
        }
      }
      state.duplicateError = null;
      state.feedbackMessage = `Marked ${studentIds.length} students as ${normalizedStatus} for ${normCode} (${normDate}).`;
      state.syncStatus = 'idle';
    },

    deleteAttendanceRecord(state, action) {
      state.records = state.records.filter((r) => r.id !== action.payload);
      state.syncStatus = 'idle';
    },

    clearAttendanceMessages(state) {
      state.duplicateError = null;
      state.feedbackMessage = null;
      state.fetchError = null;
      state.syncError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Keep attendance records consistent when a student is edited or deleted
      .addCase(deleteStudent, (state, action) => {
        state.records = state.records.filter((r) => r.studentId !== action.payload);
      })
      .addCase(updateStudent, (state, action) => {
        const { originalStudentId, updates } = action.payload;
        const nextId = String(updates.studentId ?? originalStudentId).trim();
        if (nextId && nextId !== originalStudentId) {
          for (const rec of state.records) {
            if (rec.studentId === originalStudentId) {
              rec.studentId = nextId;
            }
          }
        }
      })
      // fetchAttendanceRecordsAsync lifecycle
      .addCase(fetchAttendanceRecordsAsync.pending, (state) => {
        state.fetchStatus = 'loading';
        state.fetchError = null;
      })
      .addCase(fetchAttendanceRecordsAsync.fulfilled, (state, action) => {
        state.fetchStatus = 'succeeded';
        state.records = action.payload.records;
        state.lastSyncedAt = action.payload.syncedAt;
        state.feedbackMessage = `Refreshed ${action.payload.records.length} attendance records from server.`;
      })
      .addCase(fetchAttendanceRecordsAsync.rejected, (state, action) => {
        state.fetchStatus = 'failed';
        state.fetchError = action.payload || action.error?.message || 'Failed to fetch attendance records.';
      })
      // syncAttendanceAsync lifecycle
      .addCase(syncAttendanceAsync.pending, (state) => {
        state.syncStatus = 'loading';
        state.syncError = null;
      })
      .addCase(syncAttendanceAsync.fulfilled, (state, action) => {
        state.syncStatus = 'succeeded';
        state.lastSyncedAt = action.payload.syncedAt;
        state.feedbackMessage = `Synced ${action.payload.savedCount} attendance records successfully.`;
      })
      .addCase(syncAttendanceAsync.rejected, (state, action) => {
        state.syncStatus = 'failed';
        state.syncError = action.payload || action.error?.message || 'Failed to sync attendance records.';
      });
  },
});

export const {
  addAttendanceRecord,
  upsertAttendanceRecord,
  updateAttendanceRecord,
  bulkMarkClassStatus,
  deleteAttendanceRecord,
  clearAttendanceMessages,
} = attendanceSlice.actions;

export default attendanceSlice.reducer;
