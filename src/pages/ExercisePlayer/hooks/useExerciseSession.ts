import React, { useState, useCallback, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ROUTES } from '../../../lib/api'
import type { Exercise } from '../../../hooks/useExercises'

// ── Session Lifecycle States ──────────────────────────────────────────────────

export type SessionPhase =
  | 'idle'          // page loaded, not started
  | 'mood_before'   // showing pre-exercise mood picker
  | 'readiness'     // MediaPipe AI readiness check
  | 'playing'       // exercise timer is running
  | 'paused'        // timer paused
  | 'complete'      // exercise done, showing completion screen
  | 'summary'       // session summary (redirect target)

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useExerciseSession(exerciseId: string | null) {
  const qc = useQueryClient()

  // ── Phase state ────────────────────────────────────────────────────────────
  const [phase, setPhase] = useState<SessionPhase>('idle')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [moodBefore, setMoodBefore] = useState<number | null>(null)
  const [moodAfter, setMoodAfter] = useState<number | null>(null)
  const [xpEarned, setXpEarned] = useState<number>(0)

  // ── Timer state ────────────────────────────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState<number>(0)
  const [isRunning, setIsRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Fetch full exercise detail ─────────────────────────────────────────────
  const exerciseQuery = useQuery<Exercise>({
    queryKey: ['exercise-detail', exerciseId],
    queryFn: () => api.get<Exercise>(ROUTES.EX.detail(exerciseId!)),
    enabled: !!exerciseId,
    staleTime: 5 * 60_000,
  })

  const settingsQuery = useQuery<any>({
    queryKey: ['settings'],
    queryFn: () => api.get('/api/settings'),
    staleTime: 5 * 60_000,
  })

  const exercise = exerciseQuery.data
  const settings = settingsQuery.data

  // Derive the ordered steps array from steps_json (preferred) or legacy instructions
  const steps = React.useMemo(() => {
    return exercise?.steps_json?.length
      ? [...exercise.steps_json].sort((a, b) => a.order - b.order)
      : (exercise?.instructions ?? '')
        .split('\n')
        .filter(Boolean)
        .map((text, i) => ({ text, order: i + 1 }))
  }, [exercise])

  const totalSecs = exercise?.duration_sec ?? 90
  const secsPerStep = steps.length > 0 ? Math.floor(totalSecs / steps.length) : totalSecs

  // Primary media (illustration webp / thumbnail)
  const primaryMedia = exercise?.media?.find((m) => m.is_primary) ?? exercise?.media?.[0] ?? null

  // Task 3.4: Step videos — one ExerciseMedia row per step, ordered by metadata.step_order
  const stepVideos = React.useMemo(() => {
    return (exercise?.media ?? [])
      .filter(m => m.type === 'video' && m.metadata?.step_order != null)
      .sort((a, b) => (a.metadata!.step_order ?? 0) - (b.metadata!.step_order ?? 0))
  }, [exercise])

  const stepImages = React.useMemo(() => {
    return (exercise?.media ?? [])
      .filter(m => m.type === 'image' && m.metadata?.step_order != null)
      .sort((a, b) => (a.metadata!.step_order ?? 0) - (b.metadata!.step_order ?? 0))
  }, [exercise])

  const hasStepVideos = stepVideos.length > 0

  // S12: Build cumulative step-time boundaries to support per-step durations.
  // When steps_json carries duration_sec the timer uses real boundaries;
  // otherwise falls back to an even split — no migration needed (JSONB).
  const stepBoundaries = React.useMemo(() => {
    if (steps.length === 0) return []
    const hasPerStepDuration = steps.some(s => (s as any).duration_sec != null)
    if (!hasPerStepDuration) {
      // Even split — identical to old behaviour
      const sps = Math.floor(totalSecs / steps.length)
      return steps.map((_, i) => (i + 1) * sps)
    }
    const boundaries: number[] = []
    let acc = 0
    for (const step of steps) {
      acc += (step as any).duration_sec ?? Math.floor(totalSecs / steps.length)
      boundaries.push(acc)
    }
    return boundaries
  }, [steps, totalSecs])

  // ── Timer helpers ──────────────────────────────────────────────────────────
  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // Reset session state when navigating to a new exercise ID
  React.useEffect(() => {
    clearTimer()
    setPhase('idle')
    setSessionId(null)
    setMoodBefore(null)
    setMoodAfter(null)
    setXpEarned(0)
    setTimeLeft(0)
    setIsRunning(false)
    setCurrentStep(0)
  }, [exerciseId, clearTimer])

  const startTimer = useCallback(() => {
    if (intervalRef.current) return
    setIsRunning(true)
    setPhase('playing')
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          intervalRef.current = null
          setIsRunning(false)
          setPhase('complete')
          return 0
        }
        const elapsed = totalSecs - (prev - 1)
        // S12: derive step from cumulative boundaries (supports per-step durations)
        const stepIdx = stepBoundaries.length > 0
          ? stepBoundaries.findIndex(b => elapsed < b)
          : Math.floor(elapsed / secsPerStep)
        const computedStep = stepIdx < 0 ? steps.length - 1 : Math.min(stepIdx, steps.length - 1)
        setCurrentStep(computedStep)
        return prev - 1
      })
    }, 1000)
  }, [totalSecs, secsPerStep, steps.length, stepBoundaries, clearTimer])

  const pauseTimer = useCallback(() => {
    clearTimer()
    setIsRunning(false)
    setPhase('paused')
  }, [clearTimer])

  const skipToComplete = useCallback(() => {
    clearTimer()
    setIsRunning(false)
    setTimeLeft(0)
    setPhase('complete')
  }, [clearTimer])

  // S3 fix: also recalculate currentStep so card, video, and voice cue stay in sync
  const rewind10 = useCallback(() => {
    setTimeLeft((prev) => {
      const next = Math.min(prev + 10, totalSecs)
      const elapsed = totalSecs - next
      setCurrentStep(Math.max(0, Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1)))
      return next
    })
  }, [totalSecs, secsPerStep, steps.length])

  // S6: Per-step navigation — jump directly to any step index
  const goToStep = useCallback((stepIndex: number) => {
    const clipped = Math.max(0, Math.min(stepIndex, steps.length - 1))
    // Clamp minimum so jumping to last step never produces timeLeft=0
    const newTimeLeft = Math.max(totalSecs - clipped * secsPerStep, Math.max(secsPerStep, 1))
    setTimeLeft(newTimeLeft)
    setCurrentStep(clipped)
  }, [totalSecs, secsPerStep, steps.length])

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = Math.min(prev + 1, steps.length - 1)
      // Clamp to at least secsPerStep so the last step never resolves to timeLeft=0
      const newTimeLeft = Math.max(totalSecs - next * secsPerStep, Math.max(secsPerStep, 1))
      setTimeLeft(newTimeLeft)
      return next
    })
  }, [totalSecs, secsPerStep, steps.length])

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = Math.max(prev - 1, 0)
      const newTimeLeft = Math.max(totalSecs - next * secsPerStep, Math.max(secsPerStep, 1))
      setTimeLeft(newTimeLeft)
      return next
    })
  }, [totalSecs, secsPerStep])

  // ── Create session + session_exercises ────────────────────────────────────
  // S1: startExercise is now optimistic — the timer starts immediately and the
  // API call fires in the background. onSuccess only records the sessionId.
  // ── Create session + session_exercises ────────────────────────────────────
  // S1: startExercise is now optimistic — the timer starts immediately and the
  // API call fires in the background. onSuccess only records the sessionId.
  // onError shows a non-blocking toast (handled in ExercisePlayer.tsx).
  const startSessionMutation = useMutation({
    mutationFn: async () => {
      const targetExerciseId = exercise?.id || exerciseId
      if (!targetExerciseId) {
        throw new Error('No exercise selected')
      }

      // Parallelise both POSTs: create session row first, then session_exercises
      const session = await api.post<{ id: string }>(ROUTES.SCHED.sessions, {
        exercise_id: targetExerciseId,
        status: 'in_progress',
      })

      // Fire session_exercises insert without blocking the timer
      await api.post(ROUTES.SCHED.sessionExercises(session.id), {
        exercise_id: targetExerciseId,
        sort_order: 0,
        duration_sec: exercise?.duration_sec,
      })

      return session
    },
    onSuccess: (data) => {
      // Timer is already running — just record the sessionId for the completion PATCH
      setSessionId(data.id)
    },
    // onError is intentionally not handled here; ExercisePlayer.tsx reads
    // startError and renders a toast while letting the timer continue running.
  })

  // ── Complete session ───────────────────────────────────────────────────────
  const completeMutation = useMutation({
    mutationFn: async ({ mood }: { mood: number | null }) => {
      let activeSessionId = sessionId

      // Fallback: If sessionId is not set yet (e.g. initial start mutation failed or timed out),
      // create the session on-the-fly using the resolved exercise UUID
      if (!activeSessionId) {
        const targetExerciseId = exercise?.id || exerciseId
        if (targetExerciseId) {
          try {
            const created = await api.post<{ id: string }>(ROUTES.SCHED.sessions, {
              exercise_id: targetExerciseId,
              status: 'in_progress',
            })
            activeSessionId = created.id
            setSessionId(created.id)
          } catch (err: any) {
            console.warn('Failed to create fallback session before completion', err)
          }
        }
      }

      if (!activeSessionId) {
        throw new Error('Could not create or locate an active session to save. Please try again.')
      }

      const result = await api.patch<{ xp_earned?: number }>(
        ROUTES.DASH.completeSession(activeSessionId),
        {
          completed_at: new Date().toISOString(),
          mood_after: mood,
        },
      )
      return result
    },
    onSuccess: (data) => {
      setXpEarned(data?.xp_earned ?? 25)
      setPhase('summary')
      // Log break completion to focus_sessions to keep Focus Score synced
      api.post(ROUTES.DASH.focusLogBreak, { status: 'completed' }).catch(() => {})
      // Invalidate all dashboard-related caches so the UI reflects immediately
      // without waiting for their individual staleTime to expire
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['schedule'] })
      qc.invalidateQueries({ queryKey: ['progress'] })
      qc.invalidateQueries({ queryKey: ['badges'] })
      qc.invalidateQueries({ queryKey: ['exercise-favourites'] })
      qc.invalidateQueries({ queryKey: ['missions-today'] })
      qc.invalidateQueries({ queryKey: ['streak-calendar'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'focus-today'] })
    },
  })

  // S1: Optimistic start — set timer and phase immediately, then fire API
  const startExercise = useCallback(() => {
    setTimeLeft(totalSecs)
    setCurrentStep(0)
    startTimer()                      // begins the countdown immediately
    startSessionMutation.mutate()     // session creation fires in background
  }, [totalSecs, startTimer, startSessionMutation])

  // ── Initiate flow ──────────────────────────────────────────────────────────
  // S5: Skip the blocking mood_before phase — mood is now captured inline on
  // the readiness screen as an optional, non-blocking emoji row.
  const beginFlow = useCallback(() => {
    if (settings?.exercises?.always_skip_readiness) {
      startExercise()
    } else {
      setPhase('readiness')
    }
  }, [settings, startExercise])

  const submitMoodBefore = useCallback(
    (mood: number | null) => {
      setMoodBefore(mood)
      if (settings?.exercises?.always_skip_readiness) {
        startExercise()
      } else {
        setPhase('readiness')
      }
    },
    [settings, startExercise],
  )

  const skipReadiness = useCallback(() => {
    // Jump straight to starting the session
    startExercise()
  }, [startExercise])

  const finishExercise = useCallback(
    (mood: number | null) => {
      setMoodAfter(mood)
      completeMutation.mutate({ mood })
    },
    [completeMutation],
  )

  return {
    // Data
    exercise,
    isLoading: exerciseQuery.isLoading,
    isError: exerciseQuery.isError,
    steps,
    primaryMedia,
    totalSecs,
    secsPerStep,

    // Task 3.4: step video & image data
    stepVideos,
    stepImages,
    hasStepVideos,

    // Phase
    phase,
    setPhase,

    // Timer
    timeLeft,
    isRunning,
    currentStep,
    startTimer,
    pauseTimer,
    skipToComplete,
    rewind10,

    // S6: Step navigation
    goToStep,
    nextStep,
    prevStep,

    // Session
    sessionId,
    moodBefore,
    moodAfter,
    xpEarned,

    // Actions
    beginFlow,
    submitMoodBefore,
    skipReadiness,
    startExercise,
    finishExercise,

    // Mutation state
    isStarting: startSessionMutation.isPending,
    isCompleting: completeMutation.isPending,
    startError: startSessionMutation.error,
    completeError: completeMutation.error,
  }
}
