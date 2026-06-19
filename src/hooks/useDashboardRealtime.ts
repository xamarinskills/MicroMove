// src/hooks/useDashboardRealtime.ts
// Subscribes to 4 Supabase Realtime channels that keep the dashboard live.
// Channels are only created AFTER the realtime config endpoint resolves (user_id needed).
// All channels are cleaned up when the component unmounts or user_id changes.

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { api, ROUTES } from '../lib/api'
import { inv } from '../lib/queryClient'
import { useAuthStore } from '../store/auth.store'

// ── Shape returned by GET /api/dashboard/realtime-config ─────────────────────
interface RealtimeConfig {
  user_id:    string
  enabled:    boolean
  channels:   string[]   // e.g. ['streak','sessions','badges','plan']
}

// ── Badge celebration overlay (toast-like, kept outside React tree) ───────────
let celebrationTimeout: ReturnType<typeof setTimeout> | null = null

function showBadgeCelebration() {
  // Remove existing overlay if re-triggered fast
  document.getElementById('badge-celebration')?.remove()
  if (celebrationTimeout) clearTimeout(celebrationTimeout)

  const el = document.createElement('div')
  el.id = 'badge-celebration'
  el.innerHTML = `
    <div style="
      position:fixed;top:24px;right:24px;z-index:9999;
      background:var(--card,#1a1d2e);border:1px solid var(--accent,#00d4aa);
      border-radius:16px;padding:18px 24px;display:flex;align-items:center;gap:14px;
      box-shadow:0 8px 32px rgba(0,0,0,.4);animation:slideInRight .4s cubic-bezier(.34,1.56,.64,1);
    ">
      <span style="font-size:2rem">🏅</span>
      <div>
        <div style="font-weight:700;color:var(--accent,#00d4aa);font-size:.95rem">New Badge Earned!</div>
        <div style="font-size:.8rem;color:var(--muted,#8891a4);margin-top:2px">Check your achievements</div>
      </div>
    </div>
  `
  document.body.appendChild(el)

  celebrationTimeout = setTimeout(() => {
    el.style.animation = 'fadeOut .3s ease forwards'
    setTimeout(() => el.remove(), 320)
  }, 4000)
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useDashboardRealtime() {
  const rtConfig = useQuery<RealtimeConfig>({
    queryKey:  ['rt-config'],
    queryFn:   () => api.get<RealtimeConfig>(ROUTES.DASH.realtimeConfig),
    staleTime: 5 * 60_000,   // Config rarely changes — cache for 5 min
    retry:     1,
  })

  useEffect(() => {
    // Wait for config — do nothing until it resolves
    if (!rtConfig.data?.enabled || !rtConfig.data?.user_id) return

    const { user_id } = rtConfig.data

    const channels = [
      // ── Streak updates → refetch dashboard KPIs ───────────────────────────
      supabase
        .channel(`streak-${user_id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'user_streaks', filter: `user_id=eq.${user_id}` },
          () => { inv.dashboard() }
        )
        .subscribe(),

      // ── Session status changes → update Today's Schedule + Next Break ─────
      supabase
        .channel(`sessions-${user_id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'scheduled_sessions', filter: `user_id=eq.${user_id}` },
          () => { inv.dashboard() }
        )
        .subscribe(),

      // ── New badge earned → invalidate badges + show celebration ──────────
      supabase
        .channel(`badges-${user_id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'user_badges', filter: `user_id=eq.${user_id}` },
          () => { inv.badges(); showBadgeCelebration() }
        )
        .subscribe(),

      // ── Plan upgrade/downgrade → re-hydrate auth + refresh dashboard ──────
      supabase
        .channel(`plan-${user_id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'subscriptions', filter: `user_id=eq.${user_id}` },
          () => { inv.dashboard(); useAuthStore.getState().refreshSession() }
        )
        .subscribe(),
    ]

    // Cleanup: unsubscribe all channels when user_id changes or component unmounts
    return () => {
      channels.forEach(c => supabase.removeChannel(c))
    }
  }, [rtConfig.data])   // Re-run only when config data changes (stable ref)
}
