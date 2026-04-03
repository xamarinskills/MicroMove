// src/services/userService.js
// User profile, settings, streaks, badges, conditions, onboarding.

import { supabase } from '../lib/supabase';

// ── PROFILE ──────────────────────────────────────────────────────────────────

export async function getProfile(userId) {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
    if (error) throw error;
    return data;
}

export async function updateProfile(userId, updates) {
    const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// ── SETTINGS ─────────────────────────────────────────────────────────────────

export async function getSettings(userId) {
    const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('id', userId)
        .single();
    if (error) throw error;
    return data;
}

export async function updateSettings(userId, updates) {
    const { data, error } = await supabase
        .from('user_settings')
        .upsert({ id: userId, ...updates })
        .select()
        .single();
    if (error) throw error;
    return data;
}

// ── ONBOARDING ───────────────────────────────────────────────────────────────

export async function getOnboarding(userId) {
    const { data, error } = await supabase
        .from('user_onboarding')
        .select('*')
        .eq('id', userId)
        .single();
    if (error) throw error;
    return data;
}

export async function updateOnboarding(userId, updates) {
    const { data, error } = await supabase
        .from('user_onboarding')
        .upsert({ id: userId, ...updates })
        .select()
        .single();
    if (error) throw error;
    return data;
}

// ── STREAKS ───────────────────────────────────────────────────────────────────

export async function getStreak(userId) {
    const { data, error } = await supabase
        .from('user_streaks')
        .select('*')
        .eq('user_id', userId)
        .single();
    if (error) throw error;
    return data;
}

// ── BADGES ────────────────────────────────────────────────────────────────────

export async function getUserBadges(userId) {
    const { data, error } = await supabase
        .from('user_badges')
        .select(`
            earned_at, notified,
            badges ( id, name, slug, description, icon_url, category, points )
        `)
        .eq('user_id', userId)
        .order('earned_at', { ascending: false });
    if (error) throw error;
    return data;
}

export async function getAllBadges() {
    const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('category')
        .order('condition_value');
    if (error) throw error;
    return data;
}

// ── CONDITIONS ────────────────────────────────────────────────────────────────

export async function getAllConditions() {
    const { data, error } = await supabase
        .from('conditions')
        .select('*')
        .order('name');
    if (error) throw error;
    return data;
}

export async function getUserConditions(userId) {
    const { data, error } = await supabase
        .from('user_conditions')
        .select(`
            id, severity, onset_date, notes, is_active, created_at,
            conditions ( id, name, slug, description, body_region, icon )
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

export async function addUserCondition(userId, conditionId, extras = {}) {
    const { data, error } = await supabase
        .from('user_conditions')
        .upsert({
            user_id:      userId,
            condition_id: conditionId,
            is_active:    true,
            ...extras,
        })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function removeUserCondition(userConditionId) {
    const { error } = await supabase
        .from('user_conditions')
        .update({ is_active: false })
        .eq('id', userConditionId);
    if (error) throw error;
}
