import React from 'react'
import './MuscleMap.css'

interface MuscleMapProps {
  muscleGroups: string[]
}

// Map DB muscle_groups[] values to SVG path IDs
const MUSCLE_MAP: Record<string, string> = {
  erector_spinae:         'mm-erector-spinae',
  multifidus:             'mm-multifidus',
  transverse_abdominis:   'mm-transverse-abdominis',
  rectus_abdominis:       'mm-rectus-abdominis',
  obliques:               'mm-obliques',
  trapezius:              'mm-trapezius',
  upper_trapezius:        'mm-upper-trapezius',
  rhomboids:              'mm-rhomboids',
  deltoids:               'mm-deltoids',
  rotator_cuff:           'mm-rotator-cuff',
  biceps:                 'mm-biceps',
  triceps:                'mm-triceps',
  wrist_flexors:          'mm-wrist-flexors',
  wrist_extensors:        'mm-wrist-extensors',
  neck_extensors:         'mm-neck',
  sternocleidomastoid:    'mm-neck',
  levator_scapulae:       'mm-neck',
  hip_flexors:            'mm-hip-flexors',
  glutes:                 'mm-glutes',
  hamstrings:             'mm-hamstrings',
  quadriceps:             'mm-quadriceps',
  calves:                 'mm-calves',
  diaphragm:              'mm-chest',
  pectorals:              'mm-chest',
}

// Labels for the legend
const MUSCLE_LABELS: Record<string, string> = {
  erector_spinae:       'Lower Back',
  multifidus:           'Deep Back',
  transverse_abdominis: 'Core',
  rectus_abdominis:     'Abs',
  obliques:             'Side Core',
  trapezius:            'Upper Back',
  upper_trapezius:      'Shoulders',
  rhomboids:            'Mid Back',
  deltoids:             'Shoulders',
  rotator_cuff:         'Rotator Cuff',
  biceps:               'Biceps',
  triceps:              'Triceps',
  wrist_flexors:        'Wrists',
  wrist_extensors:      'Wrists',
  neck_extensors:       'Neck',
  sternocleidomastoid:  'Neck',
  levator_scapulae:     'Neck',
  hip_flexors:          'Hip Flexors',
  glutes:               'Glutes',
  hamstrings:           'Hamstrings',
  quadriceps:           'Quads',
  calves:               'Calves',
  diaphragm:            'Chest/Core',
  pectorals:            'Chest',
}

