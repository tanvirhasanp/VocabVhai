import React, { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  History,
  Trophy,
} from 'lucide-react';
import DashboardView from './components/DashboardView';
import ExamConfigView from './components/ExamConfigView';
import ExamRunnerView from './components/ExamRunnerView';
import ResultView from './components/ResultView';
import HistoryView from './components/HistoryView';
import LeaderboardView from './components/LeaderboardView';
import { evaluateExamAttempt } from './utils/markingEngine';
import { filterActiveHistory } from './utils/leaderboard';
import {
  clearFirebaseHistoryCollection,
  deleteExamResultFromFirebase,
  getFirebaseStatus,
  pushExamResultToFirebase,
  subscribeToLiveFirebaseHistory,
  syncAndPurgeFirebaseHistory,
} from './utils/firebaseHistory';
import {
  loadCandidateName,
  loadExams,
  saveCandidateName,
  saveExams,
} from './utils/storage';

function parseHashRoute() {
  if (typeof window === 'undefined') return { view: 'dashboard', resultId: null };
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === 'leaderboard') return { view: 'leaderboard', resultId: null };
  if (hash === 'history') return { view: 'history', resultId: null };
  if (hash.startsWith('result/')) {
    const id = decodeURIComponent(hash.slice('result/'.length));
    if (id) return { view: 'result', resultId: id };
  }
  return { view: 'dashboard', resultId: null };
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [exams] = useState(() => loadExams());
  const [results, setResults] = useState([]);
  const [candidateName, setCandidateName] = useState(() => loadCandidateName());
  const [view, setView] = useState(initialRoute.view);
  const [configuringExam, setConfiguringExam] = useState(null);
  const [configuringMode, setConfiguringMode] = useState('fixed');
  const [configuringSetIds, setConfiguringSetIds] = useState(null);
  const [activeExam, setActiveExam] = useState(null);
  const [activeResultId, setActiveResultId] = useState(initialRoute.resultId);

  const [firebaseStatus, setFirebaseStatus] = useState(() => getFirebaseStatus());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncInfo, setSyncInfo] = useState('');

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveCandidateName(candidateName);
  }, [candidateName]);

  // Persist active page in URL hash so refresh stays on History / Leaderboard / Result
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (view === 'exam' || view === 'configure') return;
    const targetHash =
      view === 'result' && activeResultId
        ? `#/result/${encodeURIComponent(activeResultId)}`
        : `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [view, activeResultId]);

  // Support browser back/forward navigation
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setView(next.view);
      setActiveResultId(next.resultId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Always scroll to top when switching pages
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [view, activeResultId]);

  const setLiveRemoteRecords = useCallback((remoteRecords) => {
    const sorted = [...remoteRecords].sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    setResults(sorted);
  }, []);

  const handleSyncFirebase = useCallback(async () => {
    const status = getFirebaseStatus();
    setFirebaseStatus(status);
    if (!status.configured) return;

    setIsSyncing(true);
    try {
      const res = await syncAndPurgeFirebaseHistory();
      if (res.synced) {
        setLiveRemoteRecords(res.records);
        const purgedMsg =
          res.purgedCount > 0
            ? `Purged ${res.purgedCount} expired record(s) (>7 days). `
            : '';
        setSyncInfo(
          `${purgedMsg}Live synced ${res.records.length} active record(s) at ${new Date().toLocaleTimeString()}.`
        );
      }
    } catch (err) {
      setSyncInfo(`Firebase sync failed: ${err?.message || 'Check Firestore rules'}`);
    } finally {
      setIsSyncing(false);
    }
  }, [setLiveRemoteRecords]);

  // Real-time live Firestore subscription for Leaderboard & History
  useEffect(() => {
    const status = getFirebaseStatus();
    setFirebaseStatus(status);
    if (!status.configured) return undefined;

    const unsubscribe = subscribeToLiveFirebaseHistory(
      ({ records, purgedCount }) => {
        setLiveRemoteRecords(records);
        const purgedMsg =
          purgedCount > 0 ? `Purged ${purgedCount} expired (>7d). ` : '';
        setSyncInfo(
          `${purgedMsg}Live connected • ${records.length} active record(s) (${new Date().toLocaleTimeString()})`
        );
      },
      (err) => {
        setSyncInfo(`Firebase live sync error: ${err?.message || 'Check Firestore rules'}`);
      }
    );

    return () => unsubscribe?.();
  }, [setLiveRemoteRecords]);

  const handleOpenExamConfig = (exam, mode = 'fixed', setIds = null) => {
    setConfiguringExam(exam);
    setConfiguringMode(mode);
    setConfiguringSetIds(setIds);
    setView('configure');
  };

  const handleBeginConfiguredExam = (configuredExam) => {
    setConfiguringExam(null);
    setConfiguringSetIds(null);
    setActiveExam(configuredExam);
    setView('exam');
  };

  const handleSubmitExam = async (answers, timeSpentSeconds) => {
    if (!activeExam) return;
    const result = evaluateExamAttempt({
      exam: activeExam,
      answers,
      timeSpentSeconds,
      candidateName: candidateName || 'Anonymous Candidate',
    });

    setResults((prev) => filterActiveHistory([result, ...prev]));
    setActiveExam(null);
    setActiveResultId(result.id);
    setView('result');

    if (getFirebaseStatus().configured) {
      try {
        await pushExamResultToFirebase(result);
        setSyncInfo(
          `Saved "${result.candidateName}" result live to Firebase.`
        );
      } catch (err) {
        setSyncInfo(
          `Firebase upload failed: ${err?.message || 'Check Firestore rules'}`
        );
      }
    }
  };

  const handleViewResult = (resultId) => {
    setActiveResultId(resultId);
    setView('result');
  };

  const handleRetakeExam = (examId) => {
    const target = exams.find((e) => e.id === examId && e.status === 'published');
    if (target) {
      handleOpenExamConfig(target, 'fixed');
    } else {
      setView('dashboard');
    }
  };

  const handleDeleteResult = async (resultId) => {
    setResults((prev) => prev.filter((r) => r.id !== resultId));
    if (activeResultId === resultId) {
      setActiveResultId(null);
      if (view === 'result') setView('history');
    }
    if (getFirebaseStatus().configured) {
      try {
        await deleteExamResultFromFirebase(resultId);
      } catch {
        // Ignore remote delete errors
      }
    }
  };

  const handleClearHistory = async () => {
    setResults([]);
    if (view === 'result') {
      setActiveResultId(null);
      setView('history');
    }
    if (getFirebaseStatus().configured) {
      try {
        await clearFirebaseHistoryCollection();
        setSyncInfo('Cleared Firebase examHistory collection.');
      } catch {
        // Ignore remote clear errors
      }
    }
  };

  const activeResult = results.find((r) => r.id === activeResultId) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div
            className="brand"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              if (view !== 'exam') setView('dashboard');
            }}
          >
            <div className="brand-icon">
              <GraduationCap size={22} />
            </div>
            <div>
              <div className="brand-title">VocabVhai</div>
              <div className="brand-subtitle">
                Practice to PRO!
              </div>
            </div>
          </div>

          {view !== 'exam' && (
            <nav className="nav-tabs" aria-label="Main navigation">
              <button
                type="button"
                className={`nav-tab ${view === 'dashboard' || view === 'configure' ? 'active' : ''}`}
                onClick={() => setView('dashboard')}
              >
                <LayoutDashboard size={16} />
                Dashboard
              </button>

              <button
                type="button"
                className={`nav-tab ${view === 'leaderboard' ? 'active' : ''}`}
                onClick={() => setView('leaderboard')}
              >
                <Trophy size={16} />
                Leaderboard
              </button>

              <button
                type="button"
                className={`nav-tab ${view === 'history' || view === 'result' ? 'active' : ''}`}
                onClick={() => setView('history')}
              >
                <History size={16} />
                History
                <span className="nav-badge">{results.length}</span>
              </button>
            </nav>
          )}
        </div>
      </header>

      <main className="main-container">
        {view === 'dashboard' && (
          <DashboardView
            exams={exams}
            results={results}
            onStartExam={handleOpenExamConfig}
            onViewResult={handleViewResult}
            onNavigate={setView}
          />
        )}

        {view === 'configure' && configuringExam && (
          <ExamConfigView
            exam={configuringExam}
            initialMode={configuringMode}
            initialSetIds={configuringSetIds}
            candidateName={candidateName}
            onChangeCandidateName={setCandidateName}
            onBack={() => {
              setConfiguringExam(null);
              setConfiguringSetIds(null);
              setView('dashboard');
            }}
            onBeginExam={handleBeginConfiguredExam}
          />
        )}

        {view === 'exam' && activeExam && (
          <ExamRunnerView
            exam={activeExam}
            onSubmitExam={handleSubmitExam}
            onCancel={() => {
              setActiveExam(null);
              setView('dashboard');
            }}
          />
        )}

        {view === 'result' && (
          <ResultView
            result={activeResult}
            onBack={() => setView('history')}
            onRetake={handleRetakeExam}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            results={results}
            firebaseStatus={firebaseStatus}
            syncInfo={syncInfo}
            isSyncing={isSyncing}
            onSyncFirebase={handleSyncFirebase}
            onViewResult={handleViewResult}
            onDeleteResult={handleDeleteResult}
          />
        )}

        {view === 'history' && (
          <HistoryView
            results={results}
            firebaseStatus={firebaseStatus}
            isSyncing={isSyncing}
            onSyncFirebase={handleSyncFirebase}
            onViewResult={handleViewResult}
            onDeleteResult={handleDeleteResult}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>
    </div>
  );
}
