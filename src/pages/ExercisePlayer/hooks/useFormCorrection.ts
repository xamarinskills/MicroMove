// src/pages/ExercisePlayer/hooks/useFormCorrection.ts
//
// Real-Time Form Correction hook.
// Runs a requestAnimationFrame loop during phase === 'playing' and uses the
// shared PoseLandmarker (loaded once during readiness) to score the user's form,
// draw a skeleton overlay, and speak targeted corrections.
//
// PRIVACY: Zero frames or landmarks leave the browser during the session.
// A single analytics summary is written to Supabase ONLY after finishExercise().

import React from 'react'
import { speechEngine } from '../../../services/ai/speechEngine'
import type { Exercise, ExerciseStep } from '../../../hooks/useExercises'
import type { SessionPhase } from './useExerciseSession'

// ── BlazePose skeleton connections (33-landmark model) ────────────────────────
const POSE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 7],             // face left
  [0, 4], [4, 5], [5, 6], [6, 8],             // face right
  [9, 10],                                      // mouth
  [11, 12],                                     // shoulders
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19], // left arm
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], // right arm
  [11, 23], [12, 24], [23, 24],                // torso
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31], // left leg
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32], // right leg
]

// ── Per-category form rules ───────────────────────────────────────────────────
// Returns 0–100 quality score and a correction message if score < 70.
// lm = array of 33 NormalizedLandmark objects { x, y, z, visibility }

interface FormResult {
  score: number
  correction: string
  failedJoints: number[] // landmark indices that are failing
}

function rad2deg(r: number) { return r * (180 / Math.PI) }

// Angle at joint B formed by A-B-C
function angleDeg(
  ax: number, ay: number,
  bx: number, by: number,
  cx: number, cy: number,
): number {
  const ab = Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)
  const bc = Math.sqrt((bx - cx) ** 2 + (by - cy) ** 2)
  const ac = Math.sqrt((ax - cx) ** 2 + (ay - cy) ** 2)
  if (ab === 0 || bc === 0) return 0
  const cosAngle = (ab ** 2 + bc ** 2 - ac ** 2) / (2 * ab * bc)
  return rad2deg(Math.acos(Math.max(-1, Math.min(1, cosAngle))))
}

