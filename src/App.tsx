import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { CareerBridgeProvider } from './app/CareerBridgeContext';
import { GuestOnlyRoute, ProtectedRoute } from './components/auth/RouteGuards';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { DashboardPage } from './pages/DashboardPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';
import { CareersPage } from './pages/CareersPage';
import { CareerComparePage } from './pages/CareerComparePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { SkillTwinPage } from './pages/SkillTwinPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { InterviewPage } from './pages/InterviewPage';
import { JobMatchPage } from './pages/JobMatchPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CareerBridgeProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />

              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestOnlyRoute>
                    <RegisterPage />
                  </GuestOnlyRoute>
                }
              />
              <Route path="/auth" element={<Navigate to="/login" replace />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="onboarding" element={<OnboardingPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="careers" element={<CareersPage />} />
                <Route path="career-compare" element={<CareerComparePage />} />
                <Route path="analysis" element={<AnalysisPage />} />
                <Route path="skill-twin" element={<SkillTwinPage />} />
                <Route path="roadmap" element={<RoadmapPage />} />
                <Route path="resources" element={<ResourcesPage />} />
                <Route path="assessments" element={<AssessmentsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="interview" element={<InterviewPage />} />
                <Route path="job-match" element={<JobMatchPage />} />
                <Route path="portfolio" element={<PortfolioPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CareerBridgeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
