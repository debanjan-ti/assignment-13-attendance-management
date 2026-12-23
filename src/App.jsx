import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectAttendanceState,
  selectBelowThresholdStudents,
  selectStudentsError,
} from './store/selectors';
import { clearAttendanceMessages, syncAttendanceAsync } from './store/slices/attendanceSlice';
import { clearStudentError } from './store/slices/studentsSlice';
import OverviewTab from './components/OverviewTab';
import MarkAttendanceTab from './components/MarkAttendanceTab';
import StudentsTab from './components/StudentsTab';
import ReportsTab from './components/ReportsTab';
import ActionLogDrawer from './components/ActionLogDrawer';

const TABS = [
  { id: 'overview', label: 'Overview & Alerts' },
  { id: 'mark', label: 'Mark Attendance' },
  { id: 'students', label: 'Students' },
  { id: 'reports', label: 'Reports & Export' },
];

export default function App() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState('overview');
  const [logOpen, setLogOpen] = useState(false);

  const attendanceState = useSelector(selectAttendanceState);
  const studentError = useSelector(selectStudentsError);
  const belowThreshold = useSelector(selectBelowThresholdStudents);

  const activeError =
    attendanceState.duplicateError ||
    attendanceState.syncError ||
    attendanceState.fetchError ||
    studentError;

  const dismissAlerts = () => {
    dispatch(clearAttendanceMessages());
    dispatch(clearStudentError());
  };

  return (
    <div className="app-shell">
      <div className="tiu-strip">
        <div className="tiu-strip-inner">
          <span>Techno India University, West Bengal · EM-4, Sector-V, Salt Lake, Kolkata – 700091</span>
          <span>Academic Session 2023–2027 · Redux Toolkit Attendance Portal</span>
        </div>
      </div>

      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-block">
            <img
              src={`${import.meta.env.BASE_URL}images/tiu-logo.png`}
              alt="Techno India University logo"
              className="tiu-logo-img"
            />
            <div className="brand-title-row">
              <h1 className="brand-title">Student Attendance Management System</h1>
              <span className="brand-tag">Assignment 13 · RTK</span>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setLogOpen(true)}
            >
              Action Monitor
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={attendanceState.syncStatus === 'loading'}
              onClick={() => dispatch(syncAttendanceAsync())}
            >
              {attendanceState.syncStatus === 'loading' ? 'Syncing…' : 'Sync to Server'}
            </button>
          </div>
        </div>
      </header>

      <nav className="nav-bar" aria-label="Primary navigation">
        <div className="nav-bar-inner">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.id === 'overview' && belowThreshold.length > 0 && (
                <span className="nav-badge" title={`${belowThreshold.length} below threshold`}>
                  {belowThreshold.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <main className="app-main">
        {activeError && (
          <div className="alert-banner error" role="alert">
            <span>{activeError}</span>
            <div className="inline-actions">
              {(attendanceState.syncError || attendanceState.fetchError) && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => dispatch(syncAttendanceAsync())}
                >
                  Retry Sync
                </button>
              )}
              <button type="button" className="btn btn-sm btn-ghost" onClick={dismissAlerts}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!activeError && attendanceState.feedbackMessage && (
          <div className="alert-banner success" role="status">
            <span>{attendanceState.feedbackMessage}</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={dismissAlerts}>
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab onJumpToMark={() => setActiveTab('mark')} />
        )}
        {activeTab === 'mark' && <MarkAttendanceTab />}
        {activeTab === 'students' && <StudentsTab />}
        {activeTab === 'reports' && <ReportsTab />}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            Techno India University · Debanjan Das (231001102372, BCA (H), Sec 4C)
          </span>
          <span>
            State managed with Redux Toolkit · Persisted locally in browser storage
          </span>
        </div>
      </footer>

      <ActionLogDrawer isOpen={logOpen} onClose={() => setLogOpen(false)} />
    </div>
  );
}