function evaluateForm(lm: any[], categorySlug: string): FormResult {
  if (!lm || lm.length < 33) {
    return { score: 0, correction: 'No pose detected — ensure your body is fully in frame.', failedJoints: [] }
  }

  const nose      = lm[0]
  const lEye      = lm[2]
  const rEye      = lm[5]
  const lShoulder = lm[11]
  const rShoulder = lm[12]
  const lHip      = lm[23]
  const rHip      = lm[24]
  const lKnee     = lm[25]
  const rKnee     = lm[26]
  const lWrist    = lm[15]
  const rWrist    = lm[16]
  const lElbow    = lm[13]
  const rElbow    = lm[14]

  // ── Common baseline checks shared by all categories ───────────────────────
  const shoulderLevel = Math.abs(lShoulder.y - rShoulder.y) < 0.08
  const bodyCentered  = nose.x >= 0.25 && nose.x <= 0.75
  const headAboveShoulders = nose.y < (lShoulder.y + rShoulder.y) / 2 - 0.05

  // ── Category-specific evaluations ────────────────────────────────────────
  let checks: { name: string; pass: boolean; joints: number[] }[] = []

  if (categorySlug === 'neck-upper-back') {
    // Head tilt: eyes should be level
    const eyeLevel = Math.abs(lEye.y - rEye.y) < 0.04
    // No ear-to-shoulder lean: nose.x should be near shoulder midpoint
    const shoulderMidX = (lShoulder.x + rShoulder.x) / 2
    const noLateralLean = Math.abs(nose.x - shoulderMidX) < 0.10
    // Chin not jutting: nose should be behind shoulder line (z approximation via y)
    const noForwardHead = nose.y < (lShoulder.y + rShoulder.y) / 2

    checks = [
      { name: 'Head tilt',       pass: eyeLevel,          joints: [2, 5] },
      { name: 'Shoulder level',  pass: shoulderLevel,     joints: [11, 12] },
      { name: 'No lateral lean', pass: noLateralLean,     joints: [0, 11, 12] },
      { name: 'No forward head', pass: noForwardHead,     joints: [0, 11] },
      { name: 'Body centered',   pass: bodyCentered,      joints: [0] },
      { name: 'Upright posture', pass: headAboveShoulders, joints: [0, 11, 12] },
    ]

  } else if (categorySlug === 'wrists-forearms') {
    // Wrist neutrality: wrist Y should be close to elbow Y (not hyper-extended)
    const lWristNeutral = Math.abs((lWrist.y) - (lElbow.y)) < 0.15
    const rWristNeutral = Math.abs((rWrist.y) - (rElbow.y)) < 0.15
    // Symmetry of wrists
    const wristSymmetry = Math.abs(lWrist.y - rWrist.y) < 0.12
    // Wrists in frame
    const wristsInFrame = (lWrist.visibility ?? 0) > 0.5 || (rWrist.visibility ?? 0) > 0.5

    checks = [
      { name: 'Left wrist neutral',  pass: lWristNeutral,    joints: [15, 13] },
      { name: 'Right wrist neutral', pass: rWristNeutral,    joints: [16, 14] },
      { name: 'Wrist symmetry',      pass: wristSymmetry,    joints: [15, 16] },
      { name: 'Wrists visible',      pass: wristsInFrame,    joints: [15, 16] },
      { name: 'Shoulder level',      pass: shoulderLevel,    joints: [11, 12] },
      { name: 'Upright posture',     pass: headAboveShoulders, joints: [0] },
    ]

  } else if (
    categorySlug === 'lower-back-core' ||
    categorySlug === 'hips-glutes' ||
    categorySlug === 'legs-ankles'
  ) {
    // Hip level
    const hipLevel = Math.abs(lHip.y - rHip.y) < 0.08
    // Knee tracking over toes (knee x near hip x)
    const lKneeTracking = (lKnee.visibility ?? 0) < 0.5 || Math.abs(lKnee.x - lHip.x) < 0.15
    const rKneeTracking = (rKnee.visibility ?? 0) < 0.5 || Math.abs(rKnee.x - rHip.x) < 0.15
    // Spine: shoulder mid should be vertically above hip mid
    const shoulderMidX = (lShoulder.x + rShoulder.x) / 2
    const hipMidX      = (lHip.x + rHip.x) / 2
    const spineVertical = Math.abs(shoulderMidX - hipMidX) < 0.12

    checks = [
      { name: 'Hip level',       pass: hipLevel,         joints: [23, 24] },
      { name: 'Left knee track', pass: lKneeTracking,    joints: [25, 23] },
      { name: 'Right knee track',pass: rKneeTracking,    joints: [26, 24] },
      { name: 'Spine vertical',  pass: spineVertical,    joints: [11, 12, 23, 24] },
      { name: 'Shoulder level',  pass: shoulderLevel,    joints: [11, 12] },
      { name: 'Body centered',   pass: bodyCentered,     joints: [0] },
    ]

  } else if (categorySlug === 'eyes-brain') {
    // Relaxed shoulders (not raised)
    const shoulderRelaxed = (lShoulder.y + rShoulder.y) / 2 > 0.30
    // No neck drop: nose high
    const noNeckDrop = nose.y < (lShoulder.y + rShoulder.y) / 2 - 0.08
    // Head centered in frame
    const headCentered = nose.x >= 0.38 && nose.x <= 0.62

    checks = [
      { name: 'Relaxed shoulders', pass: shoulderRelaxed,   joints: [11, 12] },
      { name: 'Head centered',     pass: headCentered,      joints: [0] },
      { name: 'No neck drop',      pass: noNeckDrop,        joints: [0, 11] },
      { name: 'Eye level',         pass: Math.abs(lEye.y - rEye.y) < 0.03, joints: [2, 5] },
      { name: 'Body centered',     pass: bodyCentered,      joints: [0] },
    ]

  } else {
    // Default / breathing-mindset: basic posture
    const relaxedPosture = Math.abs(lShoulder.y - rShoulder.y) < 0.08
    checks = [
      { name: 'Upright posture',   pass: headAboveShoulders, joints: [0, 11, 12] },
      { name: 'Shoulder level',    pass: relaxedPosture,     joints: [11, 12] },
      { name: 'Body centered',     pass: bodyCentered,       joints: [0] },
    ]
  }

  const passed   = checks.filter(c => c.pass).length
  const score    = Math.round((passed / checks.length) * 100)
  const failed   = checks.filter(c => !c.pass)
  const failedJoints = Array.from(new Set(failed.flatMap(c => c.joints)))

  const correctionMessages: Record<string, string> = {
    // Neck
    'Head tilt':        'Level your head — keep both ears at the same height.',
    'No lateral lean':  'Centre your head — don\'t lean to one side.',
    'No forward head':  'Gently tuck your chin and bring your head back.',
    // Shoulders / posture
    'Shoulder level':   'Relax your shoulders — keep them level.',
    'Upright posture':  'Sit up tall — head should be above your shoulders.',
    'Relaxed shoulders':'Drop your shoulders away from your ears.',
    // Wrists
    'Left wrist neutral': 'Keep your left wrist straight, not bent.',
    'Right wrist neutral':'Keep your right wrist straight, not bent.',
    'Wrist symmetry':   'Move both wrists together evenly.',
    'Wrists visible':   'Bring your wrists into the camera frame.',
    // Core / lower body
    'Hip level':        'Keep your hips level — don\'t let one side drop.',
    'Left knee track':  'Align your left knee over your left hip.',
    'Right knee track': 'Align your right knee over your right hip.',
    'Spine vertical':   'Straighten your spine — keep it vertically aligned.',
    // Eyes
    'Head centered':    'Centre your head directly in front of the screen.',
    'No neck drop':     'Lift your chin — don\'t let your neck drop forward.',
    'Eye level':        'Keep your eyes level — don\'t tilt your head.',
    // General
    'Body centered':    'Move slightly so you\'re centred in the camera frame.',
  }

  const correction = failed.length > 0
    ? (correctionMessages[failed[0].name] ?? 'Adjust your form — check your alignment.')
    : '✅ Great form! Keep it up.'

  return { score, correction, failedJoints }
}

