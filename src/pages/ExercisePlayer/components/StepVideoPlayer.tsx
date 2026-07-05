import React, { useEffect, useRef, useState } from 'react'
import type { ExerciseMedia } from '../../../hooks/useExercises'

interface StepVideoPlayerProps {
  /** Ordered array of video rows — one per exercise step */
  stepVideos:   ExerciseMedia[]
  /** 0-based index of the current step */
  currentStep:  number
  /** Whether the exercise timer is running (controls autoplay) */
  isRunning:    boolean
  /** Fallback illustration src (shown when no video for this step) */
  fallbackSrc?: string
  /** Optional CSS class for the host element */
  className?:   string
}

/**
 * StepVideoPlayer
 *
 * Renders the exercise video that corresponds to the currently active step.
 * When `isRunning` is true the video plays; when paused/complete it freezes.
 * Steps transition with a 200ms opacity crossfade to prevent flicker.
 *
 * Design decisions:
 * - Uses two <video> elements swapped with opacity so there is no blank
 *   frame during the step change (the old step fades out while the new one
 *   fades in underneath).
 * - muted + playsInline for autoplay policy compliance.
 * - loop per-step — when a short clip ends it loops until the timer advances.
 */
export function StepVideoPlayer({
  stepVideos,
  currentStep,
  isRunning,
  fallbackSrc,
  className = '',
}: StepVideoPlayerProps) {
  const videoRef    = useRef<HTMLVideoElement>(null)
  const prevRef     = useRef<HTMLVideoElement>(null)
  const [fading, setFading]       = useState(false)
  const prevStepRef = useRef<number>(-1)

  // Derive the URL for the current step (stepVideos is 0-indexed by step_order - 1)
  const getVideoUrl = (idx: number): string | null => {
    // Try exact metadata.step_order match first
    const byOrder = stepVideos.find(v => (v.metadata?.step_order ?? -1) === idx + 1)
    if (byOrder) return byOrder.url
    // Fallback: positional array access
    return stepVideos[idx]?.url ?? null
  }

  const currentUrl = getVideoUrl(currentStep)
  const [activeSrc, setActiveSrc] = useState(currentUrl ?? fallbackSrc ?? '')

  // When the step changes: swap the sources with a crossfade
  useEffect(() => {
    if (prevStepRef.current === currentStep) return
    const newUrl = getVideoUrl(currentStep) ?? fallbackSrc ?? ''
    if (newUrl === activeSrc) {
      prevStepRef.current = currentStep
      return
    }

    // Copy current video into the "prev" slot for the fade-out
    if (prevRef.current && videoRef.current) {
      prevRef.current.src    = activeSrc
      prevRef.current.style.opacity = '1'
    }

    setFading(true)
    setActiveSrc(newUrl)
    prevStepRef.current = currentStep

    const t = setTimeout(() => {
      setFading(false)
      if (prevRef.current) prevRef.current.style.opacity = '0'
    }, 220)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep])

  // Play / pause control driven by isRunning
  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    if (isRunning) {
      vid.play().catch(() => {
        // Autoplay blocked — leave as paused; user can tap play on the control bar
      })
    } else {
      vid.pause()
    }
  }, [isRunning, activeSrc])

  // If there is no video at all, render the static illustration
  if (!currentUrl && !fallbackSrc) return null

  if (!currentUrl) {
    return (
      <img
        src={fallbackSrc}
        alt="Exercise illustration"
        className={`ep-step-video ep-step-video--fallback ${className}`}
      />
    )
  }

  return (
    <div className={`ep-step-video-wrap ${className}`} aria-label={`Step ${currentStep + 1} video`}>
      {/* Previous step video — fades out */}
      <video
        ref={prevRef}
        className="ep-step-video ep-step-video--prev"
        muted
        playsInline
        aria-hidden="true"
        style={{ opacity: 0, transition: 'opacity 0.22s ease' }}
      />

      {/* Active step video — fades in */}
      <video
        ref={videoRef}
        key={activeSrc}
        src={activeSrc}
        className={`ep-step-video ep-step-video--active${fading ? ' fading' : ''}`}
        muted
        playsInline
        loop
        preload="auto"
        style={{ opacity: fading ? 0 : 1, transition: 'opacity 0.22s ease' }}
      />

      {/* Step badge overlay */}
      <div className="ep-step-video-badge" aria-hidden="true">
        Step {currentStep + 1}
      </div>
    </div>
  )
}
