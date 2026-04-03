// src/services/progressService.js
// Progress tracking, sessions, goals, and dashboard summary.

import { supabase } from '../lib/supabase';

// ── SESSIONS ──────────────────────────────────────────────────────────────────

export async function getSessions(userId, { limit = 20, offset = 0, status } = {}) {
    let query = supabase
        .from('scheduled_sessions')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('scheduled_at', { ascending: false })
        .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);

    const { data, error, count } = await query;
    if (error) throw error;
    return { sessions: data, total: count };
}

export async function createSession(userId, session) {
    const { data, error } = await supabase
        .from('scheduled_sessions')
        .insert({ user_id: userId, ...session })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function completeSession(sessionId) {
    const { data, error } = await supabase
        .from('scheduled_sessions')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', sessionId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// ── PROGRESS LOGS (append-only) ───────────────────────────────────────────────

export async function logProgress(userId, entry) {
    const { data, error } = await supabase
        .from('progress_logs')
        .insert({ user_id: userId, ...entry })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function getProgressLogs(userId, { metric, limit = 100, from, to } = {}) {
    let query = supabase
        .from('progress_logs')
        .select('id, metric, value, unit, notes, recorded_at')
        .eq('user_id', userId)
        .order('recorded_at', { ascending: false })
        .limit(limit);

    if (metric) query = query.eq('metric', metric);
    if (from)   query = query.gte('recorded_at', from);
    if (to)     query = query.lte('recorded_at', to);

    const { data, error } = await query;
    if (error) throw error;
    return data;
}

// ── GOALS ─────────────────────────────────────────────────────────────────────

export async function getGoals(userId) {
    const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

export async function createGoal(userId, goal) {
    const { data, error } = await supabase
        .from('goals')
        .insert({ user_id: userId, ...goal })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function updateGoal(goalId, updates) {
    const { data, error } = await supabase
        .from('goals')
        .update(updates)
        .eq('id', goalId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// ── DASHBOARD SUMMARY ─────────────────────────────────────────────────────────

/**
 * Returns: { streak, totalSessions, totalPoints, recentSessions, activeGoals }
 */
export async function getDashboardSummary(userId) {
    const [streakRes, sessionsRes, goalsRes, badgesRes] = await Promise.all([
        supabase
            .from('user_streaks')
            .select('current_streak, longest_streak, total_sessions, total_points, last_active_date')
            .eq('user_id', userId)
            .single(),

        supabase
            .from('scheduled_sessions')
            .select('id, title, status, scheduled_at, completed_at, duration_min')
            .eq('user_id', userId)
            .order('scheduled_at', { ascending: false })
            .limit(5),

        supabase
            .from('goals')
            .select('id, title, metric, current_value, target_value, unit, status, target_date')
            .eq('user_id', userId)
            .eq('status', 'active'),

        supabase
            .from('user_badges')
            .select('earned_at, badges ( name, slug, icon_url, points )')
            .eq('user_id', userId)
            .order('earned_at', { ascending: false })
            .limit(3),
    ]);

    if (streakRes.error)   throw streakRes.error;
    if (sessionsRes.error) throw sessionsRes.error;
    if (goalsRes.error)    throw goalsRes.error;
    if (badgesRes.error)   throw badgesRes.error;

    return {
        streak:         streakRes.data,
        recentSessions: sessionsRes.data,
        activeGoals:    goalsRes.data,
        recentBadges:   badgesRes.data,
    };
}
