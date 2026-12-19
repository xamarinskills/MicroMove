import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from './store/auth.store';
import { api } from './lib/api';
import GlobalEffects from './components/effects/GlobalEffects';
import Cursor from './components/Cursor';

import ScrollToTop from './components/common/ScrollToTop';

// Layouts
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary, { withErrorBoundary } from './components/ErrorBoundary';
import TeamsBreakToast from './components/common/TeamsBreakToast';

// ── Landing Page ────────────────────────────────────────────────────────────
import LandingPage from './pages/LandingPage';

// ── Auth Pages ──────────────────────────────────────────────────────────────
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import VerifyEmail from './pages/Auth/VerifyEmail';
import AuthCallback from './pages/Auth/AuthCallback';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';

// ── Protected Pages ─────────────────────────────────────────────────────────
import Dashboard from './pages/Dashboard/Dashboard';
import Challenges from './pages/Challenges/Challenges';
import TeamAdmin from './pages/TeamAdmin/TeamAdmin';
import TeamSetupPage from './pages/TeamAdmin/TeamSetupPage';
import Settings from './pages/Settings/Settings';
import Notifications from './pages/Notifications/Notifications';
import Onboarding from './pages/Onboarding/Onboarding';
import Badges from './pages/Badges/Badges';
import Schedule from './pages/Schedule/Schedule';
import PainConditions from './pages/PainConditions/PainConditions';
import ExerciseLibrary from './pages/ExerciseLibrary/ExerciseLibraryV2/ExerciseLibraryV2';
import ProgressPage from './pages/Progress/ProgressPage';
import Pricing from './pages/Pricing/Pricing';
import BillingSuccess from './pages/BillingSuccess/BillingSuccess';
import ExercisePlayer from './pages/ExercisePlayer/ExercisePlayer';
import ProfilePage from './pages/Profile/ProfilePage';

// ── Placeholder for unimplemented pages ────────────────────────────────────
const Placeholder = ({ name }: { name: string }) => (
  <div style={{ padding: '40px', color: 'white', fontSize: '1.5rem', opacity: 0.6 }}>
    {name} — coming soon
  </div>
);


// ── Error Boundary wrappers ─────────────────────────────────────────────────
const EBDashboard       = withErrorBoundary(Dashboard);
const EBExercises       = withErrorBoundary(ExerciseLibrary);
const EBSchedule        = withErrorBoundary(Schedule);
const EBConditions      = withErrorBoundary(PainConditions);
const EBProgress        = withErrorBoundary(ProgressPage);
const EBBadges          = withErrorBoundary(Badges);
const EBChallenges      = withErrorBoundary(Challenges);
const EBTeamAdmin       = withErrorBoundary(TeamAdmin);
const EBTeamSetup       = withErrorBoundary(TeamSetupPage);
const EBSettings        = withErrorBoundary(Settings);
const EBNotifications   = withErrorBoundary(Notifications);
const EBOnboarding      = withErrorBoundary(Onboarding);
const EBExercisePlayer  = withErrorBoundary(ExercisePlayer);
const EBProfile         = withErrorBoundary(ProfilePage);

export default function App() {
  const { user } = useAuthStore();
  const isAuthenticated = !!user;

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<any>('/api/settings'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const customCursorEnabled = !isAuthenticated || settings?.accessibility?.custom_cursor !== false;

  return (
    <>
      <Cursor enabled={customCursorEnabled} />
      <ScrollToTop />
      <GlobalEffects />
      {isAuthenticated && (
        <ErrorBoundary fallback={null}>
          <TeamsBreakToast />
        </ErrorBoundary>
      )}
      <Routes>
        {/* Root — show Landing for guests, redirect authenticated users to dashboard */}
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />}
        />

        {/* ── Public Routes ── */}
        <Route path="/landing"                  element={<LandingPage />} />
        <Route path="/login"                    element={<Login />} />
        <Route path="/signup"                   element={<Signup />} />

        {/* Email confirmation magic-link redirect from Supabase (token_hash in URL) */}
        <Route path="/auth/verify-email"        element={<AuthCallback />} />
        <Route path="/auth/callback"            element={<AuthCallback />} />

        {/* Manual OTP entry (resend flow / fallback) */}
        <Route path="/verify-email"             element={<VerifyEmail />} />

        <Route path="/auth/forgot-password"     element={<ForgotPassword />} />
        <Route path="/auth/reset-password"      element={<ResetPassword />} />
        <Route path="/pricing"                  element={<Pricing />} />
        <Route path="/billing/success"           element={<BillingSuccess />} />

        {/* ── Auth-required, no AppLayout (full-screen immersive routes) ── */}
        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<EBOnboarding />} />
          {/* Exercise Player — full-screen immersive */}
          <Route path="/exercise/:id/start" element={<EBExercisePlayer />} />
        </Route>

        {/* ── Protected + AppLayout ── */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard"       element={<EBDashboard />} />
            <Route path="/exercises"       element={<EBExercises />} />
            <Route path="/schedule"        element={<EBSchedule />} />
            <Route path="/pain-conditions" element={<EBConditions />} />
            <Route path="/progress"        element={<EBProgress />} />
            <Route path="/badges"          element={<EBBadges />} />
            <Route path="/challenges"      element={<EBChallenges />} />
            <Route path="/settings"        element={<EBSettings />} />
            <Route path="/notifications"   element={<EBNotifications />} />
            <Route path="/team"            element={<EBTeamAdmin />} />
            <Route path="/team/setup"      element={<EBTeamSetup />} />
            <Route path="/profile"         element={<EBProfile />} />
          </Route>
        </Route>

        {/* ── Catch-all ── */}
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />} />
      </Routes>
    </>
  );
}
