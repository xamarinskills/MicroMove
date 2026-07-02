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

  const exercise = exerciseQuery.data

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

  // Primary media (illustration webp)
  const primaryMedia = exercise?.media?.find((m) => m.is_primary) ?? exercise?.media?.[0] ?? null

  // ── Timer helpers ──────────────────────────────────────────────────────────
  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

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
        setCurrentStep(Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1))
        return prev - 1
      })
    }, 1000)
  }, [totalSecs, secsPerStep, steps.length, clearTimer])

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

  const rewind10 = useCallback(() => {
    setTimeLeft((prev) => Math.min(prev + 10, totalSecs))
  }, [totalSecs])

  // ── Create session + session_exercises ────────────────────────────────────
  const startSessionMutation = useMutation({
    mutationFn: async () => {
      // Step 1: Create scheduled_sessions row
      const session = await api.post<{ id: string }>(ROUTES.SCHED.sessions, {
        exercise_id: exerciseId,
        status: 'in_progress',
      })

      // Step 2: INSERT session_exercises row (THE CRITICAL FIX)
      await api.post(ROUTES.SCHED.sessionExercises(session.id), {
        exercise_id: exerciseId,
        sort_order: 0,
        duration_sec: exercise?.duration_sec,
      })

      return session
    },
    onSuccess: (data) => {
      setSessionId(data.id)
      setTimeLeft(totalSecs)
      startTimer()
    },
  })

  // ── Complete session ───────────────────────────────────────────────────────
  const completeMutation = useMutation({
    mutationFn: async ({ mood }: { mood: number | null }) => {
      if (!sessionId) return null

      const result = await api.patch<{ xp_earned?: number }>(
        ROUTES.DASH.completeSession(sessionId),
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
      // Invalidate dashboard, progress, badges, and favourites caches
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['progress'] })
      qc.invalidateQueries({ queryKey: ['badges'] })
      qc.invalidateQueries({ queryKey: ['exercise-favourites'] })
    },
  })

  // ── Initiate flow ──────────────────────────────────────────────────────────
  const beginFlow = useCallback(() => {
    setPhase('mood_before')
  }, [])

  const submitMoodBefore = useCallback(
    (mood: number | null) => {
      setMoodBefore(mood)
      setPhase('readiness')
    },
    [],
  )

  const skipReadiness = useCallback(() => {
    // Jump straight to starting the session
    startSessionMutation.mutate()
  }, [startSessionMutation])

  const startExercise = useCallback(() => {
    startSessionMutation.mutate()
  }, [startSessionMutation])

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
  }
}
