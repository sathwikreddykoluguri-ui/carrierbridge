import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useCareerBridge } from '../../app/CareerBridgeContext';
import { Button, Panel } from '../ui/primitives';

const FullScreenLoader: React.FC<{ label: string }> = ({ label }) => (
  <div className="min-h-screen bg-[#070B18] text-slate-100 flex flex-col items-center justify-center gap-4 px-4">
    <Loader2 className="h-7 w-7 text-cyan-300 animate-spin" />
    <p className="text-sm text-slate-400">{label}</p>
  </div>
);

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const { workspaceLoading, workspaceError, retryLoadWorkspace } = useCareerBridge();
  const location = useLocation();

  if (!authReady) {
    return <FullScreenLoader label="Checking your CareerBridge session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (workspaceLoading) {
    return <FullScreenLoader label="Loading your personal workspace..." />;
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-[#070B18] text-slate-100 flex items-center justify-center px-5">
        <Panel className="max-w-md w-full p-7 text-center space-y-4">
          <h1 className="font-display text-xl font-semibold text-white">Workspace temporarily unavailable</h1>
          <p className="text-sm text-slate-400 leading-relaxed">{workspaceError}</p>
          <Button onClick={retryLoadWorkspace} className="mx-auto">
            <RefreshCw className="h-4 w-4" />
            Retry loading workspace
          </Button>
        </Panel>
      </div>
    );
  }

  return <>{children}</>;
};

export const GuestOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const { state, workspaceLoading } = useCareerBridge();
  const location = useLocation();

  if (!authReady || (user && workspaceLoading)) {
    return <FullScreenLoader label="Loading CareerBridge..." />;
  }

  if (user) {
    const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
    const intendedPath =
      fromState?.pathname && fromState.pathname.startsWith('/app')
        ? `${fromState.pathname}${fromState.search || ''}`
        : null;
    const fallback = state.profile.onboardingCompleted ? '/app/dashboard' : '/app/onboarding';
    return <Navigate to={intendedPath || fallback} replace />;
  }

  return <>{children}</>;
};