export function MuscleMap({ muscleGroups }: MuscleMapProps) {
  const activeIds = new Set(muscleGroups.map((m) => MUSCLE_MAP[m]).filter(Boolean))

  // Build unique display labels
  const activeLabels = [...new Set(
    muscleGroups
      .filter((m) => MUSCLE_LABELS[m])
      .map((m) => MUSCLE_LABELS[m])
  )]

  return (
    <div className="muscle-map">
      <svg
        viewBox="0 0 160 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="muscle-map-svg"
        aria-label="Body muscle diagram"
      >
        {/* ── Base body silhouette ── */}
        {/* Head */}
        <ellipse cx="80" cy="28" rx="22" ry="26" fill="#1E212C" stroke="#2A2E3D" strokeWidth="1.5" />
        {/* Neck */}
        <rect
          id="mm-neck"
          x="68" y="50" width="24" height="18" rx="4"
          className={activeIds.has('mm-neck') ? 'mm-active' : 'mm-base'}
        />
        {/* Upper torso */}
        <path
          d="M38 68 L122 68 L130 148 L30 148 Z"
          fill="#1E212C" stroke="#2A2E3D" strokeWidth="1"
        />
        {/* Chest / diaphragm */}
        <path
          id="mm-chest"
          d="M42 72 L118 72 L122 120 L38 120 Z"
          className={activeIds.has('mm-chest') ? 'mm-active' : 'mm-base'}
        />
        {/* Upper traps / shoulders */}
        <ellipse
          id="mm-upper-trapezius"
          cx="80" cy="78" rx="32" ry="10"
          className={activeIds.has('mm-upper-trapezius') ? 'mm-active' : 'mm-base'}
        />
        {/* Left shoulder */}
        <ellipse
          id="mm-deltoids"
          cx="34" cy="88" rx="14" ry="18"
          className={activeIds.has('mm-deltoids') ? 'mm-active' : 'mm-base'}
        />
        {/* Right shoulder */}
        <ellipse
          cx="126" cy="88" rx="14" ry="18"
          className={activeIds.has('mm-deltoids') ? 'mm-active' : 'mm-base'}
        />
        {/* Left bicep */}
        <rect
          id="mm-biceps"
          x="16" y="105" width="18" height="42" rx="8"
          className={activeIds.has('mm-biceps') ? 'mm-active' : 'mm-base'}
        />
        {/* Right bicep */}
        <rect
          x="126" y="105" width="18" height="42" rx="8"
          className={activeIds.has('mm-biceps') ? 'mm-active' : 'mm-base'}
        />
        {/* Left forearm/wrist */}
        <rect
          id="mm-wrist-flexors"
          x="12" y="148" width="18" height="36" rx="7"
          className={activeIds.has('mm-wrist-flexors') ? 'mm-active' : 'mm-base'}
        />
        {/* Right forearm/wrist */}
        <rect
          x="130" y="148" width="18" height="36" rx="7"
          className={activeIds.has('mm-wrist-flexors') ? 'mm-active' : 'mm-base'}
        />
        {/* Abs (rectus) */}
        <rect
          id="mm-rectus-abdominis"
          x="58" y="122" width="44" height="26" rx="4"
          className={activeIds.has('mm-rectus-abdominis') ? 'mm-active' : 'mm-base'}
        />
        {/* Obliques */}
        <path
          id="mm-obliques"
          d="M38 122 L58 122 L54 148 L34 148 Z"
          className={activeIds.has('mm-obliques') ? 'mm-active' : 'mm-base'}
        />
        <path
          d="M102 122 L122 122 L126 148 L106 148 Z"
          className={activeIds.has('mm-obliques') ? 'mm-active' : 'mm-base'}
        />
        {/* Core / transverse abs */}
        <rect
          id="mm-transverse-abdominis"
          x="52" y="130" width="56" height="14" rx="3"
          opacity="0.5"
          className={activeIds.has('mm-transverse-abdominis') ? 'mm-active' : 'mm-base'}
        />
        {/* Lower body */}
        <path
          d="M34 152 L80 152 L80 220 L40 264 L28 320 L58 320 L72 268 L80 240"
          fill="#1A1D28" stroke="#2A2E3D" strokeWidth="1"
        />
        <path
          d="M126 152 L80 152 L80 220 L120 264 L132 320 L102 320 L88 268 L80 240"
          fill="#1A1D28" stroke="#2A2E3D" strokeWidth="1"
        />
        {/* Hip flexors */}
        <ellipse
          id="mm-hip-flexors"
          cx="80" cy="156" rx="40" ry="12"
          className={activeIds.has('mm-hip-flexors') ? 'mm-active' : 'mm-base'}
        />
        {/* Left quad */}
        <rect
          id="mm-quadriceps"
          x="36" y="166" width="40" height="72" rx="12"
          className={activeIds.has('mm-quadriceps') ? 'mm-active' : 'mm-base'}
        />
        {/* Right quad */}
        <rect
          x="84" y="166" width="40" height="72" rx="12"
          className={activeIds.has('mm-quadriceps') ? 'mm-active' : 'mm-base'}
        />
        {/* Left calf */}
        <rect
          id="mm-calves"
          x="40" y="268" width="30" height="44" rx="10"
          className={activeIds.has('mm-calves') ? 'mm-active' : 'mm-base'}
        />
        {/* Right calf */}
        <rect
          x="90" y="268" width="30" height="44" rx="10"
          className={activeIds.has('mm-calves') ? 'mm-active' : 'mm-base'}
        />
        {/* Erector spinae (back indicator, shown on front as mid-back glow) */}
        <rect
          id="mm-erector-spinae"
          x="65" y="90" width="30" height="58" rx="5"
          opacity="0.6"
          className={activeIds.has('mm-erector-spinae') ? 'mm-active' : 'mm-base'}
        />
        {/* Trapezius (mid-back) */}
        <ellipse
          id="mm-trapezius"
          cx="80" cy="96" rx="26" ry="14"
          opacity="0.55"
          className={activeIds.has('mm-trapezius') ? 'mm-active' : 'mm-base'}
        />
        {/* Rotator cuff */}
        <ellipse
          id="mm-rotator-cuff"
          cx="34" cy="85" rx="10" ry="12"
          opacity="0.7"
          className={activeIds.has('mm-rotator-cuff') ? 'mm-active' : 'mm-base'}
        />
        <ellipse
          cx="126" cy="85" rx="10" ry="12"
          opacity="0.7"
          className={activeIds.has('mm-rotator-cuff') ? 'mm-active' : 'mm-base'}
        />
        {/* Glutes */}
        <ellipse
          id="mm-glutes"
          cx="80" cy="162" rx="38" ry="14"
          opacity="0.6"
          className={activeIds.has('mm-glutes') ? 'mm-active' : 'mm-base'}
        />
        {/* Hamstrings */}
        <rect
          id="mm-hamstrings"
          x="42" y="200" width="34" height="52" rx="10"
          opacity="0.5"
          className={activeIds.has('mm-hamstrings') ? 'mm-active' : 'mm-base'}
        />
        <rect
          x="84" y="200" width="34" height="52" rx="10"
          opacity="0.5"
          className={activeIds.has('mm-hamstrings') ? 'mm-active' : 'mm-base'}
        />
      </svg>

      {/* Legend */}
      {activeLabels.length > 0 && (
        <div className="muscle-legend">
          {activeLabels.map((label) => (
            <div key={label} className="muscle-legend-item">
              <div className="muscle-legend-dot" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
