// src/hooks/useExercises.js
// Reactive hook for the exercise library — handles loading, filtering, and pagination.

import { useState, useEffect, useRef, useCallback } from 'react';
import { getExercises, getCategories } from '../services/exerciseService';

/**
 * @param {object} filters - { categorySlug, difficulty, featuredOnly, search, equipment }
 */
export function useExercises(filters = {}) {
    const [exercises, setExercises] = useState([]);
    const [categories, setCategories] = useState([]);
    const [total,    setTotal]    = useState(0);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState(null);
    const abortRef = useRef(null);

    const fetchExercises = useCallback(async () => {
        // Cancel previous in-flight request
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        setLoading(true);
        setError(null);
        try {
            const [exResult, cats] = await Promise.all([
                getExercises({ ...filters, limit: 50 }),
                getCategories(),
            ]);
            setExercises(exResult.exercises || []);
            setTotal(exResult.total || 0);
            setCategories(cats || []);
        } catch (err) {
            if (err.name !== 'AbortError') setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [JSON.stringify(filters)]); // eslint-disable-line

    useEffect(() => {
        fetchExercises();
        return () => abortRef.current?.abort();
    }, [fetchExercises]);

    return { exercises, categories, total, loading, error, refetch: fetchExercises };
}
