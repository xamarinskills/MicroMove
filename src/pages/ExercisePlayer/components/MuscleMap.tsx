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

  // Piriformis stretch specific mappings
  piriformis:             'mm-glutes',
  gluteus_maximus:        'mm-glutes',
  gluteus_medius:         'mm-glutes',
  gluteal_group:          'mm-glutes',
  hip_external_rotators:  'mm-glutes',
  hip_internal_rotators:  'mm-glutes',
  hip_abductors:          'mm-glutes',
  hip_adductors:          'mm-hip-flexors',
  hips:                   'mm-hip-flexors',
  tensor_fasciae_latae:   'mm-hip-flexors',
  iliacus:                'mm-hip-flexors',
  iliopsoas:              'mm-hip-flexors',

  // Neck & Upper Back extensions
  cervical_rotators:      'mm-neck',
  cervical_extensors:     'mm-neck',
  deep_neck_flexors:      'mm-neck',
  suboccipitals:          'mm-neck',
  neck:                   'mm-neck',
  scalenes:               'mm-neck',
  upper_back:             'mm-trapezius',
  middle_trapezius:       'mm-trapezius',
  lower_trapezius:        'mm-trapezius',
  thoracic_rotators:      'mm-trapezius',
  thoracic_extensors:     'mm-trapezius',
  thoracic_erectors:      'mm-trapezius',
  spine:                  'mm-erector-spinae',
  spinal_extensors:       'mm-erector-spinae',

  // Lower Back & Core extensions
  lumbar_erectors:        'mm-erector-spinae',
  lumbar_multifidus:      'mm-erector-spinae',
  quadratus_lumborum:     'mm-erector-spinae',
  lumbar_stabilisers:     'mm-erector-spinae',
  core:                   'mm-transverse-abdominis',

  // Shoulders & Arms extensions
  posterior_deltoid:      'mm-deltoids',
  posterior_capsule:      'mm-deltoids',
  anterior_deltoid:       'mm-deltoids',
  rear_deltoid:           'mm-deltoids',
  infraspinatus:          'mm-rotator-cuff',
  teres_minor:            'mm-rotator-cuff',
  serratus_anterior:      'mm-chest',
  pectorals_major:        'mm-chest',
  pectorals_minor:        'mm-chest',

  // Wrists & Forearms extensions
  wrists:                 'mm-wrist-flexors',
  extensor_group:         'mm-wrist-flexors',
  forearm_pronators:      'mm-wrist-flexors',
  forearm_supinators:     'mm-wrist-flexors',
  flexor_digitorum:       'mm-wrist-flexors',
  flexor_digitorum_superficialis: 'mm-wrist-flexors',
  flexor_digitorum_profundus: 'mm-wrist-flexors',
  extensor_digitorum:     'mm-wrist-flexors',
  extensor_carpi_radialis: 'mm-wrist-flexors',
  extensor_carpi_ulnaris: 'mm-wrist-flexors',
  flexor_carpi_radialis:  'mm-wrist-flexors',
  flexor_carpi_ulnaris:   'mm-wrist-flexors',
  brachioradialis:        'mm-wrist-flexors',
  pronator_teres:         'mm-wrist-flexors',
  palmaris_longus:        'mm-wrist-flexors',
  wrist_intrinsics:       'mm-wrist-flexors',
  hand_intrinsics:        'mm-wrist-flexors',
  interossei:             'mm-wrist-flexors',
  lumbricales:            'mm-wrist-flexors',

  // Legs & Calves extensions
  semitendinosus:         'mm-hamstrings',
  semimembranosus:        'mm-hamstrings',
  biceps_femoris:         'mm-hamstrings',
  rectus_femoris:         'mm-quadriceps',
  vastus_lateralis:       'mm-quadriceps',
  vastus_medialis:        'mm-quadriceps',
  vastus_intermedius:     'mm-quadriceps',
  gastrocnemius:          'mm-calves',
  soleus:                 'mm-calves',
  peroneals:              'mm-calves',
  tibialis_anterior:      'mm-calves',
  lower_legs:             'mm-calves',
  plantar_fascia:         'mm-calves',

  // Eyes & Mind
  eyes:                   'mm-neck',
  extraocular_muscles:    'mm-neck',
  orbicularis_oculi:      'mm-neck',
  ciliary_muscle:         'mm-neck',
  lateral_rectus:         'mm-neck',
  medial_rectus:          'mm-neck',
  superior_rectus:        'mm-neck',
  inferior_rectus:        'mm-neck',
  intercostals:           'mm-chest',
  accessory_breathing_muscles: 'mm-chest',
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

  // Extended labels
  piriformis:             'Glutes (Piriformis)',
  gluteus_maximus:        'Glutes',
  gluteus_medius:         'Glutes',
  gluteal_group:          'Glutes',
  hip_external_rotators:  'Hips/Glutes',
  hip_internal_rotators:  'Hips/Glutes',
  hip_abductors:          'Hips/Glutes',
  hip_adductors:          'Inner Thighs',
  hips:                   'Hips',
  tensor_fasciae_latae:   'Hips',
  iliacus:                'Hip Flexors',
  iliopsoas:              'Hip Flexors',
  cervical_rotators:      'Neck',
  cervical_extensors:     'Neck',
  deep_neck_flexors:      'Neck',
  suboccipitals:          'Neck',
  neck:                   'Neck',
  scalenes:               'Neck',
  upper_back:             'Upper Back',
  middle_trapezius:       'Upper Back',
  lower_trapezius:        'Upper Back',
  thoracic_rotators:      'Upper Back',
  thoracic_extensors:     'Upper Back',
  thoracic_erectors:      'Upper Back',
  spine:                  'Spines/Back',
  spinal_extensors:       'Spines/Back',
  lumbar_erectors:        'Lower Back',
  lumbar_multifidus:      'Lower Back',
  quadratus_lumborum:     'Lower Back',
  lumbar_stabilisers:     'Lower Back',
  core:                   'Core',
  posterior_deltoid:      'Shoulders',
  posterior_capsule:      'Shoulders',
  anterior_deltoid:       'Shoulders',
  rear_deltoid:           'Shoulders',
  infraspinatus:          'Rotator Cuff',
  teres_minor:            'Rotator Cuff',
  serratus_anterior:      'Chest',
  pectorals_major:        'Chest',
  pectorals_minor:        'Chest',
  wrists:                 'Wrists',
  extensor_group:         'Forearms',
  forearm_pronators:      'Forearms',
  forearm_supinators:     'Forearms',
  flexor_digitorum:       'Forearms',
  flexor_digitorum_superficialis: 'Forearms',
  flexor_digitorum_profundus: 'Forearms',
  extensor_digitorum:     'Forearms',
  extensor_carpi_radialis: 'Forearms',
  extensor_carpi_ulnaris: 'Forearms',
  flexor_carpi_radialis:  'Forearms',
  flexor_carpi_ulnaris:   'Forearms',
  brachioradialis:        'Forearms',
  pronator_teres:         'Forearms',
  palmaris_longus:        'Forearms',
  wrist_intrinsics:       'Hands/Wrists',
  hand_intrinsics:        'Hands/Wrists',
  interossei:             'Hands/Wrists',
  lumbricales:            'Hands/Wrists',
  semitendinosus:         'Hamstrings',
  semimembranosus:        'Hamstrings',
  biceps_femoris:         'Hamstrings',
  rectus_femoris:         'Quads',
  vastus_lateralis:       'Quads',
  vastus_medialis:        'Quads',
  vastus_intermedius:     'Quads',
  gastrocnemius:          'Calves',
  soleus:                 'Calves',
  peroneals:              'Calves',
  tibialis_anterior:      'Shin/Calves',
  lower_legs:             'Calves',
  plantar_fascia:         'Feet/Calves',
  eyes:                   'Eyes',
  extraocular_muscles:    'Eyes',
  orbicularis_oculi:      'Eyes',
  ciliary_muscle:         'Eyes',
  lateral_rectus:         'Eyes',
  medial_rectus:          'Eyes',
  superior_rectus:        'Eyes',
  inferior_rectus:        'Eyes',
  intercostals:           'Chest/Core',
  accessory_breathing_muscles: 'Chest/Core',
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
