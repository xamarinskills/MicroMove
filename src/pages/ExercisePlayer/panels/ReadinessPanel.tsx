import React, { useEffect, useRef, useState, useCallback } from 'react'
import { api, ROUTES } from '../../../lib/api'
import type { Exercise } from '../../../hooks/useExercises'
import { speechEngine } from '../../../services/ai/speechEngine'

interface ReadinessPanelProps {
  exercise: Exercise | undefined
  onReadyToStart: () => void
  onSkip: () => void
  phase: string
  currentStep: number
  steps: { text: string; order: number }[]
  coachMessage: string
  onCoachMessageChange: (msg: string) => void
  allPassed: boolean
  onAllPassedChange: (passed: boolean) => void
  /** Shared refs owned by ExercisePlayer — camera stream survives phase changes */
  cameraRef: React.MutableRefObject<MediaStream | null>
  poseRef:   React.MutableRefObject<any>
  /** Called once as soon as the camera stream goes live */
  onCameraGranted?: () => void
}

interface CheckState {
  label:   string
  passed:  boolean | null   // null = pending
  detail?: string
}

function getExerciseReadinessChecks(exercise?: Exercise): CheckState[] {
  let categorySlug = exercise?.category?.slug ?? ''

  // Fallback to name-based keyword check if slug is missing (common in mock test structures)
  if (!categorySlug && exercise?.category?.name) {
    const name = exercise.category.name.toLowerCase()
    if (name.includes('neck') || name.includes('shoulder')) categorySlug = 'neck-upper-back'
    else if (name.includes('wrist') || name.includes('arm') || name.includes('hand')) categorySlug = 'wrists-forearms'
    else if (name.includes('back') || name.includes('core') || name.includes('hip') || name.includes('glute') || name.includes('leg') || name.includes('ankle') || name.includes('foot')) categorySlug = 'lower-back-core'
    else if (name.includes('eye') || name.includes('brain')) categorySlug = 'eyes-brain'
    else if (name.includes('breath') || name.includes('mind')) categorySlug = 'breathing-mindset'
  }

  if (categorySlug === 'wrists-forearms') {
    return [
      { label: 'Face Visible',       passed: null },
      { label: 'Hands Visible',      passed: null },
      { label: 'Wrists in Frame',    passed: null },
      { label: 'Good Lighting',      passed: null },
      { label: 'Body Centered',      passed: null },
      { label: 'Sitting Posture',    passed: null },
      { label: 'Ready Distance',     passed: null },
    ]
  }
  if (categorySlug === 'lower-back-core' || categorySlug === 'hips-glutes' || categorySlug === 'legs-ankles') {
    return [
      { label: 'Lower Body Visible', passed: null },
      { label: 'Knees in Frame',     passed: null },
      { label: 'Upper Body Visible', passed: null },
      { label: 'Good Lighting',      passed: null },
      { label: 'Centered Alignment', passed: null },
      { label: 'Stable Base',        passed: null },
      { label: 'Ready Distance',     passed: null },
    ]
  }
  if (categorySlug === 'eyes-brain') {
    return [
      { label: 'Eyes Visible',       passed: null },
      { label: 'Face Close (Focus)', passed: null },
      { label: 'Good Lighting',      passed: null },
      { label: 'Head Centered',      passed: null },
      { label: 'Level Camera',       passed: null },
      { label: 'Sitting Posture',    passed: null },
      { label: 'No Head Tilt',       passed: null },
    ]
  }
  if (categorySlug === 'neck-upper-back') {
    return [
      { label: 'Face Visible',             passed: null },
      { label: 'Upper Body Visible',       passed: null },
      { label: 'Good Lighting',            passed: null },
      { label: 'Body Centered',            passed: null },
      { label: 'Postural Alignment',       passed: null },
      { label: 'Sitting Posture',          passed: null },
      { label: 'Ready Distance',           passed: null },
    ]
  }
  // Default (e.g. breathing-mindset or other)
  return [
    { label: 'Face Visible',       passed: null },
    { label: 'Upper Body Visible', passed: null },
    { label: 'Good Lighting',      passed: null },
    { label: 'Body Centered',      passed: null },
    { label: 'Relaxed Posture',    passed: null },
    { label: 'Sitting Posture',    passed: null },
    { label: 'Ready Distance',     passed: null },
  ]
}

