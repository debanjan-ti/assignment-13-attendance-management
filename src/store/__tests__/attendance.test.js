import { describe, expect, it, beforeEach } from 'vitest';
import { createAppStore } from '../index';
import { addStudent, deleteStudent, updateStudent } from '../slices/studentsSlice';
import {
  addAttendanceRecord,
  upsertAttendanceRecord,
  updateAttendanceRecord,
  bulkMarkClassStatus,
  syncAttendanceAsync,
  fetchAttendanceRecordsAsync,
} from '../slices/attendanceSlice';
import { setLowAttendanceThreshold, setReportFilters, setStudentSearch } from '../slices/filtersSlice';
import {
  selectBelowThresholdStudents,
  selectFilteredStudents,
  selectReportBundle,
  selectStudentAttendanceSummary,
  selectOverallAttendanceKPIs,
} from '../selectors';
import { clearActionLog, getActionLog } from '../middleware/loggerMiddleware';
import { buildCsvContent } from '../../utils/formatters';

describe('assignment-13 Redux Toolkit Attendance Store', () => {
  beforeEach(() => {
    clearActionLog();
  });

  it('supports student CRUD, duplicate ID guard, search filtering, and cascading delete', () => {
    const store = createAppStore();
    const initialCount = store.getState().students.items.length;

    store.dispatch(
      addStudent({
        studentId: '231001102999',
        name: 'Tania Roy',
        department: 'BCA (H)',
        semester: 6,
        section: '4C',
        email: 'tania.roy@tiu.edu.in',
      }),
    );
    expect(store.getState().students.items).toHaveLength(initialCount + 1);

    // Duplicate ID rejected
    store.dispatch(
      addStudent({
        studentId: '231001102999',
        name: 'Duplicate Tania',
        department: 'BCA (H)',
        semester: 6,
        section: '4C',
        email: 'dup@tiu.edu.in',
      }),
    );
    expect(store.getState().students.items).toHaveLength(initialCount + 1);
    expect(store.getState().students.error).toMatch(/already exists/i);

    // Search by name
    store.dispatch(setStudentSearch('Tania'));
    expect(selectFilteredStudents(store.getState()).map((s) => s.studentId)).toEqual(['231001102999']);

    // Update student ID and verify attendance cascade works cleanly
    store.dispatch(
      addAttendanceRecord({
        studentId: '231001102999',
        subjectCode: 'BCA601',
        date: '2026-12-23',
        status: 'P',
        late: false,
      }),
    );
    store.dispatch(
      updateStudent({
        originalStudentId: '231001102999',
        updates: { studentId: '231001102998', name: 'Tania Roy-Sen' },
      }),
    );
    const movedRec = store.getState().attendance.records.find((r) => r.date === '2026-12-23');
    expect(movedRec?.studentId).toBe('231001102998');

    // Delete cascades to attendance records
    store.dispatch(deleteStudent('231001102998'));
    expect(store.getState().students.items).toHaveLength(initialCount);
    expect(store.getState().attendance.records.some((r) => r.studentId === '231001102998')).toBe(false);
  });

  it('prevents duplicate attendance entries and allows updates via upsert/update', () => {
    const store = createAppStore();
    const before = store.getState().attendance.records.length;

    store.dispatch(
      addAttendanceRecord({
        studentId: '231001102372',
        subjectCode: 'BCA601',
        date: '2026-12-23',
        status: 'PL',
        late: false,
      }),
    );
    expect(store.getState().attendance.records.length).toBe(before + 1);

    // Duplicate same student + subject + date must be rejected
    store.dispatch(
      addAttendanceRecord({
        studentId: '231001102372',
        subjectCode: 'bca601',
        date: '2026-12-23',
        status: 'A',
        late: false,
      }),
    );
    expect(store.getState().attendance.records.length).toBe(before + 1);
    expect(store.getState().attendance.duplicateError).toMatch(/duplicate blocked/i);

    // Upsert updates existing record without duplicating
    store.dispatch(
      upsertAttendanceRecord({
        studentId: '231001102372',
        subjectCode: 'BCA601',
        date: '2026-12-23',
        status: 'E',
        late: true,
      }),
    );
    expect(store.getState().attendance.records.length).toBe(before + 1);
    const updated = store
      .getState()
      .attendance.records.find((r) => r.studentId === '231001102372' && r.date === '2026-12-23');
    expect(updated?.status).toBe('E');
    expect(updated?.late).toBe(true);

    // Setting Absent clears late flag automatically
    store.dispatch(
      updateAttendanceRecord({
        id: updated.id,
        updates: { status: 'A' },
      }),
    );
    const afterAbsent = store.getState().attendance.records.find((r) => r.id === updated.id);
    expect(afterAbsent?.late).toBe(false);

    // Bulk mark updates without creating duplicates
    store.dispatch(
      bulkMarkClassStatus({
        studentIds: ['231001102372', '231001102341'],
        subjectCode: 'BCA601',
        date: '2026-12-23',
        status: 'P',
      }),
    );
    expect(store.getState().attendance.records.length).toBe(before + 2);
  });

  it('calculates attendance % counting P, PL, and E as attended and flags below threshold', () => {
    const store = createAppStore();
    const summaries = selectStudentAttendanceSummary(store.getState());
    const debanjan = summaries.find((s) => s.studentId === '231001102372');
    expect(debanjan).toBeDefined();
    expect(debanjan.pl).toBeGreaterThanOrEqual(1);
    expect(debanjan.engaged).toBeGreaterThanOrEqual(1);
    expect(debanjan.percentage).toBe(87.5);
    expect(debanjan.belowThreshold).toBe(false);

    const below45 = selectBelowThresholdStudents(store.getState());
    expect(below45.length).toBeGreaterThanOrEqual(2);
    expect(below45.every((s) => s.percentage < 45)).toBe(true);

    // Raising threshold to 75% flags additional students
    store.dispatch(setLowAttendanceThreshold(75));
    const below75 = selectBelowThresholdStudents(store.getState());
    expect(below75.length).toBeGreaterThan(below45.length);

    const kpis = selectOverallAttendanceKPIs(store.getState());
    expect(kpis.totalStudents).toBe(12);
    expect(kpis.late).toBeGreaterThan(0);
  });

  it('computes daily/monthly filtered reports and escapes CSV formulas safely', () => {
    const store = createAppStore();
    store.dispatch(
      setReportFilters({
        reportMode: 'monthly',
        reportFromDate: '2026-11-01',
        reportToDate: '2026-12-31',
      }),
    );
    const monthly = selectReportBundle(store.getState());
    expect(monthly.periodRows.map((p) => p.period)).toEqual(['2026-11', '2026-12']);

    store.dispatch(
      setReportFilters({
        reportMode: 'daily',
        reportStudentId: '231001102372',
        reportFromDate: '2026-12-01',
        reportToDate: '2026-12-31',
      }),
    );
    const daily = selectReportBundle(store.getState());
    expect(daily.studentRows).toHaveLength(1);
    expect(daily.studentRows[0].studentId).toBe('231001102372');
    expect(daily.periodRows.every((r) => r.period.startsWith('2026-12'))).toBe(true);

    const csv = buildCsvContent(['Name', 'Note'], [['=CMD()', 'Safe, "quoted"']]);
    expect(csv).toContain("'=CMD()");
    expect(csv).toContain('"Safe, ""quoted"""');
  });

  it('handles createAsyncThunk lifecycle and records actions in loggerMiddleware', async () => {
    const store = createAppStore();

    const syncOk = await store.dispatch(syncAttendanceAsync({ delayMs: 10 }));
    expect(syncOk.type).toBe('attendance/syncRecords/fulfilled');
    expect(store.getState().attendance.syncStatus).toBe('succeeded');

    const syncFail = await store.dispatch(syncAttendanceAsync({ simulateError: true, delayMs: 10 }));
    expect(syncFail.type).toBe('attendance/syncRecords/rejected');
    expect(store.getState().attendance.syncStatus).toBe('failed');
    expect(store.getState().attendance.syncError).toMatch(/timeout/i);

    const fetchFail = await store.dispatch(fetchAttendanceRecordsAsync({ simulateError: true, delayMs: 10 }));
    expect(fetchFail.type).toBe('attendance/fetchRecords/rejected');
    expect(store.getState().attendance.fetchStatus).toBe('failed');

    const fetchOk = await store.dispatch(fetchAttendanceRecordsAsync({ delayMs: 10 }));
    expect(fetchOk.type).toBe('attendance/fetchRecords/fulfilled');
    expect(store.getState().attendance.fetchStatus).toBe('succeeded');

    const log = getActionLog();
    expect(log.length).toBeGreaterThanOrEqual(8);
    expect(log.some((entry) => entry.type === 'attendance/syncRecords/rejected' && entry.isError)).toBe(true);
  });
});
