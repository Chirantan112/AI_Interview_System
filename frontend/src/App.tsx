import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { RoleSelectionPage } from './pages/RoleSelectionPage';
import { QuestionGeneratorPage } from './pages/QuestionGeneratorPage';
import { PracticePage } from './pages/PracticePage';
import { NotesPage } from './pages/NotesPage';
import { ProgressPage } from './pages/ProgressPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { SettingsPage } from './pages/SettingsPage';
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage';
import { VoiceInterviewPage } from './pages/VoiceInterviewPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { DSAQuestionBankPage } from './pages/DSAQuestionBankPage';
import { Loader2 } from 'lucide-react';

const MainNavigator: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('landing');
  const [pageState, setPageState] = useState<any>(null);

  const handleNavigate = (page: string, state?: any) => {
    setPageState(state || null);
    setCurrentPage(page);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <span className="text-sm font-semibold text-slate-500">Starting InterviewPrep AI...</span>
        </div>
      </div>
    );
  }

  // Handle protected pages
  const isAuthPage = currentPage === 'login' || currentPage === 'register' || currentPage === 'landing';

  // If unauthenticated and trying to access an internal page, redirect to login
  if (!user && !isAuthPage) {
    return <LoginPage onNavigate={handleNavigate} />;
  }

  // Public unauthenticated pages
  if (!user) {
    if (currentPage === 'login') return <LoginPage onNavigate={handleNavigate} />;
    if (currentPage === 'register') return <RegisterPage onNavigate={handleNavigate} />;
    return <LandingPage onNavigate={handleNavigate} />;
  }

  // If user is authenticated and lands on auth page, redirect to dashboard
  let activeView = currentPage;
  if (activeView === 'landing' || activeView === 'login' || activeView === 'register') {
    activeView = 'dashboard';
  }

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'resume':
        return <ResumeAnalyzerPage onNavigate={handleNavigate} />;
      case 'voice':
        return <VoiceInterviewPage onNavigate={handleNavigate} />;
      case 'roadmap':
        return <RoadmapPage onNavigate={handleNavigate} />;
      case 'dsa':
        return <DSAQuestionBankPage onNavigate={handleNavigate} />;
      case 'role':
        return <RoleSelectionPage onNavigate={handleNavigate} />;
      case 'generator':
        return <QuestionGeneratorPage onNavigate={handleNavigate} />;
      case 'practice':
        return <PracticePage onNavigate={handleNavigate} />;
      case 'notes':
        return <NotesPage onNavigate={handleNavigate} />;
      case 'progress':
        return <ProgressPage onNavigate={handleNavigate} />;
      case 'bank':
        return <QuestionBankPage onNavigate={handleNavigate} />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppLayout currentPage={activeView} onNavigate={handleNavigate}>
      {renderContent()}
    </AppLayout>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