// ── Step Instruction Validator ────────────────────────────────────────────────
// Parses the current exercise step text and checks if the user is physically
// performing the described action using live BlazePose landmarks.
// Returns a compliance score (0–100) and a targeted coaching message.

interface InstructionValidation {
  compliant: boolean      // true if user appears to be doing the instruction
  score: number           // 0-100 instruction compliance
  guidance: string        // what to tell the user if not compliant
  highlight: number[]     // landmark indices relevant to this check
}

function validateStepInstruction(instructionText: string, lm: any[]): InstructionValidation {
  if (!lm || lm.length < 33) {
    return { compliant: false, score: 0, guidance: 'Step into the camera frame to begin.', highlight: [] }
  }

  const text = instructionText.toLowerCase()

  const nose      = lm[0]
  const lEye      = lm[2]
  const rEye      = lm[5]
  const lEar      = lm[7]
  const rEar      = lm[8]
  const lShoulder = lm[11]
  const rShoulder = lm[12]
  const lElbow    = lm[13]
  const rElbow    = lm[14]
  const lWrist    = lm[15]
  const rWrist    = lm[16]
  const lHip      = lm[23]
  const rHip      = lm[24]
  const lKnee     = lm[25]
  const rKnee     = lm[26]
  const lAnkle    = lm[27]
  const rAnkle    = lm[28]

  const shoulderMidY = (lShoulder.y + rShoulder.y) / 2
  const shoulderMidX = (lShoulder.x + rShoulder.x) / 2
  const hipMidY      = (lHip.y + rHip.y) / 2

  // ── Keyword-to-check mapping ────────────────────────────────────────────────

  // SIT TALL / SIT UP STRAIGHT / UPRIGHT
  if (/(sit tall|sit up|sit straight|upright|back straight|stand tall|stand up straight)/.test(text)) {
    const headHighEnough = nose.y < shoulderMidY - 0.10
    const shouldersLevel = Math.abs(lShoulder.y - rShoulder.y) < 0.08
    const score = (headHighEnough ? 60 : 0) + (shouldersLevel ? 40 : 0)
    return {
      compliant: score >= 80,
      score,
      guidance: !headHighEnough
        ? 'Sit tall — lift your head and lengthen your spine.'
        : 'Level your shoulders — keep them relaxed and even.',
      highlight: [0, 11, 12],
    }
  }

  // LOOK UP / TILT HEAD BACK / CHIN UP / CEILING
  if (/(look up|tilt.*head back|chin up|look.*ceiling|face.*ceiling|eyes.*ceiling|gaze.*up)/.test(text)) {
    // When looking up, nose.y should decrease significantly (move up in frame)
    const lookingUp = nose.y < shoulderMidY - 0.20
    return {
      compliant: lookingUp,
      score: lookingUp ? 100 : Math.max(0, Math.round((1 - (shoulderMidY - nose.y - 0.20) / 0.20) * 100)),
      guidance: 'Slowly tilt your head back — look up toward the ceiling.',
      highlight: [0, 2, 5, 11, 12],
    }
  }

  // LOOK DOWN / CHIN DOWN / CHIN TO CHEST
  if (/(look down|chin.*down|chin.*chest|bow.*head|lower.*head|drop.*chin)/.test(text)) {
    const lookingDown = nose.y > shoulderMidY - 0.02
    return {
      compliant: lookingDown,
      score: lookingDown ? 100 : 30,
      guidance: 'Slowly lower your chin toward your chest.',
      highlight: [0, 11, 12],
    }
  }

  // TILT HEAD RIGHT
  if (/(tilt.*head.*right|ear.*right shoulder|lean.*head.*right|right.*ear.*shoulder)/.test(text)) {
    // Nose should move right (larger x in mirrored frame = right in real life)
    const tiltedRight = nose.x > shoulderMidX + 0.06
    return {
      compliant: tiltedRight,
      score: tiltedRight ? 100 : 20,
      guidance: 'Gently tilt your right ear toward your right shoulder.',
      highlight: [0, 7, 8, 12],
    }
  }

  // TILT HEAD LEFT
  if (/(tilt.*head.*left|ear.*left shoulder|lean.*head.*left|left.*ear.*shoulder)/.test(text)) {
    const tiltedLeft = nose.x < shoulderMidX - 0.06
    return {
      compliant: tiltedLeft,
      score: tiltedLeft ? 100 : 20,
      guidance: 'Gently tilt your left ear toward your left shoulder.',
      highlight: [0, 7, 8, 11],
    }
  }

  // TURN HEAD RIGHT / LOOK OVER RIGHT SHOULDER
  if (/(turn.*head.*right|look.*right|rotate.*head.*right|look.*over.*right)/.test(text)) {
    // When turned right, right ear moves behind/lower visibility; nose shifts right
    const turnedRight = nose.x > shoulderMidX + 0.05
    return {
      compliant: turnedRight,
      score: turnedRight ? 100 : 25,
      guidance: 'Slowly turn your head to the right — look over your right shoulder.',
      highlight: [0, 7, 8],
    }
  }

  // TURN HEAD LEFT / LOOK OVER LEFT SHOULDER
  if (/(turn.*head.*left|look.*left|rotate.*head.*left|look.*over.*left)/.test(text)) {
    const turnedLeft = nose.x < shoulderMidX - 0.05
    return {
      compliant: turnedLeft,
      score: turnedLeft ? 100 : 25,
      guidance: 'Slowly turn your head to the left — look over your left shoulder.',
      highlight: [0, 7, 8],
    }
  }

  // CHIN TUCK / CHIN RETRACTION
  if (/(chin tuck|tuck.*chin|chin retract|draw.*chin)/.test(text)) {
    // Chin tuck: nose.y rises slightly (head moves back/up) and neck straightens
    const chinTucked = nose.y < shoulderMidY - 0.12 && Math.abs(nose.x - shoulderMidX) < 0.08
    return {
      compliant: chinTucked,
      score: chinTucked ? 100 : 35,
      guidance: 'Gently draw your chin back — keep your gaze level, not looking down.',
      highlight: [0, 2, 5, 11],
    }
  }

  // RAISE ARMS / LIFT ARMS / ARMS UP / HANDS UP
  if (/(raise.*arm|lift.*arm|arm.*up|hand.*up|hands.*overhead|overhead|reach.*up|arms.*above)/.test(text)) {
    const lWristUp = (lWrist.visibility ?? 0) > 0.5 && lWrist.y < lShoulder.y - 0.05
    const rWristUp = (rWrist.visibility ?? 0) > 0.5 && rWrist.y < rShoulder.y - 0.05
    const anyUp = lWristUp || rWristUp
    const bothUp = lWristUp && rWristUp
    const score = bothUp ? 100 : anyUp ? 60 : 0
    return {
      compliant: anyUp,
      score,
      guidance: bothUp
        ? '✅ Arms raised!'
        : 'Raise your arms up — lift your hands above shoulder height.',
      highlight: [11, 12, 13, 14, 15, 16],
    }
  }

  // HANDS ON THIGHS / HANDS ON LAP / REST HANDS
  if (/(hand.*thigh|hand.*lap|rest.*hand|place.*hand.*thigh|hands.*rest)/.test(text)) {
    // Wrists should be near hip level
    const lWristNearHip = (lWrist.visibility ?? 0) > 0.4 && Math.abs(lWrist.y - lHip.y) < 0.18
    const rWristNearHip = (rWrist.visibility ?? 0) > 0.4 && Math.abs(rWrist.y - rHip.y) < 0.18
    const compliant = lWristNearHip || rWristNearHip
    return {
      compliant,
      score: compliant ? 100 : 30,
      guidance: 'Rest your hands on your thighs — palms facing down.',
      highlight: [15, 16, 23, 24],
    }
  }

  // ROLL SHOULDERS / SHOULDER ROLL / SHOULDER CIRCLES
  if (/(roll.*shoulder|shoulder.*roll|shoulder.*circle|circle.*shoulder|shrug.*shoulder)/.test(text)) {
    // We can't easily detect motion, but check that shoulders are visible and relaxed
    const shouldersVisible = (lShoulder.visibility ?? 0) > 0.6 && (rShoulder.visibility ?? 0) > 0.6
    return {
      compliant: shouldersVisible,
      score: shouldersVisible ? 70 : 20,
      guidance: 'Make sure both shoulders are visible — then roll them slowly backward.',
      highlight: [11, 12, 13, 14],
    }
  }

  // ROLL NECK / NECK CIRCLES
  if (/(neck.*roll|roll.*neck|neck.*circle|circle.*neck)/.test(text)) {
    const headVisible = (nose.visibility ?? 0) > 0.7
    return {
      compliant: headVisible,
      score: headVisible ? 70 : 20,
      guidance: 'Keep your head visible — slowly roll your neck in a full circle.',
      highlight: [0, 2, 5, 7, 8],
    }
  }

  // HANDS BEHIND HEAD / INTERLACE FINGERS BEHIND HEAD
  if (/(hand.*behind.*head|fingers.*behind.*head|interlace.*behind|clasp.*behind.*head)/.test(text)) {
    // Both wrists should be above and near the head
    const lUp = (lWrist.visibility ?? 0) > 0.4 && lWrist.y < lShoulder.y - 0.05
    const rUp = (rWrist.visibility ?? 0) > 0.4 && rWrist.y < rShoulder.y - 0.05
    const bothBehind = lUp && rUp
    return {
      compliant: bothBehind,
      score: bothBehind ? 100 : (lUp || rUp) ? 50 : 0,
      guidance: 'Lift both hands behind your head — interlace your fingers at the back of your skull.',
      highlight: [0, 11, 12, 15, 16],
    }
  }

  // ELBOW FLARE / SPREAD ELBOWS
  if (/(elbow.*out|spread.*elbow|flare.*elbow|elbows.*wide|elbows.*apart)/.test(text)) {
    const lElbowWide = (lElbow.visibility ?? 0) > 0.5 && Math.abs(lElbow.x - shoulderMidX) > 0.15
    const rElbowWide = (rElbow.visibility ?? 0) > 0.5 && Math.abs(rElbow.x - shoulderMidX) > 0.15
    const compliant = lElbowWide || rElbowWide
    return {
      compliant,
      score: compliant ? 100 : 30,
      guidance: 'Spread your elbows out to the sides — open up your chest.',
      highlight: [13, 14],
    }
  }

  // BREATHE DEEP / INHALE / EXHALE / BREATH
  if (/(breath|inhale|exhale|deep.*breath|breathing)/.test(text)) {
    // Breathing is hard to detect visually; just check upright posture as a proxy
    const uprightForBreath = nose.y < shoulderMidY - 0.08
    return {
      compliant: uprightForBreath,
      score: uprightForBreath ? 85 : 40,
      guidance: 'Sit tall and open your chest — breathe in slowly through your nose.',
      highlight: [0, 11, 12],
    }
  }

  // CLOSE EYES / EYES CLOSED
  if (/(close.*eye|shut.*eye|eye.*closed)/.test(text)) {
    // Cannot detect eye closure with pose model; just validate head is still
    const headCentered = Math.abs(nose.x - shoulderMidX) < 0.10
    return {
      compliant: headCentered,
      score: headCentered ? 85 : 40,
      guidance: 'Close your eyes gently and keep your head centered.',
      highlight: [0, 2, 5],
    }
  }

  // STRETCH / EXTEND
  if (/(stretch.*neck|stretch.*shoulder|extend.*arm|stretch.*wrist|wrist.*stretch)/.test(text)) {
    // Generic: check upper body is visible and in frame
    const visible = (lShoulder.visibility ?? 0) > 0.5 && (rShoulder.visibility ?? 0) > 0.5
    return {
      compliant: visible,
      score: visible ? 70 : 30,
      guidance: 'Make sure your full upper body is in frame for the stretch.',
      highlight: [11, 12],
    }
  }

  // DEFAULT — no specific instruction detected, return neutral compliance
  return { compliant: true, score: 75, guidance: '', highlight: [] }
}


