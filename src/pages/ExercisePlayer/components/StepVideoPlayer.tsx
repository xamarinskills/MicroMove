import React, { useEffect, useRef, useState } from 'react'
import type { ExerciseMedia } from '../../../hooks/useExercises'
import { preloadAndDecodeImage } from '../lib/imagePreloader'

interface StepVideoPlayerProps {
  /** Ordered array of video rows — one per exercise step */
  stepVideos:   ExerciseMedia[]
  /** 0-based index of the current step */
  currentStep:  number
  /** Whether the exercise timer is running (controls autoplay) */
  isRunning:    boolean
  /** Fallback illustration or step image src (shown when no video for this step) */
  fallbackSrc?: string
  /** Main exercise thumbnail (shown when step video and step image are both missing or fail) */
  mainThumbnail?: string
  /** Optional CSS class for the host element */
  className?:   string
}

/**
 * StepVideoPlayer
 *
 * Renders the exercise video or step image that corresponds to the currently active step.
 * When `isRunning` is true the video plays; when paused/complete it freezes.
 * Steps transition smoothly when the active step changes.
 *
 * Fallback Chain for each step:
 * 1. Step Video (`stepVideos` matching current step)
 * 2. Step Image (`fallbackSrc`)
 * 3. Main Exercise Thumbnail (`mainThumbnail`)
 */
export function StepVideoPlayer({
  stepVideos,
  currentStep,
  isRunning,
  fallbackSrc,
  mainThumbnail,
  className = '',
}: StepVideoPlayerProps) {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const prevRef   = useRef<HTMLVideoElement>(null)

  const [fading, setFading]         = useState(false)
  const [videoError, setVideoError] = useState(false)
  const [imgError, setImgError]     = useState(false)
  const prevStepRef = useRef<number>(-1)

  // Derive the URL for the current step (stepVideos is 0-indexed by step_order - 1)
  const getVideoUrl = (idx: number): string | null => {
    if (!stepVideos || stepVideos.length === 0) return null
    // Try exact metadata.step_order match first
    const byOrder = stepVideos.find(v => (v.metadata?.step_order ?? -1) === idx + 1)
    if (byOrder?.url) return byOrder.url
    // Fallback: positional array access
    return stepVideos[idx]?.url ?? null
  }

  const currentVideoUrl = getVideoUrl(currentStep)
  const [activeSrc, setActiveSrc] = useState(currentVideoUrl ?? fallbackSrc ?? mainThumbnail ?? '')

  // Reset errors and swap sources whenever currentStep or fallbackSrc changes
  useEffect(() => {
    setVideoError(false)
    setImgError(false)

    const newUrl = getVideoUrl(currentStep) ?? fallbackSrc ?? mainThumbnail ?? ''

    // Always update when step changes; only skip if same step AND same URL
    if (prevStepRef.current === currentStep && newUrl === activeSrc) {
      return
    }

    if (prevRef.current && videoRef.current && currentVideoUrl) {
      prevRef.current.src = activeSrc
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
  }, [currentStep, fallbackSrc, mainThumbnail, stepVideos])

  // Play / pause control driven by isRunning
  useEffect(() => {
    const vid = videoRef.current
    if (!vid || videoError) return
    if (isRunning) {
      vid.play().catch(() => {
        // Autoplay blocked — leave as paused; user can tap play on the control bar
      })
    } else {
      vid.pause()
    }
  }, [isRunning, activeSrc, videoError])

  const effectiveVideoUrl = !videoError ? currentVideoUrl : null
  const effectiveImgSrc = !imgError ? (fallbackSrc || mainThumbnail) : mainThumbnail

  // If there is no video and no image src at all, return null
  if (!effectiveVideoUrl && !effectiveImgSrc) return null

  const [currentImg, setCurrentImg] = useState<string>(effectiveImgSrc || '')
  const [prevImg, setPrevImg]       = useState<string>(effectiveImgSrc || '')
  const [imgFading, setImgFading]   = useState<boolean>(false)
  const [slideDir, setSlideDir]     = useState<'left' | 'right'>('left')
  const prevStepNumberRef           = useRef<number>(currentStep)

  useEffect(() => {
    if (currentStep !== prevStepNumberRef.current) {
      setSlideDir(currentStep >= prevStepNumberRef.current ? 'left' : 'right')
      prevStepNumberRef.current = currentStep
    }
  }, [currentStep])

  useEffect(() => {
    if (!effectiveImgSrc || effectiveImgSrc === currentImg) return

    let isMounted = true
    // Save current image as previous layer before updating
    setPrevImg(currentImg || effectiveImgSrc)
    setImgFading(true)

    preloadAndDecodeImage(effectiveImgSrc)
      .catch(() => {
        // Fallback if decode API fails
      })
      .finally(() => {
        if (!isMounted) return
        setCurrentImg(effectiveImgSrc)

        // 220ms smooth left swipe & scale normalization
        const timer = setTimeout(() => {
          if (isMounted) setImgFading(false)
        }, 220)
        return () => clearTimeout(timer)
      })

    return () => {
      isMounted = false
    }
  }, [effectiveImgSrc, currentImg])

  // Fallback to step image or main thumbnail if video is missing or errored
  if (!effectiveVideoUrl) {
    const isLeft = slideDir === 'left'
    const prevTransform = imgFading
      ? isLeft ? 'translateX(-32px) scale(0.97)' : 'translateX(32px) scale(0.97)'
      : 'translateX(0px) scale(1)'

    const currentTransform = imgFading
      ? isLeft ? 'translateX(32px) scale(1.02)' : 'translateX(-32px) scale(1.02)'
      : 'translateX(0px) scale(1)'

    return (
      <div
        className={`ep-step-video-wrap ${className}`}
        aria-label={`Step ${currentStep + 1} image`}
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        {/* Layer 1: Previous Image (Slides out smoothly while fading) */}
        {prevImg && imgFading && (
          <img
            src={prevImg}
            alt=""
            aria-hidden="true"
            className={`ep-step-video ep-step-video--fallback ${className}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0,
              transform: prevTransform,
              transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out',
              zIndex: 1,
              willChange: 'transform, opacity',
            }}
          />
        )}

        {/* Layer 2: Active Decoded Image (Left swipe slide-in & scale normalization) */}
        {currentImg && (
          <img
            src={currentImg}
            alt={`Step ${currentStep + 1} illustration`}
            className={`ep-step-video ep-step-video--fallback ${className}`}
            onError={() => setImgError(true)}
            loading="eager"
            fetchPriority="high"
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: imgFading ? 0 : 1,
              transform: currentTransform,
              transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out',
              zIndex: 2,
              willChange: 'transform, opacity',
            }}
          />
        )}

        <div className="ep-step-video-badge" aria-hidden="true" style={{ zIndex: 3 }}>
          Step {currentStep + 1}
        </div>
      </div>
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
        onError={() => setVideoError(true)}
        style={{ opacity: fading ? 0 : 1, transition: 'opacity 0.22s ease' }}
      />

      {/* Step badge overlay */}
      <div className="ep-step-video-badge" aria-hidden="true">
        Step {currentStep + 1}
      </div>
    </div>
  )
}

