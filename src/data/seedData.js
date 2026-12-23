export const INITIAL_STUDENTS = [
  {
    studentId: '231001102372',
    name: 'Debanjan Das',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'ddebanjan460@gmail.com',
  },
  {
    studentId: '231001102341',
    name: 'Ananya Banerjee',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'ananya.banerjee@tiu.edu.in',
  },
  {
    studentId: '231001102358',
    name: 'Ritwik Chatterjee',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'ritwik.chatterjee@tiu.edu.in',
  },
  {
    studentId: '231001102389',
    name: 'Souvik Mondal',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'souvik.mondal@tiu.edu.in',
  },
  {
    studentId: '231001102395',
    name: 'Priya Sen',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'priya.sen@tiu.edu.in',
  },
  {
    studentId: '231001102402',
    name: 'Arjun Ghosh',
    department: 'BCA (H)',
    semester: 6,
    section: '4C',
    email: 'arjun.ghosh@tiu.edu.in',
  },
  {
    studentId: '231001102364',
    name: 'Srijani Mukherjee',
    department: 'B.Tech CSE',
    semester: 6,
    section: '4A',
    email: 'srijani.mukherjee@tiu.edu.in',
  },
  {
    studentId: '231001102419',
    name: 'Subham Roy',
    department: 'B.Tech CSE',
    semester: 6,
    section: '4A',
    email: 'subham.roy@tiu.edu.in',
  },
  {
    studentId: '231001102431',
    name: 'Meghna Bose',
    department: 'B.Tech CSE',
    semester: 6,
    section: '4A',
    email: 'meghna.bose@tiu.edu.in',
  },
  {
    studentId: '241001103105',
    name: 'Rohan Dutta',
    department: 'B.Sc Data Science',
    semester: 4,
    section: '2B',
    email: 'rohan.dutta@tiu.edu.in',
  },
  {
    studentId: '241001103118',
    name: 'Ishita Sarkar',
    department: 'B.Sc Data Science',
    semester: 4,
    section: '2B',
    email: 'ishita.sarkar@tiu.edu.in',
  },
  {
    studentId: '241001103127',
    name: 'Kunal Chakraborty',
    department: 'B.Sc Data Science',
    semester: 4,
    section: '2B',
    email: 'kunal.chakraborty@tiu.edu.in',
  },
];

export const INITIAL_SUBJECTS = [
  { code: 'BCA601', name: 'Modern Frontend & Redux Toolkit', department: 'BCA (H)', semester: 6 },
  { code: 'BCA602', name: 'Cloud Computing & DevOps', department: 'BCA (H)', semester: 6 },
  { code: 'BCA603', name: 'Software Engineering & Testing', department: 'BCA (H)', semester: 6 },
  { code: 'CSE601', name: 'Distributed Systems', department: 'B.Tech CSE', semester: 6 },
  { code: 'CSE602', name: 'Compiler Design', department: 'B.Tech CSE', semester: 6 },
  { code: 'DS401', name: 'Applied Statistical Modeling', department: 'B.Sc Data Science', semester: 4 },
  { code: 'DS402', name: 'Machine Learning Foundations', department: 'B.Sc Data Science', semester: 4 },
];

export const SEED_DATES = [
  '2026-11-23',
  '2026-11-24',
  '2026-11-25',
  '2026-11-26',
  '2026-11-27',
  '2026-11-30',
  '2026-12-01',
  '2026-12-03',
  '2026-12-07',
  '2026-12-09',
  '2026-12-11',
  '2026-12-14',
  '2026-12-16',
  '2026-12-18',
  '2026-12-21',
  '2026-12-22',
];

export const DEFAULT_MARK_DATE = '2026-12-22';

// Deterministic status patterns across 16 sessions so metrics, alerts (<45%),
// monthly/daily rollups, PL/E exemptions, and late marks are immediately meaningful.
const STUDENT_PATTERNS = {
  '231001102372': ['P', 'P', 'P', 'PL', 'P', 'P', 'A', 'P', 'P', 'E', 'P', 'P', 'P', 'A', 'P', 'P'], // 87.5%
  '231001102341': ['P', 'P', 'P', 'P', 'P', 'E', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],   // 100%
  '231001102358': ['P', 'A', 'P', 'P', 'P', 'P', 'PL', 'P', 'A', 'P', 'P', 'P', 'E', 'P', 'P', 'P'], // 87.5%
  '231001102389': ['A', 'A', 'P', 'A', 'A', 'P', 'A', 'A', 'P', 'A', 'A', 'A', 'P', 'A', 'P', 'A'],  // 31.3% (Below 45%)
  '231001102395': ['P', 'P', 'A', 'P', 'PL', 'PL', 'P', 'P', 'P', 'A', 'P', 'P', 'P', 'P', 'A', 'P'],// 81.3%
  '231001102402': ['P', 'A', 'A', 'P', 'A', 'A', 'P', 'A', 'P', 'A', 'P', 'A', 'P', 'A', 'A', 'P'],  // 43.8% (Below 45%)
  '231001102364': ['P', 'P', 'P', 'P', 'E', 'P', 'P', 'P', 'P', 'A', 'P', 'P', 'P', 'P', 'P', 'P'],  // 93.8%
  '231001102419': ['P', 'P', 'A', 'P', 'P', 'A', 'P', 'P', 'A', 'P', 'P', 'A', 'P', 'P', 'A', 'P'],  // 68.8%
  '231001102431': ['P', 'PL', 'P', 'P', 'P', 'P', 'P', 'E', 'P', 'P', 'P', 'P', 'A', 'P', 'P', 'P'], // 93.8%
  '241001103105': ['P', 'A', 'A', 'A', 'P', 'A', 'A', 'P', 'A', 'A', 'P', 'A', 'A', 'P', 'A', 'A'],  // 31.3% (Below 45%)
  '241001103118': ['P', 'P', 'P', 'P', 'P', 'P', 'A', 'P', 'P', 'P', 'E', 'P', 'P', 'P', 'P', 'P'],  // 93.8%
  '241001103127': ['P', 'P', 'A', 'P', 'P', 'P', 'P', 'A', 'P', 'P', 'P', 'P', 'A', 'P', 'P', 'P'],  // 81.3%
};

const LATE_INDICES = {
  '231001102372': [6, 11],
  '231001102358': [2, 9],
  '231001102389': [2, 8],
  '231001102402': [3, 10, 15],
  '231001102419': [4, 13],
  '241001103105': [7],
  '241001103127': [1, 14],
};

function getSubjectsForDepartment(department) {
  return INITIAL_SUBJECTS.filter((s) => s.department === department);
}

export function buildSeedAttendanceRecords() {
  const records = [];
  let seq = 1;

  for (const student of INITIAL_STUDENTS) {
    const deptSubjects = getSubjectsForDepartment(student.department);
    const pattern = STUDENT_PATTERNS[student.studentId] || [];
    const lateList = new Set(LATE_INDICES[student.studentId] || []);

    SEED_DATES.forEach((date, idx) => {
      const subject = deptSubjects[idx % deptSubjects.length];
      const status = pattern[idx] || 'P';
      const late = status !== 'A' && lateList.has(idx);
      const note =
        status === 'PL'
          ? 'Approved campus internship drive'
          : status === 'E'
            ? 'Official university tech/cultural duty'
            : late
              ? 'Arrived after roll call'
              : '';

      records.push({
        id: `att-seed-${String(seq++).padStart(4, '0')}`,
        studentId: student.studentId,
        subjectCode: subject.code,
        date,
        status,
        late,
        note,
        markedAt: `${date}T10:15:00.000Z`,
      });
    });
  }

  return records;
}
