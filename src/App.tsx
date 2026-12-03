/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppRoute } from './types/careeros';
import { LandingPage } from './components/LandingPage';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { WorkspaceShell } from './components/WorkspaceShell';
import { DashboardHome } from './components/DashboardHome';
import { DiscoverModule } from './components/modules/DiscoverModule';
import { RoadmapModule } from './components/modules/RoadmapModule';
import { LearnModule } from './components/modules/LearnModule';
import { ProjectsModule } from './components/modules/ProjectsModule';
import { OpportunitiesModule } from './components/modules/OpportunitiesModule';
import { IdentityModule } from './components/modules/IdentityModule';
import { InternshipsModule } from './components/modules/InternshipsModule';
import { AgentModule } from './components/modules/AgentModule';
import { DisciplineModule } from './components/modules/DisciplineModule';
import { NotificationsView, ProfileView, SettingsView } from './components/AccountViews';

function CareerOSApp() {
  const { user, authLoading, workspace, workspaceLoading, workspaceError, refreshWorkspace } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');

  useEffect(() => {
    if (user && workspace && (route === 'auth' || route === 'landing')) {
      setRoute(workspace.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
    }
  }, [user, workspace, route]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0C10] text-sm text-[#9CA3AF]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#FF7A33]" />
        <span>Initializing CareerOS…</span>
      </div>
    );
  }

  // Public views
  if (!user) {
    if (route === 'auth') {
      return <AuthScreen onBack={() => setRoute('landing')} />;
    }
    return (
      <LandingPage
        isAuthenticated={false}
        onStartJourney={() => setRoute('auth')}
        onExplore={() => {
          const el = document.getElementById('modules');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
    );
  }

  // Authenticated user explicitly viewing Landing Page
  if (route === 'landing') {
    return (
      <LandingPage
        isAuthenticated={true}
        onStartJourney={() =>
          setRoute(workspace?.profile.onboardingCompleted ? 'dashboard' : 'onboarding')
        }
        onExplore={() => {
          const el = document.getElementById('modules');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
    );
  }

  if (workspaceLoading && !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0C10] text-sm text-[#9CA3AF]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#FF7A33]" />
        <span>Loading your CareerOS workspace…</span>
      </div>
    );
  }

  if (workspaceError && !workspace) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0C10] px-6 text-center">
        <p className="text-sm text-[#FFB3C1]">{workspaceError}</p>
        <button
          onClick={refreshWorkspace}
          className="mt-4 rounded-lg bg-[#FF7A33] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          Retry Loading Workspace
        </button>
      </div>
    );
  }

  if (workspace && !workspace.profile.onboardingCompleted) {
    return <OnboardingFlow />;
  }

  const renderWorkspaceView = () => {
    switch (route) {
      case 'discover':
        return <DiscoverModule onNavigate={setRoute} />;
      case 'roadmap':
        return <RoadmapModule />;
      case 'learn':
        return <LearnModule />;
      case 'projects':
        return <ProjectsModule />;
      case 'opportunities':
        return <OpportunitiesModule />;
      case 'identity':
        return <IdentityModule />;
      case 'internships':
        return <InternshipsModule />;
      case 'agent':
        return <AgentModule />;
      case 'discipline':
        return <DisciplineModule />;
      case 'notifications':
        return <NotificationsView onNavigate={setRoute} />;
      case 'profile':
        return <ProfileView onNavigate={setRoute} />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardHome onNavigate={setRoute} />;
    }
  };

  return (
    <WorkspaceShell activeRoute={route} onNavigate={setRoute}>
      {renderWorkspaceView()}
    </WorkspaceShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CareerOSApp />
    </AuthProvider>
  );
}