function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  lm: any[],
  failedJoints: number[],
  w: number,
  h: number,
) {
  if (!lm || lm.length < 33) return

  const failSet = new Set(failedJoints)

  // Draw bones
  for (const [i, j] of POSE_CONNECTIONS) {
    const a = lm[i]
    const b = lm[j]
    if (!a || !b) continue
    if ((a.visibility ?? 0) < 0.4 || (b.visibility ?? 0) < 0.4) continue

    const isFailing = failSet.has(i) || failSet.has(j)
    ctx.beginPath()
    ctx.moveTo(a.x * w, a.y * h)
    ctx.lineTo(b.x * w, b.y * h)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = isFailing ? 'rgba(255, 107, 107, 0.85)' : 'rgba(200, 241, 53, 0.75)'
    ctx.shadowColor = isFailing ? '#FF6B6B' : '#C8F135'
    ctx.shadowBlur = 6
    ctx.stroke()
  }

  // Draw joint dots
  for (let idx = 0; idx < lm.length; idx++) {
    const pt = lm[idx]
    if (!pt || (pt.visibility ?? 0) < 0.4) continue
    const isFailing = failSet.has(idx)
    ctx.beginPath()
    ctx.arc(pt.x * w, pt.y * h, isFailing ? 5 : 3.5, 0, 2 * Math.PI)
    ctx.fillStyle = isFailing ? '#FF6B6B' : '#C8F135'
    ctx.shadowColor = isFailing ? '#FF6B6B' : '#C8F135'
    ctx.shadowBlur = 8
    ctx.fill()
  }

  ctx.shadowBlur = 0
}

