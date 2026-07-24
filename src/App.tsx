import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from './store/auth.store';
import GlobalEffects from './components/effects/GlobalEffects';

// Layouts
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary, { withErrorBoundary } from './components/ErrorBoundary';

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
import Settings from './pages/Settings/Settings';
import Notifications from './pages/Notifications/Notifications';
import Onboarding from './pages/Onboarding/Onboarding';
import Badges from './pages/Badges/Badges';
import Schedule from './pages/Schedule/Schedule';
import PainConditions from './pages/PainConditions/PainConditions';
import ExerciseLibrary from './pages/ExerciseLibrary/ExerciseLibraryV2/ExerciseLibraryV2';
import ProgressPage from './pages/Progress/ProgressPage';
import Pricing from './pages/Pricing/Pricing';
import ExercisePlayer from './pages/ExercisePlayer/ExercisePlayer';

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
const EBSettings        = withErrorBoundary(Settings);
const EBNotifications   = withErrorBoundary(Notifications);
const EBOnboarding      = withErrorBoundary(Onboarding);
const EBExercisePlayer  = withErrorBoundary(ExercisePlayer);

export default function App() {
  const { user } = useAuthStore();
  const isAuthenticated = !!user;
  const location = useLocation();

  const pageVariants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.18, ease: 'easeOut' } },
    exit:    { opacity: 0, y: -6, transition: { duration: 0.12, ease: 'easeIn' } },
  };

  return (
    <>
      <GlobalEffects />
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

        {/* ── Onboarding (auth required, no AppLayout) ── */}
        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<EBOnboarding />} />
          {/* Exercise Player — full-screen immersive (no AppLayout sidebar) */}
          <Route path="/exercise/:id/start" element={<EBExercisePlayer />} />
        </Route>

        {/* ── Protected + AppLayout ── */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                style={{ width: '100%', height: '100%' }}
              >
                <Routes location={location}>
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
                </Routes>
              </motion.div>
            </AnimatePresence>
          </Route>
        </Route>

        {/* ── Catch-all ── */}
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />} />
      </Routes>
    </>
  );
}
