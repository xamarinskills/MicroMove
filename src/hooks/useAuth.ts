// src/hooks/useAuth.ts
// Convenience hook that wraps useAuthStore with domain-level helpers.
// Use this in every page/component — never read useAuthStore directly.

import { useAuthStore } from '../store/auth.store'
import { supabase } from '../lib/supabase'
import { api, ROUTES } from '../lib/api'
import { PLAN_RANK, meetsPlan, type UserPlan } from '../types/api.types'

// ---------------------------------------------------------------------------
// Feature flags — maps feature names to the minimum required plan
// ---------------------------------------------------------------------------

type Feature =
  | 'weekly_stats'
  | 'health_score'
  | 'pain_charts'
  | 'pain_tracker'
  | 'ai_insights'
  | 'team'

const FEATURE_PLAN: Record<Feature, UserPlan> = {
  weekly_stats: 'basic',
  health_score: 'basic',
  pain_charts:  'basic_plus',
  pain_tracker: 'basic_plus',
  ai_insights:  'pro',
  team:         'team',
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuth() {
  const { user, isAuthenticated, isLoading } = useAuthStore()

  /**
   * True if the signed-in user's plan is >= `required`.
   */
  const userMeetsPlan = (required: UserPlan): boolean =>
    user ? meetsPlan(user.plan, required) : false

  /**
   * True if the signed-in user has access to the named feature.
   */
  const hasFeature = (feature: Feature): boolean =>
    userMeetsPlan(FEATURE_PLAN[feature])

  /**
   * Signs the user out of both the backend session and Supabase.
   * The Supabase onAuthStateChange listener in auth.store.ts handles
   * the store clearUser + redirect automatically.
   */
  const signOut = async (): Promise<void> => {
    try {
      // Notify backend (invalidates server-side session / refresh tokens)
      await api.post(ROUTES.AUTH.signout, {})
    } catch {
      // Backend unreachable — still complete the local sign-out
    } finally {
      await supabase.auth.signOut()
      // The SIGNED_OUT event in auth.store.ts clears the store & redirects
    }
  }

  return {
    user,
    isAuthenticated,
    isLoading,
    /** Plan-gating helper — e.g. meetsplan('pro') */
    meetsplan: userMeetsPlan,
    /** Feature-gating helper — e.g. hasFeature('ai_insights') */
    hasFeature,
    signOut,
    /** Raw PLAN_RANK map for sorting/comparing */
    PLAN_RANK,
  } as const
}