function drawFormScore(ctx: CanvasRenderingContext2D, score: number, w: number) {
  const r = 24
  const cx = w - r - 10
  const cy = r + 10
  const pct = score / 100
  const color = score >= 80 ? '#C8F135' : score >= 60 ? '#F1A935' : '#FF6B6B'

  // Background ring
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, 2 * Math.PI)
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'
  ctx.lineWidth = 5
  ctx.stroke()

  // Score arc
  ctx.beginPath()
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * pct)
  ctx.strokeStyle = color
  ctx.lineWidth = 5
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  ctx.stroke()
  ctx.shadowBlur = 0

  // Score text
  ctx.font = 'bold 11px Inter, sans-serif'
  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${score}%`, cx, cy)
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export interface JointBadge {
  id: string
  label: string
}

export interface FormCorrectionState {
  formScore: number
  correctionText: string
  jointBadges: JointBadge[]
  sessionFormAvg: number
  totalCorrections: number
  /** 0-100: how well the user is following the current step instruction */
  instructionCompliance: number
  /** Specific guidance for the current step — takes voice priority over posture corrections */
  instructionGuidance: string
  /** Offscreen canvas drawn each frame — pass to FormCorrectionOverlay for blitting */
  sourceCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>
}

interface UseFormCorrectionOptions {
  cameraRef:   React.MutableRefObject<MediaStream | null>
  poseRef:     React.MutableRefObject<any>
  phase:       SessionPhase
  isRunning:   boolean
  currentStep: number
  steps:       ExerciseStep[]
  exercise:    Exercise | undefined
  voiceEnabled: boolean
  onCorrectionMessage: (msg: string) => void
  // S8: Privacy check
  postureCheckEnabled: boolean
}

const VOICE_CORRECTION_THROTTLE_MS = 8_000
const REACT_STATE_UPDATE_INTERVAL_MS = 200  // throttle React re-renders to 5fps

export function useFormCorrection({
  cameraRef,
  poseRef,
  phase,
  isRunning,
  currentStep,
  steps,
  exercise,
  voiceEnabled,
  onCorrectionMessage,
  postureCheckEnabled,
}: UseFormCorrectionOptions): FormCorrectionState {
  const videoRef  = React.useRef<HTMLVideoElement | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const rafRef    = React.useRef<number | null>(null)

  const lastVoiceTime   = React.useRef<number>(0)
  const stepScores      = React.useRef<number[]>([])
  const totalCorrections = React.useRef<number>(0)
  const lastStateUpdate = React.useRef<number>(0)

  const [state, setState] = React.useState<Omit<FormCorrectionState, 'sourceCanvasRef'>>({
    formScore: 100,
    correctionText: '',
    jointBadges: [],
    sessionFormAvg: 100,
    totalCorrections: 0,
    instructionCompliance: 100,
    instructionGuidance: '',
  })

  const categorySlug = React.useMemo(
    () => exercise?.category?.slug ?? 'default',
    [exercise?.category?.slug],
  )

  // ── Main rAF loop ───────────────────────────────────────────────────────────
  React.useEffect(() => {
    const active = (phase === 'playing' || phase === 'paused') && postureCheckEnabled
    if (!active || !cameraRef.current) return

    let cancelled = false

    // Create a hidden video element to consume the shared stream
    const video = document.createElement('video')
    video.srcObject = cameraRef.current
    video.autoplay = true
    video.playsInline = true
    video.muted = true
    videoRef.current = video
    video.play().catch(() => {})

    // Create an offscreen canvas for rendering
    const canvas = document.createElement('canvas')
    canvasRef.current = canvas

    const tick = () => {
      if (cancelled) return

      if (video.readyState < 2) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      // Sync canvas size
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width  = video.videoWidth  || 640
        canvas.height = video.videoHeight || 480
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) { rafRef.current = requestAnimationFrame(tick); return }

      // Draw mirrored video frame
      ctx.save()
      ctx.scale(-1, 1)
      ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height)
      ctx.restore()

      const pose = poseRef.current
      if (!pose) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      try {
        const result = pose.detectForVideo(video, performance.now())
        const lm = result?.landmarks?.[0]

        const { score, correction, failedJoints } = evaluateForm(lm ?? [], categorySlug)

        // Validate that the user is following the current step instruction
        const stepText = steps[currentStep]?.text ?? ''
        const instrResult = validateStepInstruction(stepText, lm ?? [])

        // Merge highlight joints (instruction-specific) into failing joints for skeleton
        const allFailedJoints = [
          ...failedJoints,
          ...(!instrResult.compliant ? instrResult.highlight : []),
        ]

        // Track step-level scores
        stepScores.current.push(score)

        const now = Date.now()

        // Voice priority: instruction guidance beats posture correction
        // Only speak when running, voice is on, and throttle allows
        if (
          isRunning &&
          voiceEnabled &&
          now - lastVoiceTime.current > VOICE_CORRECTION_THROTTLE_MS
        ) {
          // Priority 1: User not following the step instruction
          if (!instrResult.compliant && instrResult.score < 65 && instrResult.guidance && !instrResult.guidance.startsWith('✅')) {
            lastVoiceTime.current = now
            totalCorrections.current += 1
            speechEngine.speakCoaching(instrResult.guidance)
            onCorrectionMessage(instrResult.guidance)
          // Priority 2: Bad posture form detected
          } else if (score < 70 && correction && !correction.startsWith('✅')) {
            lastVoiceTime.current = now
            totalCorrections.current += 1
            speechEngine.speakCoaching(correction)
            onCorrectionMessage(correction)
          }
        }

        // Draw skeleton overlay (merged failing joints)
        drawSkeleton(ctx, lm ?? [], allFailedJoints, canvas.width, canvas.height)
        drawFormScore(ctx, score, canvas.width)

        // Throttle React state updates
        if (now - lastStateUpdate.current > REACT_STATE_UPDATE_INTERVAL_MS) {
          lastStateUpdate.current = now
          const avg = stepScores.current.length > 0
            ? Math.round(stepScores.current.reduce((a, b) => a + b, 0) / stepScores.current.length)
            : 100

          const badges: JointBadge[] = allFailedJoints.slice(0, 3).map(idx => ({
            id: `joint-${idx}`,
            label: getLandmarkName(idx),
          }))

          setState(prev => ({
            ...prev,
            formScore: score,
            correctionText: !instrResult.compliant && instrResult.score < 65 && instrResult.guidance
              ? instrResult.guidance
              : correction,
            jointBadges: badges,
            sessionFormAvg: avg,
            totalCorrections: totalCorrections.current,
            instructionCompliance: instrResult.score,
            instructionGuidance: instrResult.guidance,
          }))
        }
      } catch { /* pose eval errors are silently swallowed */ }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      video.srcObject = null
    }
  }, [phase, isRunning, poseRef, cameraRef, categorySlug, voiceEnabled, onCorrectionMessage, steps, currentStep, postureCheckEnabled])

  // Reset step scores when step changes
  React.useEffect(() => {
    stepScores.current = []
  }, [currentStep])

  return { ...state, sourceCanvasRef: canvasRef }
}

// ── Helper: readable landmark names for badges ───────────────────────────────
function getLandmarkName(idx: number): string {
  const names: Record<number, string> = {
    0: 'Head', 2: 'Left Eye', 5: 'Right Eye',
    11: 'Left Shoulder', 12: 'Right Shoulder',
    13: 'Left Elbow', 14: 'Right Elbow',
    15: 'Left Wrist', 16: 'Right Wrist',
    23: 'Left Hip', 24: 'Right Hip',
    25: 'Left Knee', 26: 'Right Knee',
    27: 'Left Ankle', 28: 'Right Ankle',
  }
  return names[idx] ?? `Joint ${idx}`
}

// ── Analytics helper exported for ExercisePlayer to call post-session ─────────
export function buildFormAnalytics(state: FormCorrectionState, categorySlug: string) {
  return {
    avg_score: state.sessionFormAvg,
    total_corrections: state.totalCorrections,
    category: categorySlug,
  }
}
