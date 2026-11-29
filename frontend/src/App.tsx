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
import { Loader2 } from 'lucide-react';

const MainNavigator: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('landing');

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
    return <LoginPage onNavigate={setCurrentPage} />;
  }

  // Public unauthenticated pages
  if (!user) {
    if (currentPage === 'login') return <LoginPage onNavigate={setCurrentPage} />;
    if (currentPage === 'register') return <RegisterPage onNavigate={setCurrentPage} />;
    return <LandingPage onNavigate={setCurrentPage} />;
  }

  // If user is authenticated and lands on auth page, redirect to dashboard
  let activeView = currentPage;
  if (activeView === 'landing' || activeView === 'login' || activeView === 'register') {
    activeView = 'dashboard';
  }

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardPage onNavigate={setCurrentPage} />;
      case 'role':
        return <RoleSelectionPage onNavigate={setCurrentPage} />;
      case 'generator':
        return <QuestionGeneratorPage onNavigate={setCurrentPage} />;
      case 'practice':
        return <PracticePage onNavigate={setCurrentPage} />;
      case 'notes':
        return <NotesPage onNavigate={setCurrentPage} />;
      case 'progress':
        return <ProgressPage onNavigate={setCurrentPage} />;
      case 'bank':
        return <QuestionBankPage onNavigate={setCurrentPage} />;
      case 'settings':
        return <SettingsPage onNavigate={setCurrentPage} />;
      default:
        return <DashboardPage onNavigate={setCurrentPage} />;
    }
  };

  return (
    <AppLayout currentPage={activeView} onNavigate={setCurrentPage}>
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
