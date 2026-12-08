import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  History,
  Settings,
} from 'lucide-react';
import DashboardView from './components/DashboardView';
import ExamConfigView from './components/ExamConfigView';
import ExamRunnerView from './components/ExamRunnerView';
import ResultView from './components/ResultView';
import HistoryView from './components/HistoryView';
import AdminPanelView from './components/AdminPanelView';
import { evaluateExamAttempt } from './utils/markingEngine';
import {
  loadExams,
  loadResults,
  resetAllPlatformData,
  saveExams,
  saveResults,
} from './utils/storage';

export default function App() {
  const [exams, setExams] = useState(() => loadExams());
  const [results, setResults] = useState(() => loadResults());
  const [view, setView] = useState('dashboard');
  const [configuringExam, setConfiguringExam] = useState(null);
  const [activeExam, setActiveExam] = useState(null);
  const [activeResultId, setActiveResultId] = useState(null);
  const [adminSelectedExamId, setAdminSelectedExamId] = useState(null);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveResults(results);
  }, [results]);

  const handleOpenExamConfig = (exam) => {
    setConfiguringExam(exam);
    setView('configure');
  };

  const handleBeginConfiguredExam = (configuredExam) => {
    setConfiguringExam(null);
    setActiveExam(configuredExam);
    setView('exam');
  };

  const handleEditExamInAdmin = (examId) => {
    setAdminSelectedExamId(examId);
    setView('admin');
  };

  const handleSubmitExam = (answers, timeSpentSeconds) => {
    if (!activeExam) return;
    const result = evaluateExamAttempt({
      exam: activeExam,
      answers,
      timeSpentSeconds,
    });
    setResults((prev) => [result, ...prev]);
    setActiveExam(null);
    setActiveResultId(result.id);
    setView('result');
  };

  const handleViewResult = (resultId) => {
    setActiveResultId(resultId);
    setView('result');
  };

  const handleRetakeExam = (examId) => {
    const target = exams.find((e) => e.id === examId && e.status === 'published');
    if (target) {
      handleOpenExamConfig(target);
    } else {
      setView('dashboard');
    }
  };

  const handleSaveExam = (updatedExam) => {
    setExams((prev) => {
      const exists = prev.some((e) => e.id === updatedExam.id);
      if (exists) {
        return prev.map((e) => (e.id === updatedExam.id ? updatedExam : e));
      }
      return [updatedExam, ...prev];
    });
  };

  const handleDeleteExam = (examId) => {
    setExams((prev) => prev.filter((e) => e.id !== examId));
  };

  const handleClearHistory = () => {
    setResults([]);
    if (view === 'result') {
      setActiveResultId(null);
      setView('history');
    }
  };

  const handleResetDefaults = () => {
    const fresh = resetAllPlatformData();
    setExams(fresh.exams);
    setResults(fresh.results);
    setConfiguringExam(null);
    setActiveExam(null);
    setActiveResultId(null);
    setAdminSelectedExamId(fresh.exams[0]?.id || null);
    setView('admin');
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
                Practice to pro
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
                className={`nav-tab ${view === 'history' || view === 'result' ? 'active' : ''}`}
                onClick={() => setView('history')}
              >
                <History size={16} />
                Exam History
                <span className="nav-badge">{results.length}</span>
              </button>

              <button
                type="button"
                className={`nav-tab ${view === 'admin' ? 'active' : ''}`}
                onClick={() => setView('admin')}
              >
                <Settings size={16} />
                Admin Panel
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
            onEditExam={handleEditExamInAdmin}
            onViewResult={handleViewResult}
            onNavigate={setView}
          />
        )}

        {view === 'configure' && configuringExam && (
          <ExamConfigView
            exam={configuringExam}
            onBack={() => {
              setConfiguringExam(null);
              setView('dashboard');
            }}
            onBeginExam={handleBeginConfiguredExam}
            onEditExam={handleEditExamInAdmin}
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

        {view === 'history' && (
          <HistoryView
            results={results}
            onViewResult={handleViewResult}
            onClearHistory={handleClearHistory}
          />
        )}

        {view === 'admin' && (
          <AdminPanelView
            exams={exams}
            initialExamId={adminSelectedExamId}
            onSaveExam={handleSaveExam}
            onDeleteExam={handleDeleteExam}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>
    </div>
  );
}
