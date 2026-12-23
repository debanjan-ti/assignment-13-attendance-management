import { createSelector } from '@reduxjs/toolkit';
import { isAttendedStatus, makeAttendanceKey } from '../utils/formatters';

export const selectStudents = (state) => state.students.items;
export const selectStudentsError = (state) => state.students.error;
export const selectSubjects = (state) => state.subjects.items;
export const selectAttendanceRecords = (state) => state.attendance.records;
export const selectAttendanceState = (state) => state.attendance;
export const selectFilters = (state) => state.filters;
export const selectThreshold = (state) => state.filters.lowAttendanceThreshold;

function tallyRecords(records) {
  let present = 0;
  let absent = 0;
  let pl = 0;
  let engaged = 0;
  let late = 0;

  for (const r of records) {
    if (r.status === 'P') present += 1;
    else if (r.status === 'A') absent += 1;
    else if (r.status === 'PL') pl += 1;
    else if (r.status === 'E') engaged += 1;
    if (r.late) late += 1;
  }

  const total = present + absent + pl + engaged;
  const attended = present + pl + engaged;
  const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

  return { total, present, absent, pl, engaged, attended, late, percentage };
}

export const selectStudentMap = createSelector([selectStudents], (students) => {
  const map = {};
  for (const s of students) map[s.studentId] = s;
  return map;
});

export const selectSubjectMap = createSelector([selectSubjects], (subjects) => {
  const map = {};
  for (const sub of subjects) map[sub.code] = sub;
  return map;
});

export const selectUniqueOptions = createSelector([selectStudents], (students) => {
  const departments = Array.from(new Set(students.map((s) => s.department))).sort();
  const semesters = Array.from(new Set(students.map((s) => s.semester))).sort((a, b) => a - b);
  const sections = Array.from(new Set(students.map((s) => s.section))).sort();
  return { departments, semesters, sections };
});

export const selectFilteredStudents = createSelector(
  [selectStudents, selectFilters],
  (students, filters) => {
    const q = filters.search.trim().toLowerCase();
    return students.filter((student) => {
      if (q) {
        const matchesId = student.studentId.toLowerCase().includes(q);
        const matchesName = student.name.toLowerCase().includes(q);
        if (!matchesId && !matchesName) return false;
      }
      if (filters.department !== 'ALL' && student.department !== filters.department) {
        return false;
      }
      if (filters.semester !== 'ALL' && student.semester !== Number(filters.semester)) {
        return false;
      }
      if (filters.section !== 'ALL' && student.section !== filters.section) {
        return false;
      }
      return true;
    });
  },
);

/**
 * Returns students registered for the selected class (semester + section +
 * matching subject department when available).
 */
export const selectClassStudents = createSelector(
  [selectStudents, selectSubjects, selectFilters],
  (students, subjects, filters) => {
    const subject = subjects.find((s) => s.code === filters.markSubjectCode);
    const matchesSemesterAndSection = students.filter(
      (s) => s.semester === Number(filters.markSemester) && s.section === filters.markSection,
    );
    if (subject) {
      const exactDept = matchesSemesterAndSection.filter(
        (s) => s.department === subject.department,
      );
      if (exactDept.length > 0) return exactDept;
    }
    return matchesSemesterAndSection;
  },
);

export const selectSelectedClassAttendanceMap = createSelector(
  [selectAttendanceRecords, selectFilters],
  (records, filters) => {
    const map = {};
    const targetCode = String(filters.markSubjectCode || '').toUpperCase();
    const targetDate = filters.markDate;
    for (const r of records) {
      if (r.date === targetDate && r.subjectCode.toUpperCase() === targetCode) {
        map[r.studentId] = r;
      }
    }
    return map;
  },
);

export const selectSelectedClassKPIs = createSelector(
  [selectClassStudents, selectSelectedClassAttendanceMap],
  (classStudents, attMap) => {
    const records = classStudents.map((s) => attMap[s.studentId]).filter(Boolean);
    const tallies = tallyRecords(records);
    return {
      totalStudents: classStudents.length,
      markedCount: records.length,
      unmarkedCount: Math.max(0, classStudents.length - records.length),
      ...tallies,
    };
  },
);

/**
 * Overall KPI snapshot using all students and the full attendance ledger.
 */
export const selectOverallAttendanceKPIs = createSelector(
  [selectStudents, selectAttendanceRecords],
  (students, records) => {
    const tallies = tallyRecords(records);
    return {
      totalStudents: students.length,
      totalSessions: new Set(records.map((r) => `${r.subjectCode}::${r.date}`)).size,
      ...tallies,
    };
  },
);

/**
 * Individual student attendance summary across all records (P, PL, E count as attended).
 */
export const selectStudentAttendanceSummary = createSelector(
  [selectStudents, selectAttendanceRecords, selectThreshold],
  (students, records, threshold) => {
    const grouped = new Map();
    for (const s of students) grouped.set(s.studentId, []);
    for (const r of records) {
      if (grouped.has(r.studentId)) {
        grouped.get(r.studentId).push(r);
      }
    }

    return students
      .map((student) => {
        const stuRecords = grouped.get(student.studentId) || [];
        const stats = tallyRecords(stuRecords);
        return {
          ...student,
          ...stats,
          belowThreshold: stats.total > 0 && stats.percentage < threshold,
        };
      })
      .sort((a, b) => a.percentage - b.percentage || a.name.localeCompare(b.name));
  },
);

export const selectBelowThresholdStudents = createSelector(
  [selectStudentAttendanceSummary],
  (summaries) => summaries.filter((s) => s.belowThreshold),
);

