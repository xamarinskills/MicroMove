// src/components/ProtectedRoute.tsx
// Route guard for all authenticated pages.
// Usage in App.jsx:
//   <Route element={<ProtectedRoute />}>
//     <Route path="/dashboard" element={<Dashboard />} />
//   </Route>
//
// With plan gating:
//   <Route element={<ProtectedRoute requiredPlan="pro" />}>
//     <Route path="/ai-coach" element={<AiCoach />} />
//   </Route>

import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth.store'
import { meetsPlan, type UserPlan } from '../types/api.types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProtectedRouteProps {
  /** If set, the user must be on this plan or higher. */
  requiredPlan?: UserPlan
}

// ---------------------------------------------------------------------------
// Loading spinner
// ---------------------------------------------------------------------------

function FullPageSpinner() {
  return (
    <div
      style={{
        position:       'fixed',
        inset:          0,
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        background:     'var(--color-bg, #0a0a0f)',
        gap:            '1.5rem',
        zIndex:         9999,
      }}
    >
      {/* MicroMove wordmark */}
      <span
        style={{
          fontSize:   '1.5rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          color:      'var(--color-primary, #00d4aa)',
        }}
      >
        MicroMove
      </span>

      {/* Animated ring */}
      <span
        style={{
          width:        '2.5rem',
          height:       '2.5rem',
          border:       '3px solid rgba(0,212,170,0.2)',
          borderTopColor: 'var(--color-primary, #00d4aa)',
          borderRadius: '50%',
          animation:    'mm-spin 0.75s linear infinite',
          display:      'block',
        }}
      />

      {/* Keyframe injected inline — avoids needing a CSS file dependency */}
      <style>{`
        @keyframes mm-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Upgrade banner (shown when plan is insufficient)
// ---------------------------------------------------------------------------

interface UpgradeBannerProps {
  required: UserPlan
}

function UpgradeBanner({ required }: UpgradeBannerProps) {
  const planLabel: Record<UserPlan, string> = {
    free:  'Free',
    basic: 'Basic',
    basic_plus: 'Basic+',
    pro:   'Pro',
    team:  'Team',
  }

  return (
    <div
      style={{
        position:       'fixed',
        inset:          0,
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        background:     'var(--color-bg, #0a0a0f)',
        gap:            '1rem',
        padding:        '2rem',
        textAlign:      'center',
      }}
    >
      <span style={{ fontSize: '3rem' }}>🔒</span>
      <h2
        style={{
          fontSize:   '1.5rem',
          fontWeight: 700,
          color:      'var(--color-text, #e8e8f0)',
          margin:     0,
        }}
      >
        {planLabel[required]} plan required
      </h2>
      <p style={{ color: 'var(--color-muted, #888)', maxWidth: '28rem', margin: 0 }}>
        Upgrade to <strong>{planLabel[required]}</strong> to unlock this feature and get
        the most out of MicroMove.
      </p>
      <a
        href="/settings?tab=billing"
        style={{
          marginTop:      '0.5rem',
          display:        'inline-block',
          padding:        '0.75rem 2rem',
          background:     'var(--color-primary, #00d4aa)',
          color:          '#000',
          fontWeight:     700,
          borderRadius:   '0.5rem',
          textDecoration: 'none',
          fontSize:       '0.95rem',
          letterSpacing:  '0.02em',
        }}
      >
        Upgrade now
      </a>
      <a
        href="/dashboard"
        style={{
          color:          'var(--color-muted, #888)',
          fontSize:       '0.85rem',
          textDecoration: 'none',
        }}
      >
        ← Back to dashboard
      </a>
    </div>
  )
}

// ---------------------------------------------------------------------------
// ProtectedRoute
// ---------------------------------------------------------------------------

export default function ProtectedRoute({ requiredPlan }: ProtectedRouteProps) {
  const { isLoading, isAuthenticated, user } = useAuthStore()

  // 1. While session is being hydrated — show spinner
  if (isLoading) {
    return <FullPageSpinner />
  }

  // 2. Not authenticated — redirect to login, preserve intended destination
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // 3. Plan check — show upgrade wall if plan is insufficient
  if (requiredPlan && user && !meetsPlan(user.plan, requiredPlan)) {
    return <UpgradeBanner required={requiredPlan} />
  }

  // 4. All checks pass — render the nested route
  return <Outlet />
}
