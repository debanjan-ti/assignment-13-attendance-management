# Assignment 13 — Student Attendance Management System (Redux Toolkit)

Institutional attendance management dashboard built for **Techno India University, West Bengal** using **React 19**, **Redux Toolkit**, **Recharts**, and **Vitest**.

- **Deployment:** https://debanjan-ti.github.io/assignment-13-attendance-management/
- **Repository:** https://github.com/debanjan-ti/assignment-13-attendance-management

## Features

- **Centralized Redux Toolkit Store** (`configureStore`) with separate slices for `students`, `subjects`, `attendance`, and `filters`.
- **Student Directory Management**: Add, edit, and delete student records (`studentId`, `name`, `department`, `semester`, `section`, `email`), search by ID or name, and filter by department, semester, or section.
- **Class Attendance Marking**: Filter roster by date, subject, semester, and section; mark each student as **Present (P)**, **Absent (A)**, **Internship Placed (PL)**, or **Official Engagement (E)** with an optional **Late** flag and bulk *"Mark All Present"* action.
- **Duplicate Prevention**: Prevents duplicate attendance entries for the same `studentId + subjectCode + date` combination and supports updating existing records cleanly.
- **Attendance Calculations & Alerts**: Counts **P**, **PL**, and **E** as attended/excused (with **A** excluded and **Late** tracked separately). Configurable low-attendance threshold (default **45%**) highlights at-risk students immediately.
- **Memoized Selectors (`createSelector`)**: Computes KPI cards, per-student / per-subject / per-date summaries, and filtered daily & monthly reports efficiently.
- **Async Operations (`createAsyncThunk` + `extraReducers`)**: Simulated fetch & sync API workflows with loading, success, error, and retry states.
- **Custom Middleware**: Action logger middleware records dispatched actions and execution timings in an in-app **Action Monitor** drawer.
- **Persistence**: Saves students, subjects, attendance records, last sync timestamp, and threshold preference to `localStorage`.
- **Analytics & CSV Export**: Interactive Recharts bar & pie charts plus formula-injection-safe CSV report exports.

## Commands

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

## Attendance Status Legend

| Code | Label | Counts Toward % |
| --- | --- | --- |
| `P` | Present | Yes |
| `A` | Absent | No |
| `PL` | Internship Placed | Yes (Excused) |
| `E` | Official Engagement | Yes (Excused) |
| `Late` | Late Arrival Flag | Tracked alongside status |
