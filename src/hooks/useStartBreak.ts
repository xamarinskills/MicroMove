import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import { slugifyExerciseName } from '../utils/slugify';

/**
 * Shared hook that starts a break session and navigates to ExercisePlayer.
 *
 * Usage:
 *   const startBreak = useStartBreak();
 *   startBreak(session, { autostart: true });
 *
 * - Resolves the exercise slug from the session object
 * - PATCHes the session status to in_progress in the background (fire-and-forget)
 * - Navigates to /exercise/:slug/start
 * - Adds ?autostart=true when autostart is true (skips idle screen)
 * - Falls back to /schedule if no slug can be resolved
 */
export function useStartBreak() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { mutate: patchSessionStart } = useMutation({
    mutationFn: (id: string) => api.patch(ROUTES.DASH.startSession(id), {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return useCallback(
    (session?: any, options?: { autostart?: boolean }) => {
      const autostart = options?.autostart ?? false;

      // No session at all — go to schedule
      if (!session) {
        navigate('/schedule');
        return;
      }

      // Resolve slug — prefer explicit slug field, then slugify the name only if name is non-empty
      const exerciseName =
        session?.exercise ?? session?.title ?? session?.exercise_name ?? session?.name ?? '';
      const rawSlug = session?.exercise_slug ?? session?.slug;
      const slug = rawSlug ?? (exerciseName ? slugifyExerciseName(exerciseName) : null);

      // PATCH session to in_progress in background (non-blocking)
      if (session?.id) {
        patchSessionStart(session.id);
      }

      if (slug) {
        const params = autostart ? '?autostart=true' : '';
        navigate(`/exercise/${slug}/start${params}`);
      } else {
        // No slug could be resolved — fall back to schedule page
        navigate('/schedule');
      }
    },
    [navigate, patchSessionStart],
  );
}
