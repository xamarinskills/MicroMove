// src/services/exerciseService.js
// Exercise Library — fetch published exercises, categories, and search/filter.

import { supabase } from '../lib/supabase';

/**
 * Fetch all published exercise categories (ordered by sort_order)
 */
export async function getCategories() {
    const { data, error } = await supabase
        .from('exercise_categories')
        .select('id, name, slug, icon, description, sort_order')
        .order('sort_order');
    if (error) throw error;
    return data;
}

/**
 * Fetch published exercises with optional filters.
 * @param {object} opts
 * @param {string}   [opts.categorySlug]  - filter by category slug
 * @param {string}   [opts.difficulty]    - 'beginner' | 'intermediate' | 'advanced' | 'all_levels'
 * @param {boolean}  [opts.featuredOnly]  - only featured exercises
 * @param {string}   [opts.search]        - search term (uses pg_trgm via ILIKE)
 * @param {string[]} [opts.equipment]     - array of required equipment (e.g. ['none'])
 * @param {number}   [opts.limit]         - max rows (default 50)
 * @param {number}   [opts.offset]        - for pagination (default 0)
 * @param {AbortSignal} [opts.signal]     - AbortController signal
 */
export async function getExercises(opts = {}) {
    const {
        categorySlug,
        difficulty,
        featuredOnly,
        search,
        equipment,
        limit = 50,
        offset = 0,
    } = opts;

    let query = supabase
        .from('exercises')
        .select(`
            id, slug, name, description, difficulty,
            duration_sec, reps_default, sets_default,
            muscle_groups, equipment, is_featured, metadata,
            exercise_categories ( id, name, slug, icon ),
            exercise_media ( url, type, is_primary )
        `, { count: 'exact' })
        .eq('is_published', true)
        .order('is_featured', { ascending: false })
        .order('name')
        .range(offset, offset + limit - 1);

    if (categorySlug) {
        // Join through exercise_categories
        query = query.eq('exercise_categories.slug', categorySlug);
    }
    if (difficulty)   query = query.eq('difficulty', difficulty);
    if (featuredOnly) query = query.eq('is_featured', true);
    if (search)       query = query.ilike('name', `%${search}%`);
    if (equipment?.length) {
        query = query.contains('equipment', equipment);
    }

    const { data, error, count } = await query;
    if (error) throw error;
    return { exercises: data, total: count };
}

/**
 * Fetch a single exercise by slug with full details.
 */
export async function getExerciseBySlug(slug) {
    const { data, error } = await supabase
        .from('exercises')
        .select(`
            *,
            exercise_categories ( id, name, slug, icon ),
            exercise_media ( url, type, is_primary, sort_order ),
            exercise_tags ( tags ( id, name, slug ) )
        `)
        .eq('slug', slug)
        .eq('is_published', true)
        .single();
    if (error) throw error;
    return data;
}

/**
 * Get all tags for the tag filter UI.
 */
export async function getTags() {
    const { data, error } = await supabase
        .from('tags')
        .select('id, name, slug')
        .order('name');
    if (error) throw error;
    return data;
}