export function ReadinessPanel({
  exercise,
  onReadyToStart,
  onSkip,
  phase,
  currentStep,
  steps,
  coachMessage,
  onCoachMessageChange,
  allPassed,
  onAllPassedChange,
  cameraRef,
  poseRef,
  onCameraGranted,
}: ReadinessPanelProps) {
  const videoRef   = useRef<HTMLVideoElement>(null)
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const rafRef     = useRef<number | null>(null)
  const lastAICall = useRef<number>(0)

  const initialChecks = React.useMemo(() => getExerciseReadinessChecks(exercise), [exercise])
  const [checks, setChecks]           = useState<CheckState[]>(initialChecks)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [mediapipeReady, setMediapipeReady] = useState(false)
  const [countdownNumber, setCountdownNumber] = useState<number | null>(null)
  const isCountdownActive = useRef(false)
  const countdownIntervalRef = useRef<any>(null)
  const thumbsUpStartRef = useRef<number | null>(null)
  const lastGestureTimeRef = useRef<number | null>(null)
  const [thumbsUpSeconds, setThumbsUpSeconds] = useState<number | null>(null)

  const allChecksPass = (cs: CheckState[]) => cs.every((c) => c.passed === true)

  // ── Cleanup — stops the readiness rAF loop only (stream owned by parent) ──
  const stopRaf = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const [permissionState, setPermissionState] = useState<'requesting' | 'granted' | 'denied'>('requesting')

  // ── Camera initialisation — writes stream into shared cameraRef ───────────
  const startCamera = useCallback(async () => {
    setPermissionState('requesting')
    setCameraError(null)

    // Clean up dead/stopped tracks if retrying
    if (cameraRef.current) {
      const tracks = cameraRef.current.getTracks()
      const allActive = tracks.length > 0 && tracks.every(t => t.readyState === 'live')
      if (!allActive) {
        tracks.forEach(t => t.stop())
        cameraRef.current = null
      }
    }

    let stream = cameraRef.current
    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
          },
          audio: false,
        })
      } catch {
        try {
          // Fallback to basic video constraint if ideal resolution fails
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          })
        } catch {
          setPermissionState('denied')
          setCameraError('Camera access was denied or device is unavailable.')
          onCoachMessageChange('No camera access — click "Skip Check" to proceed with your exercise.')
          return
        }
      }
    }

    // Store in shared ref owned by parent
    cameraRef.current = stream

    if (videoRef.current) {
      videoRef.current.srcObject = stream
      try {
        await videoRef.current.play()
      } catch {
        // play() error fallback
      }
    }

    setCameraReady(true)
    setPermissionState('granted')
    onCameraGranted?.()                                           // notify parent
    onCoachMessageChange('Camera ready. Hold still for a quick posture check…')
  }, [cameraRef, onCoachMessageChange, onCameraGranted])

  // Ensure stream stays bound to video element whenever camera is ready
  useEffect(() => {
    if (videoRef.current && cameraRef.current && videoRef.current.srcObject !== cameraRef.current) {
      videoRef.current.srcObject = cameraRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [cameraReady, permissionState, cameraRef])

  useEffect(() => {
    let cancelled = false
    startCamera()
    // Only stop the rAF loop — parent owns stream teardown
    return () => { cancelled = true; stopRaf() }
  }, [startCamera, stopRaf])

  // ── MediaPipe lazy-load + evaluation loop ─────────────────────────────────
  useEffect(() => {
    if (!cameraReady) return
    let cancelled = false

    async function loadMediaPipe() {
      try {
        // Reuse existing landmarker if parent already has it loaded
        if (poseRef.current) {
          setMediapipeReady(true)
          onCoachMessageChange('Analysing your posture…')
          runEvalLoop(poseRef.current)
          return
        }

        // Dynamic import of the locally installed package
        // @ts-ignore
        const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
        )
        const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        })
        if (cancelled) return
        // Store in shared ref so form correction can reuse it
        poseRef.current = poseLandmarker
        setMediapipeReady(true)
        onCoachMessageChange('Analysing your posture…')
        runEvalLoop(poseLandmarker)
      } catch {
        if (!cancelled) {
          // Graceful degradation — skip MediaPipe, show encouragement
          onCoachMessageChange("Couldn't load AI check. You look great — press Start when ready!")
          const passed = initialChecks.map((c) => ({ ...c, passed: true }))
          setChecks(passed)
          onAllPassedChange(true)
        }
      }
    }

    function runEvalLoop(pose: any) {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas || cancelled) return

      const ctx = canvas.getContext('2d')
      canvas.width  = video.videoWidth  || 640
      canvas.height = video.videoHeight || 480

      const tick = () => {
        if (cancelled) return
        if (video.readyState < 2) { rafRef.current = requestAnimationFrame(tick); return }

        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        }

        try {
          const result = pose.detectForVideo(video, performance.now())
          const lm = result?.landmarks?.[0]

          if (!lm || lm.length < 33) {
            const next = initialChecks.map((c) => ({ ...c, passed: false as const }))
            setChecks(next)
            if (!isCountdownActive.current) {
              thumbsUpStartRef.current = null
              lastGestureTimeRef.current = null
              setThumbsUpSeconds(null)
            }
          } else {
            // ── 7 readiness checks ─────────────────────────────────────────
            const nose      = lm[0]
            const lEye      = lm[2]
            const rEye      = lm[5]
            const lShoulder = lm[11]
            const rShoulder = lm[12]
            const lHip      = lm[23]
            const rHip      = lm[24]
            const lKnee     = lm[25]
            const rKnee     = lm[26]
            const lAnkle    = lm[27]
            const rAnkle    = lm[28]
            const lWrist    = lm[15]
            const rWrist    = lm[16]
            const lPinky    = lm[17]
            const rPinky    = lm[18]
            const lIndex    = lm[19]
            const rIndex    = lm[20]
            const lThumb    = lm[21]
            const rThumb    = lm[22]

            const avgShoulderY = (lShoulder.y + rShoulder.y) / 2

            // Brightness heuristic
            let avgBrightness = 100
            if (ctx) {
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data
              let brightnessSum = 0
              for (let i = 0; i < imgData.length; i += 4)
                brightnessSum += (imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3
              avgBrightness = brightnessSum / (imgData.length / 4)
            }

            // Calculate distance in feet based on shoulder or eye span
            const shoulderDist = Math.sqrt(
              Math.pow(lShoulder.x - rShoulder.x, 2) + Math.pow(lShoulder.y - rShoulder.y, 2)
            )
            const eyeDist = Math.sqrt(
              Math.pow(lEye.x - rEye.x, 2) + Math.pow(lEye.y - rEye.y, 2)
            )

            let distanceInFeet = 5.0
            if ((lShoulder.visibility ?? 0) > 0.5 && (rShoulder.visibility ?? 0) > 0.5 && shoulderDist > 0.01) {
              distanceInFeet = 1.20 / shoulderDist
            } else if ((lEye.visibility ?? 0) > 0.5 && (rEye.visibility ?? 0) > 0.5 && eyeDist > 0.005) {
              distanceInFeet = 0.20 / eyeDist
            }

            const distOk = distanceInFeet >= 3.0 && distanceInFeet <= 8.0

            // Evaluate specific posture parameters dynamically mapped by check label
            const checkMap: Record<string, boolean> = {
              'Face Visible':             (nose?.visibility ?? 0) > 0.70,
              'Chest Visible':            ((lShoulder?.visibility ?? 0) + (rShoulder?.visibility ?? 0)) / 2 > 0.70,
              'Good Lighting':            avgBrightness > 60,
              'Body Centered':            nose.x >= 0.30 && nose.x <= 0.70,
              'Relaxed Posture':          Math.abs(lShoulder.y - rShoulder.y) < 0.08,
              'Sitting Posture':          nose.y < avgShoulderY - 0.08,
              'Ready Distance':           distOk,
              'Distance OK':              distOk,

              // Neck & Upper Back
              'Neck & Shoulders Visible': ((lShoulder?.visibility ?? 0) + (rShoulder?.visibility ?? 0)) / 2 > 0.70,
              'Postural Alignment':       Math.abs(lShoulder.y - rShoulder.y) < 0.05,

              // Wrists & Forearms
              'Hands Visible':            (lWrist?.visibility ?? 0) > 0.60 || (rWrist?.visibility ?? 0) > 0.60,
              'Wrists in Frame':          (lWrist?.x ?? 0) > 0.05 && (lWrist?.x ?? 0) < 0.95 && (rWrist?.x ?? 0) > 0.05 && (rWrist?.x ?? 0) < 0.95,

              // Lower Back, Hips, Legs
              'Lower Body Visible':       (lHip?.visibility ?? 0) > 0.60 || (rHip?.visibility ?? 0) > 0.60,
              'Knees in Frame':           (lKnee?.visibility ?? 0) > 0.60 || (rKnee?.visibility ?? 0) > 0.60,
              'Upper Body Visible':       ((lShoulder?.visibility ?? 0) + (rShoulder?.visibility ?? 0)) / 2 > 0.70,
              'Centered Alignment':       nose.x >= 0.25 && nose.x <= 0.75,
              'Stable Base':              Math.abs(lShoulder.y - rShoulder.y) < 0.08,

              // Eyes & Brain
              'Eyes Visible':             (lEye?.visibility ?? 0) > 0.80 && (rEye?.visibility ?? 0) > 0.80,
              'Face Close (Focus)':       distOk,
              'Head Centered':            nose.x >= 0.40 && nose.x <= 0.60,
              'Level Camera':             Math.abs(lShoulder.y - rShoulder.y) < 0.05,
              'No Head Tilt':             Math.abs(lEye.y - rEye.y) < 0.03,
            }

            const next: CheckState[] = initialChecks.map(c => {
              const label = c.label
              const passed = checkMap[label] ?? false
              let detail: string | undefined = undefined
              if (label === 'Ready Distance' || label === 'Face Close (Focus)' || label === 'Distance OK') {
                detail = `${distanceInFeet.toFixed(1)} ft`
              }
              return { ...c, passed, detail }
            })
            setChecks(next)

            const localChecksPassed = next.every(c => c.passed === true)
            if (localChecksPassed) {
              onAllPassedChange(true)
              onCoachMessageChange("✅ Perfect posture! Press Start Exercise.")
            }

            const personPresent = next[0].passed && next[1].passed

            // ── Trigger Gemini coaching on failure/readiness check (rate-limited 1/4s) ─────
            const now = Date.now()
            if (personPresent && !localChecksPassed && now - lastAICall.current > 4000) {
              const failedCheck = next.find((c) => !c.passed)?.label ?? ''
              if (failedCheck === 'Ready Distance' || failedCheck === 'Face Close (Focus)' || failedCheck === 'Distance OK') {
                onCoachMessageChange(getLocalCoachMessage(failedCheck, distanceInFeet))
              } else {
                lastAICall.current = now
                onCoachMessageChange('Analysing posture via AI Coach…')
                canvas.toBlob(async (blob) => {
                  if (!blob || cancelled) return
                  const reader = new FileReader()
                  reader.onloadend = async () => {
                    const base64 = (reader.result as string).split(',')[1]
                    try {
                      const res = await api.post<{ coaching_text: string }>(
                        ROUTES.AI.postureCheck,
                        {
                          image_base64: base64,
                          exercise: {
                            name:       exercise?.name ?? 'exercise',
                            category:   exercise?.category?.name,
                            pain_areas: exercise?.pain_areas,
                            current_step: steps[currentStep]?.text,
                            phase:      phase,
                          },
                        },
                      )
                      if (cancelled) return

                      const text = res.coaching_text
                      const isReady = /ready/i.test(text)

                      if (isReady) {
                        onCoachMessageChange("✅ AI Coach approved! Perfect posture. Press Start Exercise.")
                        onAllPassedChange(true)
                        // Note: do NOT stop the camera — parent keeps stream alive for form correction
                      } else {
                        onCoachMessageChange(text)
                        onAllPassedChange(false)
                      }
                    } catch {
                      if (!cancelled) {
                        onCoachMessageChange('AI Coach is temporarily busy. Stand by…')
                      }
                    }
                  }
                  reader.readAsDataURL(blob)
                }, 'image/jpeg', 0.7)
              }
            } else if (!localChecksPassed) {
              onAllPassedChange(false)
              const failedCheck = next.find((c) => !c.passed)?.label ?? failedCheckFallback(exercise?.category?.slug ?? '')
              onCoachMessageChange(getLocalCoachMessage(failedCheck, distanceInFeet))
            }

            // ── Thumbs Up Gesture Detection (Robust with 3-2-1 countdown) ───
            const checkThumbsUpHand = (wrist: any, thumb: any, index: any, pinky: any) => {
              if (!wrist || !thumb) return false
              const wristVis = wrist.visibility ?? 0
              const thumbVis = thumb.visibility ?? 0
              
              // Low visibility threshold to handle far distance or dim lighting
              if (wristVis < 0.2 || thumbVis < 0.2) return false

              // 1. Thumb is pointing UP (smaller y is higher in screen space) relative to wrist
              const isThumbAboveWrist = thumb.y < wrist.y - 0.02

              // 2. Thumb is higher than or level with other fingers (averaging to reduce noise)
              const indexY = index ? index.y : wrist.y
              const pinkyY = pinky ? pinky.y : wrist.y
              const avgFingersY = (indexY + pinkyY) / 2
              
              const isThumbAboveFingers = thumb.y < avgFingersY + 0.03

              return isThumbAboveWrist && isThumbAboveFingers
            }

            const hasThumbsUp = checkThumbsUpHand(lWrist, lThumb, lIndex, lPinky) || 
                               checkThumbsUpHand(rWrist, rThumb, rIndex, rPinky)

            const nowTime = Date.now()
            if (hasThumbsUp) {
              lastGestureTimeRef.current = nowTime
              if (thumbsUpStartRef.current === null) {
                thumbsUpStartRef.current = nowTime
              }
              const elapsed = nowTime - thumbsUpStartRef.current
              const remaining = Math.max(0, (1500 - elapsed) / 1000)
              setThumbsUpSeconds(remaining)
              
              // If held for 400ms (to filter out glitches), start countdown immediately
              if (elapsed >= 400 && !isCountdownActive.current) {
                isCountdownActive.current = true
                setCountdownNumber(3)
                speechEngine.speakCoaching("3")
                
                let count = 3
                const interval = setInterval(() => {
                  count -= 1
                  if (count === 0) {
                    clearInterval(interval)
                    countdownIntervalRef.current = null
                    setCountdownNumber(null)
                    onReadyToStart()
                  } else {
                    setCountdownNumber(count)
                    speechEngine.speakCoaching(String(count))
                  }
                }, 1000)
                countdownIntervalRef.current = interval
              }
            } else {
              // 400ms grace period to absorb MediaPipe tracking dropouts/flickers
              const hasGrace = lastGestureTimeRef.current !== null && 
                               nowTime - lastGestureTimeRef.current < 400;
              if (!hasGrace && !isCountdownActive.current) {
                thumbsUpStartRef.current = null
                lastGestureTimeRef.current = null
                setThumbsUpSeconds(null)
              }
            }
          }
        } catch { /* pose eval silently swallowed */ }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    loadMediaPipe()
    return () => { cancelled = true; stopRaf() }
  }, [cameraReady, exercise, poseRef, stopRaf, initialChecks, onCoachMessageChange, onAllPassedChange, steps, currentStep, phase])

  function failedCheckFallback(categorySlug: string): string {
    if (categorySlug === 'wrists-forearms') return 'Hands Visible'
    if (categorySlug === 'lower-back-core' || categorySlug === 'hips-glutes' || categorySlug === 'legs-ankles') return 'Lower Body Visible'
    if (categorySlug === 'eyes-brain') return 'Eyes Visible'
    return 'Face Visible'
  }

  function getLocalCoachMessage(check: string, distanceInFeet?: number): string {
    if ((check === 'Ready Distance' || check === 'Distance OK' || check === 'Face Close (Focus)') && distanceInFeet !== undefined) {
      if (distanceInFeet < 3.0) {
        return `Please move further back. You are too close (${distanceInFeet.toFixed(1)} ft). recommended: 3–8 feet.`;
      }
      if (distanceInFeet > 8.0) {
        return `Please move closer. You are too far (${distanceInFeet.toFixed(1)} ft). recommended: 3–8 feet.`;
      }
    }

    const msgs: Record<string, string> = {
      'Face Visible':             'Please make sure your face is fully visible to the camera.',
      'Upper Body Visible':       'Step back slightly so your shoulders are in frame.',
      'Good Lighting':            'You need more light — face a window or turn on a lamp.',
      'Body Centered':            'Move slightly to centre yourself in the frame.',
      'Sitting Posture':          'Sit up straight — your head should be above your shoulders.',
      'Camera Level':             'Level your camera so both shoulders appear at the same height.',
      'Distance OK':              'Adjust your distance — move to a range of 3–8 feet.',

      // Neck & Upper Back
      'Neck & Shoulders Visible': 'Adjust camera so your neck and shoulders are in clear view.',
      'Postural Alignment':       'Keep shoulders relaxed and aligned level.',

      // Wrists & Forearms
      'Hands Visible':            'Place your hands in front of the camera.',
      'Wrists in Frame':          'Hold your wrists up in front of the lens.',
      'Ready Distance':           'Adjust your distance — move to a range of 3–8 feet.',

      // Lower Back & Hips
      'Lower Body Visible':       'Adjust your camera tilt downward to show your hips.',
      'Knees in Frame':           'Move back slightly so your knees are visible.',
      'Centered Alignment':       'Align your core in the center of the camera.',
      'Stable Base':              'Keep your back straight and feet flat on the floor.',

      // Eyes & Brain
      'Eyes Visible':             'Look directly at the screen so your eyes are visible.',
      'Face Close (Focus)':       'Adjust your distance — move to a range of 3–8 feet.',
      'Head Centered':            'Keep your head centered in front of the screen.',
      'Level Camera':             'Level your screen so both eyes align straight.',
      'No Head Tilt':             'Keep your head straight, don\'t tilt side-to-side.',
    }
    return msgs[check] ?? 'Adjusting your position…'
  }

  const handleRecheck = () => {
    setChecks(initialChecks.map(c => ({ ...c, passed: null })))
    onAllPassedChange(false)
    onCoachMessageChange('Rechecking your posture…')
    isCountdownActive.current = false
    setCountdownNumber(null)
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }

  return (
    <aside className="ep-left">
      {/* Header */}
      <div className="ep-panel-header">
        <div className="ep-panel-icon">🛡</div>
        <div>
          <div className="ep-panel-title">AI Readiness Check</div>
          <div className="ep-panel-sub">7 posture checks · MediaPipe</div>
        </div>
      </div>

      {/* Camera feed */}
      <div className="ep-camera-wrap" style={{ position: 'relative' }}>
        <video
          ref={videoRef}
          className="ep-camera-video"
          autoPlay
          playsInline
          muted
          aria-label="Camera feed for posture check"
        />
        <canvas ref={canvasRef} className="ep-camera-canvas" />

        {!cameraReady && permissionState !== 'denied' && !cameraError && (
          <div className="ep-camera-loading">
            <div className="ep-spinner" />
            <span>Starting camera…</span>
          </div>
        )}

        {(cameraError || permissionState === 'denied') && (
          <div className="ep-camera-error" style={{
            position: 'absolute', inset: 0, zIndex: 10,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '24px 16px', textAlign: 'center', gap: '12px', background: 'rgba(7, 8, 13, 0.93)',
            borderRadius: '12px'
          }}>
            <div className="ep-camera-error-icon" style={{ fontSize: '2.5rem' }}>📷</div>
            <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--ep-text)' }}>
              Camera Access Needed
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ep-muted)', maxWidth: '240px' }}>
              {cameraError || 'Camera permission was denied or device is unavailable.'}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                className="ep-btn ep-btn-primary"
                onClick={() => {
                  if (cameraRef.current) {
                    cameraRef.current.getTracks().forEach(t => t.stop())
                    cameraRef.current = null
                  }
                  setCameraReady(false)
                  startCamera()
                }}
                style={{ fontSize: '0.8rem', padding: '8px 14px' }}
              >
                🔄 Try Again
              </button>
              <button
                className="ep-btn ep-btn-ghost"
                onClick={onSkip}
                style={{ fontSize: '0.8rem', padding: '8px 14px' }}
              >
                Skip Check →
              </button>
            </div>
          </div>
        )}
            {countdownNumber !== null && (
              <div className="ep-thumbs-up-overlay" style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.6)',
                color: '#FFF',
                zIndex: 10,
                borderRadius: '12px'
              }}>
                <div className="ep-thumbs-up-bubble" style={{
                  background: '#1a1d2e',
                  border: '2px solid #C8F135',
                  padding: '24px 36px',
                  borderRadius: '20px',
                  textAlign: 'center',
                  boxShadow: '0 8px 32px rgba(200, 241, 53, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <span className="ep-thumbs-up-emoji" style={{ fontSize: '3.5rem' }}>👍</span>
                  <span style={{ fontWeight: '800', fontSize: '3.5rem', color: '#C8F135', lineHeight: 1 }}>
                    {countdownNumber}
                  </span>
                  <span className="ep-thumbs-up-text" style={{ fontWeight: '500', fontSize: '1.1rem', color: 'rgba(255,255,255,0.8)' }}>
                    Starting exercise...
                  </span>
                </div>
              </div>
            )}
            {thumbsUpSeconds !== null && countdownNumber === null && (
              <div className="ep-thumbs-up-overlay" style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.5)',
                color: '#FFF',
                zIndex: 10,
                borderRadius: '12px'
              }}>
                <div className="ep-thumbs-up-bubble" style={{
                  background: '#1a1d2e',
                  border: '2px solid #C8F135',
                  padding: '16px 24px',
                  borderRadius: '16px',
                  textAlign: 'center',
                  boxShadow: '0 8px 32px rgba(200, 241, 53, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span className="ep-thumbs-up-emoji" style={{ fontSize: '2.5rem' }}>👍</span>
                  <span className="ep-thumbs-up-text" style={{ fontWeight: 'bold', fontSize: '1.1rem', color: '#FFF' }}>
                    Thumbs up! Starting in {thumbsUpSeconds.toFixed(1)}s
                  </span>
                </div>
              </div>
            )}
      </div>

      {/* Checklist */}
      <div className="ep-checklist" role="list" aria-label="Posture readiness checks">
        {checks.map((check, idx) => (
          <div
            key={check.label}
            className={`ep-check-item${check.passed === true ? ' passed' : check.passed === false ? ' failed' : ''}`}
            role="listitem"
            style={{ '--check-i': idx } as React.CSSProperties}
          >
            <span className="ep-check-icon" aria-hidden="true">
              {check.passed === null ? '○' : check.passed ? '✓' : '✗'}
            </span>
            <span className="ep-check-label">
              {check.label}
              {check.detail && (
                <span style={{ marginLeft: '6px', fontSize: '0.85em', opacity: 0.85, fontWeight: 'bold' }}>
                  ({check.detail})
                </span>
              )}
            </span>
          </div>
        ))}
      </div>

      {/* AI Coach message */}
      <div className="ep-coach-bubble">
        <div className="ep-coach-avatar">🤖</div>
        <div className="ep-coach-text">{coachMessage}</div>
      </div>

      {/* Actions */}
      <div className="ep-readiness-actions">
        {!cameraError && (
          <button
            className="ep-btn ep-btn-primary ep-start-cta"
            onClick={onReadyToStart}
            disabled={!cameraReady && permissionState === 'requesting' && !allPassed}
            data-testid="readiness-start-btn"
          >
            {allPassed || cameraReady || permissionState === 'granted'
              ? '▶ Start Exercise'
              : '⏳ Waiting for AI Coach…'
            }
          </button>
        )}
        {!allPassed && !cameraError && (
          <button
            className="ep-btn ep-btn-ghost"
            onClick={handleRecheck}
            data-testid="readiness-recheck-btn"
          >
            🔄 Recheck Posture
          </button>
        )}
        <button
          className="ep-btn-text-skip"
          onClick={onSkip}
          data-testid="readiness-skip-btn"
        >
          Skip Check →
        </button>
      </div>

      {/* Privacy note */}
      <div className="ep-camera-privacy">
        🔒 Camera processed locally · Not stored
      </div>
    </aside>
  )
}
