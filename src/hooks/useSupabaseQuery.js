// src/hooks/useSupabaseQuery.js
// Generic data-fetching hook — wraps any async service function.

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * @param {Function} queryFn  - async function that returns data
 * @param {Array}    deps     - dependency array (re-runs when changed)
 */
export function useSupabaseQuery(queryFn, deps = []) {
    const [data,    setData]    = useState(null);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState(null);
    const abortRef = useRef(null);

    const execute = useCallback(async () => {
        abortRef.current?.abort();
        abortRef.current = new AbortController();
        setLoading(true);
        setError(null);
        try {
            const result = await queryFn();
            setData(result);
        } catch (err) {
            if (err.name !== 'AbortError') setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    }, deps); // eslint-disable-line

    useEffect(() => {
        execute();
        return () => abortRef.current?.abort();
    }, [execute]);

    return { data, loading, error, refetch: execute };
}