export const selectSubjectAttendanceSummary = createSelector(
  [selectSubjects, selectAttendanceRecords],
  (subjects, records) => {
    const grouped = new Map();
    for (const sub of subjects) grouped.set(sub.code, []);
    for (const r of records) {
      if (!grouped.has(r.subjectCode)) grouped.set(r.subjectCode, []);
      grouped.get(r.subjectCode).push(r);
    }

    const subjectMeta = new Map(subjects.map((s) => [s.code, s]));
    return Array.from(grouped.entries())
      .map(([code, list]) => {
        const meta = subjectMeta.get(code) || {
          code,
          name: code,
          department: '—',
          semester: '—',
        };
        return {
          ...meta,
          ...tallyRecords(list),
        };
      })
      .filter((item) => item.total > 0 || subjectMeta.has(item.code))
      .sort((a, b) => a.code.localeCompare(b.code));
  },
);

export const selectDateAttendanceSummary = createSelector(
  [selectAttendanceRecords],
  (records) => {
    const grouped = new Map();
    for (const r of records) {
      if (!grouped.has(r.date)) grouped.set(r.date, []);
      grouped.get(r.date).push(r);
    }
    return Array.from(grouped.entries())
      .map(([date, list]) => ({
        date,
        ...tallyRecords(list),
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  },
);

/**
 * Report records filtered by student, subject, semester, and date range.
 */
export const selectFilteredReportRecords = createSelector(
  [selectAttendanceRecords, selectStudentMap, selectFilters],
  (records, studentMap, filters) => {
    return records
      .filter((rec) => {
        if (filters.reportStudentId !== 'ALL' && rec.studentId !== filters.reportStudentId) {
          return false;
        }
        if (
          filters.reportSubjectCode !== 'ALL' &&
          rec.subjectCode.toUpperCase() !== filters.reportSubjectCode.toUpperCase()
        ) {
          return false;
        }
        if (filters.reportSemester !== 'ALL') {
          const student = studentMap[rec.studentId];
          if (!student || student.semester !== Number(filters.reportSemester)) return false;
        }
        if (filters.reportFromDate && rec.date < filters.reportFromDate) {
          return false;
        }
        if (filters.reportToDate && rec.date > filters.reportToDate) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.studentId.localeCompare(b.studentId));
  },
);

export const selectReportBundle = createSelector(
  [selectFilteredReportRecords, selectStudentMap, selectSubjectMap, selectFilters],
  (filteredRecords, studentMap, subjectMap, filters) => {
    const overall = tallyRecords(filteredRecords);

    // Period rollup (daily or monthly)
    const periodMap = new Map();
    const byStudentMap = new Map();
    const bySubjectMap = new Map();
    const byDateMap = new Map();

    for (const rec of filteredRecords) {
      const periodKey = filters.reportMode === 'monthly' ? rec.date.slice(0, 7) : rec.date;
      if (!periodMap.has(periodKey)) periodMap.set(periodKey, []);
      periodMap.get(periodKey).push(rec);

      if (!byStudentMap.has(rec.studentId)) byStudentMap.set(rec.studentId, []);
      byStudentMap.get(rec.studentId).push(rec);

      if (!bySubjectMap.has(rec.subjectCode)) bySubjectMap.set(rec.subjectCode, []);
      bySubjectMap.get(rec.subjectCode).push(rec);

      if (!byDateMap.has(rec.date)) byDateMap.set(rec.date, []);
      byDateMap.get(rec.date).push(rec);
    }

    const periodRows = Array.from(periodMap.entries())
      .map(([period, list]) => ({ period, ...tallyRecords(list) }))
      .sort((a, b) => a.period.localeCompare(b.period));

    const studentRows = Array.from(byStudentMap.entries())
      .map(([studentId, list]) => {
        const meta = studentMap[studentId];
        return {
          studentId,
          name: meta?.name || studentId,
          department: meta?.department || '—',
          semester: meta?.semester ?? '—',
          section: meta?.section || '—',
          ...tallyRecords(list),
          belowThreshold: tallyRecords(list).percentage < filters.lowAttendanceThreshold,
        };
      })
      .sort((a, b) => a.percentage - b.percentage || a.name.localeCompare(b.name));

    const subjectRows = Array.from(bySubjectMap.entries())
      .map(([code, list]) => {
        const meta = subjectMap[code];
        return {
          code,
          name: meta?.name || code,
          department: meta?.department || '—',
          ...tallyRecords(list),
        };
      })
      .sort((a, b) => a.code.localeCompare(b.code));

    const dateRows = Array.from(byDateMap.entries())
      .map(([date, list]) => ({ date, ...tallyRecords(list) }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const statusDistribution = [
      { name: 'Present (P)', code: 'P', value: overall.present, fill: '#15803d' },
      { name: 'Absent (A)', code: 'A', value: overall.absent, fill: '#b42318' },
      { name: 'Internship (PL)', code: 'PL', value: overall.pl, fill: '#1d4ed8' },
      { name: 'Engagement (E)', code: 'E', value: overall.engaged, fill: '#7e22ce' },
    ].filter((item) => item.value > 0);

    return {
      overall,
      periodRows,
      studentRows,
      subjectRows,
      dateRows,
      statusDistribution,
      recordCount: filteredRecords.length,
    };
  },
);

export const selectDuplicateCheckKeySet = createSelector(
  [selectAttendanceRecords],
  (records) => new Set(records.map((r) => makeAttendanceKey(r.studentId, r.subjectCode, r.date))),
);

export { isAttendedStatus };
