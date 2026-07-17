// src/lib/queryClient.js
// Shared TanStack Query client — import `qc` everywhere instead of creating new instances.
// Also exports `inv` helpers for targeted cache invalidation after mutations.

import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { ApiError } from './api';
import { toast } from '../components/ToastProvider';

// ---------------------------------------------------------------------------
// QueryClient — one instance for the whole app
// ---------------------------------------------------------------------------

export const qc = new QueryClient({
  queryCache: new QueryCache({
    onError: (err) => {
      if (err instanceof ApiError) {
        if ([401, 403, 404].includes(err.status)) return;
        if (err.status === 429) {
          toast.error('Too many requests. Please wait.');
          return;
        }
      }
      toast.error(err.message || 'Failed to fetch data');
    }
  }),
  mutationCache: new MutationCache({
    onError: (err) => {
      if (err instanceof ApiError) {
        if ([401, 403, 404].includes(err.status)) return;
        if (err.status === 429) {
          toast.error('Too many requests. Please wait.');
          return;
        }
      }
      toast.error(err.message || 'An error occurred during the operation');
    }
  }),
  defaultOptions: {
    queries: {
      // Data is considered fresh for 30 s; avoids redundant background refetches.
      staleTime: 30_000,

      // Throw on error specifically to trigger Error Boundaries for 401
      throwOnError: (err) => err instanceof ApiError && err.status === 401,

      // Skip retrying on auth/not-found errors; retry once on transient failures.
      retry: (failureCount, err) => {
        if (err instanceof ApiError && [401, 403, 404, 429].includes(err.status)) {
          return false;
        }
        return failureCount < 1;
      },

      // Don't re-fetch just because the user switched browser tabs.
      refetchOnWindowFocus: false,
    },
  },
});

// ---------------------------------------------------------------------------
// Invalidation helpers — use these after mutations to refresh stale data
// ---------------------------------------------------------------------------

export const inv = {
  dashboard: () => qc.invalidateQueries({ queryKey: ['dashboard'] }),
  exercises: () => qc.invalidateQueries({ queryKey: ['exercises'] }),
  favourites: () => qc.invalidateQueries({ queryKey: ['exercise-favourites'] }),
  schedule: () => qc.invalidateQueries({ queryKey: ['schedule'] }),
  conditions: () => qc.invalidateQueries({ queryKey: ['conditions'] }),
  progress: () => qc.invalidateQueries({ queryKey: ['progress'] }),
  badges: () => qc.invalidateQueries({ queryKey: ['badges'] }),
  challenges: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  teams: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  settings: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  billing: () => qc.invalidateQueries({ queryKey: ['billing'] }),
  /** Call this after any exercise completion to refresh all affected sections. */
  allOnComplete: () => Promise.all([
    qc.invalidateQueries({ queryKey: ['dashboard'] }),
    qc.invalidateQueries({ queryKey: ['schedule'] }),
    qc.invalidateQueries({ queryKey: ['progress'] }),
    qc.invalidateQueries({ queryKey: ['badges'] }),
  ]),
};
