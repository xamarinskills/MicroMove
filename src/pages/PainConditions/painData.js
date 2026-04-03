export const conditions = [
  // NECK & SHOULDERS (zone: upper)
  {
    id: 1,
    zone: 'upper',
    cat: 'upper',
    emoji: '🦒',
    name: 'Tech Neck',
    alias: 'Cervical Forward Head Posture',
    severity: 'high',
    cause: 'Leaning your head forward to look at a screen adds up to 60 lbs of compressive force on the cervical spine. Every inch forward doubles the effective weight your neck must support.',
    fullCause: '<strong>Forward head posture</strong> shifts the head\'s center of mass in front of the spine. Each inch adds ~10 lbs of load — at 3 inches forward (typical desk posture), that\'s 42 extra pounds on your cervical spine all day long.',
    tags: ['Cervical Spine', 'Posture', 'Headaches', 'Most Common'],
    solutions: [
      { icon: '🖥️', name: 'Raise your monitor to eye level', desc: 'Use a stand or stack books — your screen top should be at or slightly below eye level.' },
      { icon: '🎯', name: 'Chin Tucks every 30 minutes', desc: 'Pull chin straight back (making a "double chin"). Hold 5 sec, repeat 10×. Decompresses cervical spine.' },
      { icon: '🏋️', name: 'Strengthen the deep neck flexors', desc: 'These small muscles behind the cervical spine are the long-term fix. Chin tucks + nodding exercises rebuild them.' }
    ],
    exercises: [
      { emoji: '🦒', name: 'Chin Tucks', dur: '45s' },
      { emoji: '↔️', name: 'Neck Side Stretch', dur: '30s' },
      { emoji: '🌊', name: 'Neck Half Circles', dur: '45s' },
      { emoji: '💪', name: 'Face Pulls', dur: '60s' }
    ],
    warning: '⚠️ See a doctor if you experience numbness, tingling, or weakness radiating down your arm — this may indicate cervical radiculopathy requiring imaging.',
    stats: [
      { val: '60 lbs', label: 'Extra load' },
      { val: '#1', label: 'Most common' },
      { val: '92%', label: 'Preventable' }
    ]
  },
  {
    id: 2,
    zone: 'upper',
    cat: 'upper',
    emoji: '🧊',
    name: 'Frozen Shoulder',
    alias: 'Adhesive Capsulitis',
    severity: 'high',
    cause: 'Rounded shoulders from prolonged forward arm reach at a keyboard restrict the shoulder joint capsule. Lack of movement causes the capsule to thicken and stiffen.',
    fullCause: '<strong>Repeated protraction of the shoulders</strong> (reaching forward to type) overloads the anterior capsule while the posterior capsule shortens. Without regular range-of-motion work, adhesions form in the joint capsule.',
    tags: ['Shoulder Joint', 'Range of Motion', 'Capsule'],
    solutions: [
      { icon: '🔄', name: 'Shoulder rolls daily', desc: '10 backward rolls every 30 minutes keeps the joint mobile and prevents capsule adhesions.' },
      { icon: '🧗', name: 'Wall Angel slides', desc: 'The #1 exercise for restoring shoulder mobility — slide arms up and down a wall to mobilize the full capsule.' },
      { icon: '⚕️', name: 'Physiotherapy if pain persists', desc: 'Corticosteroid injections + guided ROM exercises are standard treatment for active frozen shoulder.' }
    ],
    exercises: [
      { emoji: '🔄', name: 'Shoulder Rolls', dur: '45s' },
      { emoji: '🧗', name: 'Wall Angels', dur: '60s' },
      { emoji: '🎪', name: 'Doorway Opener', dur: '30s' },
      { emoji: '💪', name: 'Shoulder Blade Squeeze', dur: '60s' }
    ],
    warning: '⚠️ See a doctor if you cannot raise your arm above shoulder height or significant pain persists beyond 2 weeks despite exercise.',
    stats: [
      { val: '6mo', label: 'Avg duration' },
      { val: '5%', label: 'Adults affected' },
      { val: '70%', label: 'Preventable' }
    ]
  },
  {
    id: 3,
    zone: 'upper',
    cat: 'upper',
    emoji: '⚡',
    name: 'Thoracic Outlet Syndrome',
    alias: 'TOS — Nerve/Vascular Compression',
    severity: 'high',
    cause: 'Slouching collapses the space between the collarbone and first rib, compressing the nerves and blood vessels (brachial plexus) that run to your arm.',
    fullCause: '<strong>Forward head posture and rounded shoulders</strong> reduce the thoracic outlet — the narrow passage between the clavicle and first rib. This compresses the brachial plexus and subclavian vessels, causing pain and paresthesia down the arm.',
    tags: ['Nerves', 'Brachial Plexus', 'Numbness'],
    solutions: [
      { icon: '🎯', name: 'Posture correction first', desc: 'Fix the root cause — raise your screen, pull shoulders back, strengthen scapular stabilizers.' },
      { icon: '🔴', name: 'Avoid heavy bags on one shoulder', desc: 'Asymmetric loading compresses the outlet further. Switch to a backpack.' },
      { icon: '🏋️', name: 'Scalene and pec minor stretches', desc: 'These muscles often entrap the plexus. Doorway stretch + neck lateral flexion with arm depressed.' }
    ],
    exercises: [
      { emoji: '🎯', name: 'Doorway Chest Opener', dur: '30s' },
      { emoji: '🏋️', name: 'Shoulder Blade Squeeze', dur: '60s' },
      { emoji: '↔️', name: 'Neck Side Stretch', dur: '30s' },
      { emoji: '🔄', name: 'Shoulder Rolls', dur: '45s' }
    ],
    warning: '⚠️ Tingling in the pinky/ring finger + arm weakness = urgent evaluation. Vascular TOS (cold, discolored arm) needs emergency assessment.',
    stats: [
      { val: 'Nerve', label: 'Type: Neurogenic' },
      { val: 'Rare', label: 'Prevalence' },
      { val: '↑3×', label: 'Desk workers' }
    ]
  },
  {
    id: 4,
    zone: 'upper',
    cat: 'upper',
    emoji: '💢',
    name: 'Tension Headaches',
    alias: 'Cervicogenic Headache',
    severity: 'medium',
    cause: 'Tight neck and upper trapezius muscles from sustained poor posture compress the suboccipital nerves, causing pain that radiates from the base of the skull to the forehead.',
    fullCause: '<strong>Sustained isometric tension</strong> in the trapezius, sternocleidomastoid, and suboccipital muscles creates trigger points that refer pain to the head. Dehydration and screen glare compound the effect.',
    tags: ['Headaches', 'Trigger Points', 'Suboccipital'],
    solutions: [
      { icon: '💧', name: 'Drink 2–3L of water daily', desc: 'Dehydration is one of the most common and overlooked triggers for tension headaches.' },
      { icon: '🔄', name: 'Suboccipital release', desc: 'Press fingertips at the base of your skull. Hold gentle sustained pressure for 60 seconds.' },
      { icon: '😎', name: 'Apply the 20-20-20 rule', desc: 'Reducing eye strain reduces the secondary headache trigger caused by ciliary muscle overuse.' }
    ],
    exercises: [
      { emoji: '🦒', name: 'Chin Tucks', dur: '45s' },
      { emoji: '↔️', name: 'Neck Side Stretch', dur: '30s' },
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '🔄', name: 'Shoulder Rolls', dur: '45s' }
    ],
    warning: '⚠️ See a doctor for sudden severe headache ("thunderclap"), headache with fever/stiff neck, or first-ever severe headache.',
    stats: [
      { val: '78%', label: 'Desk workers' },
      { val: '2–4×', label: 'Per week avg' },
      { val: '↓60%', label: 'With breaks' }
    ]
  },
  {
    id: 5,
    zone: 'upper',
    cat: 'upper',
    emoji: '🎯',
    name: 'Rounded Shoulders',
    alias: 'Protracted Scapulae',
    severity: 'medium',
    cause: 'Constant forward reach to a keyboard tightens the pectoral muscles and weakens the rhomboids and mid-trapezius, pulling the shoulders into a permanently rounded position.',
    fullCause: '<strong>The pec minor shortens</strong> from sustained protraction, pulling the scapula into a tilted, winged position. Meanwhile the rhomboids and lower traps become inhibited from disuse — a muscular imbalance that worsens progressively.',
    tags: ['Posture', 'Pectorals', 'Rhomboids', 'Scapula'],
    solutions: [
      { icon: '💪', name: 'Strengthen rear deltoids', desc: '"Face pulls" and "W-raises" directly counteract the imbalance — 3×15 reps daily.' },
      { icon: '🚪', name: 'Pec minor stretch twice daily', desc: 'Doorway chest stretch at mid-chest height, 3 × 20 second holds each side.' },
      { icon: '🖥️', name: 'Use an external keyboard', desc: 'Wider key spacing allows elbows to stay closer to the body, reducing shoulder protraction.' }
    ],
    exercises: [
      { emoji: '🏋️', name: 'Shoulder Blade Squeeze', dur: '60s' },
      { emoji: '🧗', name: 'Wall Angels', dur: '60s' },
      { emoji: '🎯', name: 'Doorway Chest Opener', dur: '30s' },
      { emoji: '💪', name: 'Face Pulls', dur: '60s' }
    ],
    warning: '⚠️ Persistent scapular winging (shoulder blade protrudes visibly) can indicate serratus anterior weakness — see a physio.',
    stats: [
      { val: '67%', label: 'Office workers' },
      { val: 'Gradual', label: 'Progression' },
      { val: '↓85%', label: 'With exercise' }
    ]
  },
  {
    id: 6,
    zone: 'upper',
    cat: 'upper',
    emoji: '🧠',
    name: 'Cervical Spondylosis',
    alias: 'Neck Arthritis / Disc Degeneration',
    severity: 'high',
    cause: 'Long-term mechanical overload from sustained forward head posture accelerates the degeneration of the cervical discs and facet joints, leading to bone spurs and chronic pain.',
    fullCause: '<strong>Repeated compressive loading</strong> of the cervical discs reduces their water content and height. The vertebral endplates develop osteophytes (bone spurs) that can compress exiting nerve roots.',
    tags: ['Degenerative', 'Discs', 'Bone Spurs', 'Chronic'],
    solutions: [
      { icon: '🏊', name: 'Low-impact activity daily', desc: 'Swimming, walking, and cycling maintain disc hydration and slow degeneration without compressive load.' },
      { icon: '🪑', name: 'Ergonomic chair with headrest', desc: 'Provides cervical support during long sitting sessions to reduce sustained compression.' },
      { icon: '🧘', name: 'Yoga and targeted stretching', desc: 'Gentle cervical mobilization maintains range of motion — avoid aggressive manipulation.' }
    ],
    exercises: [
      { emoji: '🦒', name: 'Chin Tucks', dur: '45s' },
      { emoji: '🌊', name: 'Neck Half Circles', dur: '45s' },
      { emoji: '↔️', name: 'Neck Side Stretch', dur: '30s' },
      { emoji: '🌿', name: 'Thread the Needle', dur: '60s' }
    ],
    warning: '⚠️ Cervical myelopathy (cord compression) signs: clumsy hands, difficulty walking, bladder/bowel changes — seek urgent neurological assessment.',
    stats: [
      { val: '90%', label: 'Adults 60+' },
      { val: 'Slow', label: 'Progression' },
      { val: 'Early', label: 'Prevention key' }
    ]
  },

  // ARMS & HANDS (zone: arm)
  {
    id: 7,
    zone: 'arm',
    cat: 'arm',
    emoji: '🖱️',
    name: 'Carpal Tunnel Syndrome',
    alias: 'Median Nerve Compression',
    severity: 'high',
    cause: 'Repetitive wrist flexion and extension during typing compresses the median nerve in the carpal tunnel, causing numbness, tingling, and pain in the first three fingers.',
    fullCause: '<strong>Sustained wrist extension while typing</strong> increases carpal tunnel pressure from 2.5 mmHg to 30+ mmHg. Over time, the median nerve becomes inflamed and compressed, leading to progressively worsening symptoms.',
    tags: ['Median Nerve', 'Numbness', 'Tingling', 'Most Common'],
    solutions: [
      { icon: '⌨️', name: 'Ergonomic keyboard and wrist rest', desc: 'Keep wrists in neutral — not flexed up. A negative-tilt keyboard is ideal.' },
      { icon: '✋', name: 'Wrist stretches every hour', desc: 'Prayer stretch + wrist extensor stretch held 20 seconds each. Reduces intra-tunnel pressure.' },
      { icon: '🩼', name: 'Night wrist splint if acute', desc: 'Keeps wrist neutral during sleep when most people unconsciously flex the wrist.' }
    ],
    exercises: [
      { emoji: '✋', name: 'Wrist Extensor Stretch', dur: '30s' },
      { emoji: '🙏', name: 'Prayer Stretch', dur: '30s' },
      { emoji: '⭕', name: 'Wrist Circles', dur: '30s' },
      { emoji: '🖐️', name: 'Fist to Fan', dur: '30s' }
    ],
    warning: '⚠️ Constant numbness, weakness in thumb, or muscle wasting at the thumb base = urgent nerve conduction study. Surgery may be needed.',
    stats: [
      { val: '3–6%', label: 'Population' },
      { val: '3×', label: 'More in desk workers' },
      { val: 'Night', label: 'Worst symptoms' }
    ]
  },
  {
    id: 8,
    zone: 'arm',
    cat: 'arm',
    emoji: '🎾',
    name: 'Tennis Elbow',
    alias: 'Lateral Epicondylitis',
    severity: 'medium',
    cause: 'Repetitive forearm extension from constant mouse use overloads the extensor carpi radialis brevis tendon at its attachment on the lateral epicondyle.',
    fullCause: '<strong>Micro-tears accumulate</strong> in the common extensor tendon from repeated gripping and clicking. Unlike the name suggests, 90% of cases are caused by desk work and manual labor, not tennis.',
    tags: ['Tendon', 'Lateral Elbow', 'Mouse Use'],
    solutions: [
      { icon: '🖱️', name: 'Switch to a vertical ergonomic mouse', desc: 'Reduces forearm pronation and extensor loading by 70% compared to standard mouse posture.' },
      { icon: '💪', name: 'Eccentric wrist extension exercises', desc: 'Lower a light dumbbell (or water bottle) slowly 3 sec — eccentric loading is the proven rehab approach.' },
      { icon: '🧊', name: 'Ice for 15 min after aggravating activity', desc: 'Apply wrapped ice pack to lateral elbow. Reduces acute inflammation without medication.' }
    ],
    exercises: [
      { emoji: '🎻', name: 'Forearm Self-Massage', dur: '60s' },
      { emoji: '🎻', name: 'Forearm Extensor Stretch', dur: '30s' },
      { emoji: '✊', name: 'Forearm Extensor Stretch', dur: '30s' },
      { emoji: '⭕', name: 'Wrist Circles', dur: '30s' }
    ],
    warning: '⚠️ See a doctor if pain prevents you from lifting a coffee cup or extends to the wrist. PRP injections and physiotherapy are highly effective.',
    stats: [
      { val: '1–3%', label: 'Population' },
      { val: 'Mouse', label: 'Primary cause' },
      { val: '6–12mo', label: 'Avg recovery' }
    ]
  },
  {
    id: 9,
    zone: 'arm',
    cat: 'arm',
    emoji: '👆',
    name: 'Trigger Finger',
    alias: 'Stenosing Tenosynovitis',
    severity: 'medium',
    cause: 'Repetitive clicking and gripping inflame the tendon sheath in the finger, causing the tendon to catch and "trigger" when the finger bends and straightens.',
    fullCause: '<strong>The A1 pulley at the base of the finger</strong> thickens from chronic irritation, constricting the flexor tendon. The tendon develops a nodule that catches on the pulley with each movement.',
    tags: ['Tendon Sheath', 'Clicking', 'Gripping'],
    solutions: [
      { icon: '🖐️', name: 'Fist to Fan stretch every hour', desc: 'Gentle full-range movement prevents the nodule from adhering to the sheath.' },
      { icon: '🔥', name: 'Warm soaks before work', desc: 'Soak hands in warm water for 5 minutes before beginning keyboard/mouse work.' },
      { icon: '😴', name: 'Rest and avoid repetitive gripping', desc: 'Take keyboard breaks every 20 minutes. Use voice dictation when possible.' }
    ],
    exercises: [
      { emoji: '🖐️', name: 'Fist to Fan', dur: '30s' },
      { emoji: '🔤', name: 'Finger Lifts', dur: '45s' },
      { emoji: '👍', name: 'Thumb Circles', dur: '30s' },
      { emoji: '✋', name: 'Wrist Extensor Stretch', dur: '30s' }
    ],
    warning: '⚠️ If finger is locked in the bent position and cannot straighten, see a doctor same day — a cortisone injection or minor surgery is likely needed.',
    stats: [
      { val: '2%', label: 'Population' },
      { val: '40–60', label: 'Peak age' },
      { val: 'High', label: 'Cursor users' }
    ]
  },
  {
    id: 10,
    zone: 'arm',
    cat: 'arm',
    emoji: '📱',
    name: "De Quervain's Tenosynovitis",
    alias: 'Texting Thumb / Gamer\'s Thumb',
    severity: 'medium',
    cause: 'Excessive smartphone use and mouse gripping inflame the tendons controlling thumb movement (APL and EPB) where they pass through the first dorsal compartment at the wrist.',
    fullCause: '<strong>Repetitive pinch-grip and thumb extension</strong> from scrolling, clicking, and texting creates friction-based inflammation in the confined tendon sheath at the radial styloid.',
    tags: ['Thumb', 'Texting', 'Radial Wrist Pain'],
    solutions: [
      { icon: '👍', name: 'Thumb circles and stretches', desc: 'Gentle ROM keeps the tendon gliding. Avoid aggressive stretching during acute pain.' },
      { icon: '🧊', name: 'Ice 10 min, 3× daily during flares', desc: 'Apply wrapped ice to the radial wrist to control the acute inflammatory response.' },
      { icon: '🩼', name: 'Thumb spica splint at night', desc: 'Immobilizes the CMC joint during sleep to allow healing. Available at pharmacies.' }
    ],
    exercises: [
      { emoji: '👍', name: 'Thumb Circles', dur: '30s' },
      { emoji: '🖐️', name: 'Fist to Fan', dur: '30s' },
      { emoji: '🔤', name: 'Finger Lifts', dur: '45s' },
      { emoji: '✋', name: 'Wrist Extensor Stretch', dur: '30s' }
    ],
    warning: "⚠️ Positive Finkelstein's test (sharp pain when you tuck thumb in fist and bend wrist down) = likely De Quervain's. Cortisone injection is very effective.",
    stats: [
      { val: 'Radial', label: 'Wrist pain site' },
      { val: 'Female', label: '3× more common' },
      { val: 'Acute', label: 'Onset pattern' }
    ]
  },
  {
    id: 11,
    zone: 'arm',
    cat: 'arm',
    emoji: '🦾',
    name: 'Wrist Tendonitis',
    alias: 'Flexor / Extensor Tendinopathy',
    severity: 'low',
    cause: 'Continuous typing without wrist support creates micro-trauma in the flexor and extensor tendons at the wrist. Unlike carpal tunnel, pain is diffuse along the tendon rather than in specific fingers.',
    fullCause: '<strong>Repetitive sub-maximal loading</strong> of the wrist tendons exceeds their recovery capacity, creating a state of chronic tendinopathy. The tendons become thickened and fail to heal between sessions.',
    tags: ['Tendons', 'Wrist Pain', 'Typing'],
    solutions: [
      { icon: '🪑', name: 'Wrist rest pad at your keyboard', desc: 'Gel wrist rest keeps the wrist in neutral alignment and off hard desk edges.' },
      { icon: '⭕', name: 'Wrist circles at every break', desc: 'Full-range rotation lubricates the tendon sheath with synovial fluid.' },
      { icon: '💪', name: 'Eccentric loading protocol', desc: 'Slow resistance exercises (e.g., lowering a water bottle) stimulate tendon remodeling.' }
    ],
    exercises: [
      { emoji: '⭕', name: 'Wrist Circles', dur: '30s' },
      { emoji: '🙏', name: 'Prayer Stretch', dur: '30s' },
      { emoji: '✋', name: 'Wrist Extensor Stretch', dur: '30s' },
      { emoji: '🎻', name: 'Forearm Self-Massage', dur: '60s' }
    ],
    warning: '⚠️ If wrist pain wakes you at night or prevents you from typing for more than 10 minutes, see a physiotherapist — chronic tendinopathy needs structured loading rehab.',
    stats: [
      { val: 'Gradual', label: 'Onset' },
      { val: 'Both', label: 'Flexors & extensors' },
      { val: 'Rest', label: 'Key treatment' }
    ]
  },

  // BACK (zone: back)
  {
    id: 12,
    zone: 'back',
    cat: 'back',
    emoji: '🔥',
    name: 'Lumbar Pain',
    alias: 'Lower Back Pain / Lumbar Strain',
    severity: 'high',
    cause: 'Sitting in a posterior pelvic tilt (slumping) flattens the lumbar lordosis and compresses the anterior discs. 8 hours of this daily causes cumulative damage to the discs, facets, and posterior ligaments.',
    fullCause: '<strong>Slumping shifts load</strong> from the intervertebral discs\' nucleus to the posterior annulus and facet joints. Intradiscal pressure is 40% higher in a slumped sitting position vs. standing.',
    tags: ['Lumbar Discs', 'Posture', 'Core Weakness'],
    solutions: [
      { icon: '🪑', name: 'Lumbar support cushion', desc: 'Maintains the lumbar lordosis in a seated position. Move it when you move — reset every sitting session.' },
      { icon: '🏃', name: 'Stand and walk 5 minutes every hour', desc: 'Breaks the compressive load cycle. Alternating sitting and standing drops disc pressure by 30%.' },
      { icon: '💪', name: 'Core strengthening 3× per week', desc: 'Dead bug, bird-dog, and pallof press stabilize the lumbar spine against dynamic loads.' }
    ],
    exercises: [
      { emoji: '🐈', name: 'Seated Cat-Cow', dur: '60s' },
      { emoji: '🎸', name: 'Pelvic Tilts', dur: '60s' },
      { emoji: '🌅', name: 'Standing Backbend', dur: '30s' },
      { emoji: '⚡', name: 'Glute Bridge', dur: '60s' }
    ],
    warning: '⚠️ Back pain radiating below the knee, or bladder/bowel dysfunction alongside back pain = urgent medical evaluation — possible cauda equina syndrome.',
    stats: [
      { val: '80%', label: 'Lifetime prevalence' },
      { val: '#1', label: 'Disability cause' },
      { val: '↓50%', label: 'With micro-breaks' }
    ]
  },
  {
    id: 13,
    zone: 'back',
    cat: 'back',
    emoji: '💥',
    name: 'Herniated / Slipped Disc',
    alias: 'Disc Herniation / Prolapse',
    severity: 'high',
    cause: 'Sustained lumbar flexion (slumping) increases pressure on the disc nucleus, which can force the inner disc material (nucleus pulposus) through a tear in the outer annulus, pressing on adjacent nerves.',
    fullCause: '<strong>Intradiscal pressure is highest during sustained flexion</strong> — exactly the position of desk sitting. Repeated cycles of high pressure eventually cause annular tears and nuclear migration, typically at L4-L5 or L5-S1.',
    tags: ['Disc', 'Nerve Compression', 'L4-L5', 'L5-S1'],
    solutions: [
      { icon: '🚶', name: 'Walk regularly — avoid prolonged sitting', desc: 'Walking is the #1 evidence-based treatment for disc herniation. Aim for 30 min/day.' },
      { icon: '📐', name: 'McKenzie extension exercises', desc: 'Press-ups lying face down (in acute phase) centralize the disc material. Consult a physiotherapist.' },
      { icon: '🏊', name: 'Swimming and water therapy', desc: 'Unloads the spine while maintaining mobility and cardiovascular conditioning.' }
    ],
    exercises: [
      { emoji: '🌅', name: 'Standing Backbend', dur: '30s' },
      { emoji: '🌿', name: 'Forward Fold Hang', dur: '45s' },
      { emoji: '🐈', name: 'Seated Cat-Cow', dur: '60s' },
      { emoji: '🌊', name: 'Side Bend Stretch', dur: '45s' }
    ],
    warning: '⚠️ Leg weakness, foot drop, or loss of bladder/bowel control alongside back pain = EMERGENCY. Go to A&E immediately — surgical decompression may be needed.',
    stats: [
      { val: '5–20%', label: 'Population affected' },
      { val: 'L4–S1', label: 'Most common level' },
      { val: '90%', label: 'Resolve conservatively' }
    ]
  },
  {
    id: 14,
    zone: 'back',
    cat: 'back',
    emoji: '⚡',
    name: 'Sciatica',
    alias: 'Sciatic Nerve Radiculopathy',
    severity: 'high',
    cause: 'A herniated lumbar disc or tight piriformis muscle compresses the sciatic nerve (L4-S3), causing pain, tingling, or numbness that shoots from the lower back down one leg, sometimes to the foot.',
    fullCause: '<strong>The sciatic nerve exits the lumbar spine</strong> through the sciatic notch. Disc material or piriformis spasm at this level compresses it, producing the classic dermatomal pain pattern down the posterior leg.',
    tags: ['Sciatic Nerve', 'Leg Pain', 'Radiculopathy'],
    solutions: [
      { icon: '🧘', name: 'Piriformis stretch daily', desc: 'Figure-4 stretch (ankle over opposite knee) directly targets the muscle most often involved in sciatic compression.' },
      { icon: '👛', name: "Don't sit on your wallet", desc: 'A wallet in the back pocket tilts the pelvis asymmetrically and can compress the sciatic nerve directly.' },
      { icon: '🚶', name: 'Walk every 30 minutes', desc: 'Movement pumps fluid through the spinal discs and reduces nerve root compression.' }
    ],
    exercises: [
      { emoji: '🔵', name: 'Pigeon Pose (Chair)', dur: '60s' },
      { emoji: '🦵', name: 'Hip Flexor Lunge', dur: '60s' },
      { emoji: '🎯', name: 'Seated Leg Lifts', dur: '60s' },
      { emoji: '🐈', name: 'Seated Cat-Cow', dur: '60s' }
    ],
    warning: '⚠️ Leg weakness, inability to walk on heels or toes, or saddle (groin/inner thigh) numbness = urgent spinal assessment.',
    stats: [
      { val: '40%', label: 'Lifetime risk' },
      { val: 'One-sided', label: 'Typically' },
      { val: '6–12wk', label: 'Typical resolution' }
    ]
  },
  {
    id: 15,
    zone: 'back',
    cat: 'back',
    emoji: '🌀',
    name: 'Thoracic Pain',
    alias: 'Upper Back Pain / Kyphosis',
    severity: 'medium',
    cause: 'Hunching over a screen rounds the thoracic spine into an exaggerated kyphosis, stretching the posterior spinal ligaments and compressing the anterior vertebral bodies and costovertebral joints.',
    fullCause: '<strong>Sustained thoracic flexion</strong> elongates and weakens the posterior chain (erector spinae, rhomboids) while tightening the anterior chain (pec minor, anterior scalenes). The result is a progressive, structural rounding.',
    tags: ['Thoracic Kyphosis', 'Upper Back', 'Posture'],
    solutions: [
      { icon: '🧱', name: 'Foam roller thoracic extension', desc: 'Place a foam roller perpendicular to the spine at mid-back. Extend over it for 30 seconds at each level.' },
      { icon: '🏋️', name: 'Row exercises 3× per week', desc: 'Cable rows, face pulls, and band pull-aparts directly strengthen the weakened posterior chain.' },
      { icon: '🪑', name: 'Use a posture corrector brace', desc: 'Provides proprioceptive feedback to train thoracic extension posture. Use 1–2 hours/day to build awareness.' }
    ],
    exercises: [
      { emoji: '🌿', name: 'Thread the Needle', dur: '60s' },
      { emoji: '🌀', name: 'Seated Spinal Twist', dur: '45s' },
      { emoji: '🌅', name: 'Standing Backbend', dur: '30s' },
      { emoji: '🧱', name: 'Desk Push-Up', dur: '60s' }
    ],
    warning: '⚠️ Thoracic pain with rib-cage pain, difficulty breathing, or fever can indicate non-musculoskeletal causes — seek medical evaluation.',
    stats: [
      { val: '55%', label: 'Desk workers' },
      { val: 'Gradual', label: 'Onset' },
      { val: 'Posture', label: 'Primary fix' }
    ]
  },
  {
    id: 16,
    zone: 'back',
    cat: 'back',
    emoji: '💫',
    name: 'Degenerative Disc Disease',
    alias: 'DDD / Spondylosis',
    severity: 'medium',
    cause: 'Long-term sedentary lifestyle reduces the nutrient diffusion into spinal discs (which have no blood supply). Discs slowly lose water content, height, and shock-absorbing ability over years.',
    fullCause: '<strong>Spinal discs receive nutrients through diffusion</strong> driven by movement and load cycling. Sustained static postures reduce this diffusion, accelerating desiccation and fibrous changes in the disc.',
    tags: ['Chronic', 'Discs', 'Degenerative', 'Long-Term'],
    solutions: [
      { icon: '🏊', name: 'Swimming 2–3× per week', desc: 'Axial unloading while maintaining motion — ideal for DDD. Backstroke specifically mobilizes the lumbar spine.' },
      { icon: '🧘', name: 'Daily yoga practice', desc: 'Evidence shows yoga reduces DDD pain scores more than standard physical therapy alone.' },
      { icon: '⚖️', name: 'Maintain healthy body weight', desc: 'Each pound of body weight adds 4 lbs of compressive load on lumbar discs. BMI <25 is protective.' }
    ],
    exercises: [
      { emoji: '🐈', name: 'Seated Cat-Cow', dur: '60s' },
      { emoji: '🎸', name: 'Pelvic Tilts', dur: '60s' },
      { emoji: '🌿', name: 'Forward Fold Hang', dur: '45s' },
      { emoji: '🌊', name: 'Side Bend Stretch', dur: '45s' }
    ],
    warning: '⚠️ DDD is a radiological diagnosis — not all imaging findings cause pain. Avoid surgery unless conservative treatment fails for 6+ months AND you have neurological signs.',
    stats: [
      { val: 'Lifetime', label: 'Progressive' },
      { val: 'L4–L5', label: 'Most common level' },
      { val: 'Exercise', label: '#1 treatment' }
    ]
  },
  {
    id: 17,
    zone: 'back',
    cat: 'back',
    emoji: '💀',
    name: 'Dead Butt Syndrome',
    alias: 'Gluteal Amnesia / Dormant Glute Inhibition',
    severity: 'medium',
    cause: 'Prolonged sitting compresses and inhibits the gluteal muscles, which eventually "forget" how to fire properly. This triggers a cascade of compensatory dysfunction causing knee, hip, and lower back pain.',
    fullCause: '<strong>Neural inhibition of the glutes</strong> from sustained compression and hip flexion shortening causes the TFL, piriformis, and hamstrings to compensate. This alters gait mechanics and loads the lumbar spine asymmetrically.',
    tags: ['Glutes', 'Inhibition', 'Compensation', 'Cascade'],
    solutions: [
      { icon: '💪', name: 'Glute bridges 3× daily', desc: '10 reps with 3-second holds re-establishes the gluteal motor pattern. Do them before walking to "activate" the glutes.' },
      { icon: '🧗', name: 'Squats at your desk', desc: '"Mini squats" — stand up, sit down slowly without hands, 10 reps. Multiple times per day.' },
      { icon: '🚶', name: 'Take the stairs always', desc: 'Stair climbing preferentially recruits the glutes over quads — a daily natural glute activation.' }
    ],
    exercises: [
      { emoji: '💥', name: 'Glute Squeezes', dur: '60s' },
      { emoji: '⚡', name: 'Glute Bridge (Chair)', dur: '60s' },
      { emoji: '🚶', name: 'Mini Squats', dur: '60s' },
      { emoji: '🦵', name: 'Hip Flexor Lunge', dur: '60s' }
    ],
    warning: '⚠️ Persistent knee pain, hip pain, or IT band issues alongside weak glutes = see a sports physiotherapist for a full movement screen and gait analysis.',
    stats: [
      { val: 'Very', label: 'Common (silent)' },
      { val: 'Cascade', label: 'Effect' },
      { val: 'Fast', label: 'To fix with activation' }
    ]
  },

  // HIPS & LEGS (zone: hip)
  {
    id: 18,
    zone: 'hip',
    cat: 'hip',
    emoji: '🦵',
    name: 'Hip Flexor Tightness',
    alias: 'Iliopsoas Shortening',
    severity: 'medium',
    cause: 'Sitting keeps the hip flexors (psoas, iliacus, rectus femoris) in a perpetually shortened position. After 6–8 hours, the muscle fibers remodel at this shorter length, chronically pulling the pelvis forward.',
    fullCause: '<strong>Sarcomere loss</strong> occurs in the iliopsoas during sustained hip flexion — the muscle literally loses contractile units to adapt to the shortened position. This anterior pelvic tilt compresses the lumbar spine and deactivates the glutes.',
    tags: ['Iliopsoas', 'Psoas', 'Pelvis', 'Lower Back'],
    solutions: [
      { icon: '🦵', name: 'Hip flexor lunge stretch, 3× daily', desc: 'Step back, tuck pelvis slightly, lean gently forward. Hold 30 seconds. The most important desk stretch.' },
      { icon: '🖥️', name: 'Use a standing desk for 2 hours', desc: 'Alternating between sitting and standing prevents the cumulative shortening effect.' },
      { icon: '🚶', name: 'Walk 10 minutes after every 60 min seated', desc: 'Active hip extension during walking stretches the psoas dynamically.' }
    ],
    exercises: [
      { emoji: '🦵', name: 'Hip Flexor Lunge', dur: '60s' },
      { emoji: '🌅', name: 'Standing Hip Flexor Pulse', dur: '60s' },
      { emoji: '🔵', name: 'Pigeon Pose (Chair)', dur: '60s' },
      { emoji: '💥', name: 'Glute Squeezes', dur: '60s' }
    ],
    warning: '⚠️ Groin pain radiating to the inner thigh or hip clicking with pain (hip impingement) should be assessed by a physiotherapist or sports physician.',
    stats: [
      { val: 'Nearly', label: 'Universal in desk workers' },
      { val: 'Insidious', label: 'Onset' },
      { val: 'Daily', label: 'Stretching required' }
    ]
  },
  {
    id: 19,
    zone: 'hip',
    cat: 'hip',
    emoji: '🔵',
    name: 'Piriformis Syndrome',
    alias: 'Pseudo-Sciatica',
    severity: 'medium',
    cause: 'The piriformis muscle, deep in the buttock, becomes tight and hypertrophied from sitting. It compresses the sciatic nerve as it passes through or beneath the muscle, mimicking disc-based sciatica.',
    fullCause: '<strong>The piriformis stabilizes the femur during sitting</strong>, but sustained static load causes it to shorten. In 15% of the population, the sciatic nerve passes directly through the muscle, making compression more likely.',
    tags: ['Piriformis', 'Sciatic', 'Deep Glute', 'Buttock Pain'],
    solutions: [
      { icon: '🔵', name: 'Figure-4 piriformis stretch 3× daily', desc: 'Ankle over opposite knee. Lean gently forward. Hold 30 seconds. The most direct treatment available.' },
      { icon: '🪵', name: 'Foam roll the piriformis', desc: 'Sit on the roller, cross ankle over knee, slowly roll the deep external rotators. 90 seconds each side.' },
      { icon: '🚫', name: 'Avoid sitting cross-legged', desc: 'Cross-legged sitting internally rotates the femur and compresses the piriformis — a major aggravator.' }
    ],
    exercises: [
      { emoji: '🔵', name: 'Pigeon Pose (Chair)', dur: '60s' },
      { emoji: '🦋', name: 'Butterfly Hip Opener', dur: '60s' },
      { emoji: '💥', name: 'Glute Squeezes', dur: '60s' },
      { emoji: '🌅', name: 'Hip Circles', dur: '45s' }
    ],
    warning: '⚠️ If pain is constant, worsens significantly at night, or you experience progressive leg weakness, MRI to rule out disc herniation is warranted.',
    stats: [
      { val: '15%', label: 'Have variant anatomy' },
      { val: 'Buttock', label: 'Pain location' },
      { val: 'Stretching', label: 'Primary treatment' }
    ]
  },
  {
    id: 20,
    zone: 'hip',
    cat: 'hip',
    emoji: '🦶',
    name: 'Ankle Swelling (Edema)',
    alias: 'Dependent Edema / Venous Stasis',
    severity: 'low',
    cause: 'Sitting immobile allows hydrostatic pressure to drive fluid out of leg capillaries into surrounding tissue. Without the calf muscle pump working, fluid pools in the ankles and feet.',
    fullCause: '<strong>The calf muscle pump</strong> — the gastrocnemius and soleus contracting during walking — is responsible for returning 40% of venous blood from the legs to the heart. Inactivity eliminates this, causing venous pooling.',
    tags: ['Circulation', 'Venous Return', 'Edema', 'Ankles'],
    solutions: [
      { icon: '🦶', name: 'Ankle pumps every 30 minutes', desc: '15 reps of toe up, toe down. Takes 30 seconds. Activates the calf pump completely.' },
      { icon: '🧦', name: 'Compression stockings (15–20 mmHg)', desc: 'Graduated compression supports the veins and prevents fluid pooling during long sitting sessions.' },
      { icon: '🫀', name: 'Elevate feet when possible', desc: 'Rest feet on a footrest or elevated surface to use gravity to assist venous return.' }
    ],
    exercises: [
      { emoji: '🦶', name: 'Ankle Pumps', dur: '45s' },
      { emoji: '🌊', name: 'Ankle Circles', dur: '30s' },
      { emoji: '🎪', name: 'Calf Raises', dur: '60s' },
      { emoji: '🏃', name: 'Seated Marching', dur: '60s' }
    ],
    warning: '⚠️ Sudden onset unilateral (one-leg) swelling, warmth, and redness = possible DVT. Seek same-day medical attention.',
    stats: [
      { val: '1 in 3', label: 'Desk workers affected' },
      { val: 'Bilateral', label: 'Typical presentation' },
      { val: 'Fast', label: 'Response to pumps' }
    ]
  },
  {
    id: 21,
    zone: 'hip',
    cat: 'hip',
    emoji: '🩸',
    name: 'Deep Vein Thrombosis',
    alias: 'DVT / Blood Clot in Leg',
    severity: 'high',
    cause: 'Prolonged immobility eliminates the calf muscle pump, allowing blood to pool and clot in the deep veins of the calf or thigh. The clot can break free and travel to the lungs (pulmonary embolism).',
    fullCause: '<strong>Virchow\'s triad</strong> — venous stasis, hypercoagulability, and endothelial injury — is triggered by sustained immobility. Desk sitting plus dehydration creates significant DVT risk, especially on long flights.',
    tags: ['Blood Clot', 'Emergency Risk', 'Veins', 'Pulmonary Embolism'],
    solutions: [
      { icon: '🚶', name: 'Move your legs EVERY 30 minutes', desc: 'Even a 2-minute walk activates the calf pump and maintains blood flow velocity in deep leg veins.' },
      { icon: '💧', name: 'Stay hydrated — 2.5L per day minimum', desc: 'Dehydration increases blood viscosity, directly raising clot risk.' },
      { icon: '🧦', name: 'Wear compression stockings', desc: 'Travel socks and desk socks (15–20 mmHg) significantly reduce DVT risk in high-risk settings.' }
    ],
    exercises: [
      { emoji: '🦶', name: 'Ankle Pumps', dur: '45s' },
      { emoji: '🎪', name: 'Calf Raises', dur: '60s' },
      { emoji: '🏃', name: 'Seated Marching', dur: '60s' },
      { emoji: '⚡', name: 'Leg Shakeout', dur: '30s' }
    ],
    warning: '⚠️ Calf swelling + warmth + redness = same-day A&E visit. Unexplained breathlessness or chest pain = call emergency services immediately — possible PE.',
    stats: [
      { val: '1–2', label: 'Per 1,000 annually' },
      { val: '↑6×', label: 'After 4hr immobility' },
      { val: 'URGENT', label: 'If suspected' }
    ]
  },
  {
    id: 22,
    zone: 'hip',
    cat: 'hip',
    emoji: '🕷️',
    name: 'Varicose Veins',
    alias: 'Chronic Venous Insufficiency',
    severity: 'medium',
    cause: 'Prolonged sitting and standing without movement weakens the one-way valves in leg veins. Blood pools and pools, stretching the vein wall into the characteristic ropey, visible bulge.',
    fullCause: '<strong>Venous valve incompetence</strong> develops from sustained elevated venous pressure. Once valves fail, the condition is progressive — each additional hour of immobility further damages the vein wall.',
    tags: ['Varicose', 'Veins', 'Valves', 'Cosmetic + Medical'],
    solutions: [
      { icon: '🧦', name: 'Graduated compression stockings daily', desc: '20–30 mmHg compression is the standard conservative treatment for symptomatic varicose veins.' },
      { icon: '🦶', name: 'Calf raises throughout the day', desc: 'Standing calf raises are the most effective desk-based intervention for venous return.' },
      { icon: '🚰', name: 'Elevate legs for 15 min after work', desc: 'Lie with legs elevated above heart level. Drains pooled blood and relieves heaviness and pain.' }
    ],
    exercises: [
      { emoji: '🎪', name: 'Calf Raises', dur: '60s' },
      { emoji: '🦶', name: 'Ankle Pumps', dur: '45s' },
      { emoji: '🌊', name: 'Ankle Circles', dur: '30s' },
      { emoji: '🏃', name: 'Seated Marching', dur: '60s' }
    ],
    warning: '⚠️ Varicose veins with skin changes (darkening, hardening, ulceration) = chronic venous insufficiency requiring vascular surgeon assessment.',
    stats: [
      { val: '23%', label: 'Adult prevalence' },
      { val: '2×', label: 'More common in women' },
      { val: 'Progressive', label: 'Without treatment' }
    ]
  },
  {
    id: 23,
    zone: 'hip',
    cat: 'hip',
    emoji: '🦴',
    name: 'Knee Pain',
    alias: 'Patellofemoral Syndrome / Stiff Knees',
    severity: 'medium',
    cause: 'Keeping legs bent at 90° for hours restricts blood flow to the knee joint and tightens the hamstrings, which increase the compressive load on the patellofemoral (kneecap) joint.',
    fullCause: '<strong>Weak vastus medialis oblique (VMO)</strong> from disuse allows the patella to track laterally, creating friction on the lateral femoral condyle. Tight hamstrings reduce knee extension ROM, compounding the issue.',
    tags: ['Kneecap', 'Patellofemoral', 'Hamstrings', 'Quads'],
    solutions: [
      { icon: '🦵', name: 'Leg extensions under your desk', desc: 'Periodically straighten both legs fully under the desk. 30 seconds per hour of blood flow and ROM restoration.' },
      { icon: '💪', name: 'Quad strengthening (VMO focus)', desc: 'Single-leg press and terminal knee extensions specifically target the VMO — the patellar stabilizer.' },
      { icon: '🪑', name: 'Hamstring stretches twice daily', desc: 'Seated hamstring stretch with straight leg, hinging from the hip. 30 seconds each leg.' }
    ],
    exercises: [
      { emoji: '🎯', name: 'Seated Leg Lifts', dur: '60s' },
      { emoji: '🦿', name: 'Seated Hamstring Stretch', dur: '45s' },
      { emoji: '🦩', name: 'Quad Stretch', dur: '45s' },
      { emoji: '🎪', name: 'Calf Raises', dur: '60s' }
    ],
    warning: '⚠️ Knee swelling, locking, or giving way = joint pathology (meniscal tear, ligament injury). Requires orthopaedic assessment and likely MRI.',
    stats: [
      { val: '25%', label: 'Young adults affected' },
      { val: 'Bilateral', label: 'Often both knees' },
      { val: 'VMO', label: 'Key muscle to train' }
    ]
  },
  {
    id: 24,
    zone: 'hip',
    cat: 'hip',
    emoji: '🏃',
    name: 'Hip Flexor Tightness (Iliopsoas)',
    alias: 'Psoas Major Syndrome',
    severity: 'medium',
    cause: 'The psoas major, which connects the lumbar vertebrae to the femur, remains in constant contraction during sitting, causing deep groin and hip pain.',
    fullCause: '<strong>Psoas hypertonia</strong> creates an anterior shear force on the lumbar vertebrae in addition to the anterior pelvic tilt. It is often misdiagnosed as hip joint pathology but responds dramatically to stretching.',
    tags: ['Psoas', 'Groin Pain', 'Deep Hip', 'Lower Back'],
    solutions: [
      { icon: '🛋️', name: 'Couch stretch daily', desc: 'Kneel with one shin against a sofa, other foot forward — the deepest hip flexor stretch available.' },
      { icon: '🚶', name: 'Walking fast for 20 minutes', desc: 'Brisk walking through the full gait cycle stretches the psoas dynamically with every step.' },
      { icon: '💆', name: 'Psoas release massage', desc: 'Lie on your back, press gently into the abdomen just inside the hip bone. Hold sustained pressure 60 sec.' }
    ],
    exercises: [
      { emoji: '🦵', name: 'Hip Flexor Lunge', dur: '60s' },
      { emoji: '🌅', name: 'Hip Flexor Pulse', dur: '60s' },
      { emoji: '🌅', name: 'Hip Circles', dur: '45s' },
      { emoji: '💥', name: 'Glute Squeezes', dur: '60s' }
    ],
    warning: '⚠️ True hip joint pain is felt deep in the groin and worsens with rotation — this requires hip X-ray to exclude osteoarthritis or labral tear.',
    stats: [
      { val: 'Universal', label: 'In desk workers' },
      { val: 'Deep groin', label: 'Pain location' },
      { val: 'Lunge', label: 'Key stretch' }
    ]
  },

  // EYES & HEAD (zone: eye)
  {
    id: 25,
    zone: 'eye',
    cat: 'eye',
    emoji: '👁️',
    name: 'Digital Eye Strain',
    alias: 'Computer Vision Syndrome (CVS)',
    severity: 'medium',
    cause: 'Staring at a fixed screen distance for hours reduces blinking by 60%, causing the corneal surface to dry. The eye\'s ciliary muscles, holding focus continuously, fatigue and cause headaches and blurred vision.',
    fullCause: '<strong>Normal blink rate is 15–20 times/minute</strong>. Screen use reduces this to 5–7 blinks/minute. The tear film breaks down, the corneal surface dries, and ciliary muscle fatigue produces asthenopia (eye fatigue).',
    tags: ['Eyestrain', 'Blinking', 'CVS', 'Screen Time'],
    solutions: [
      { icon: '👁️', name: '20-20-20 rule religiously', desc: 'Every 20 minutes, look at something 20 feet away for 20 seconds. Lets ciliary muscles relax completely.' },
      { icon: '💧', name: 'Artificial tears 3× per day', desc: 'Lubricating eye drops restore the tear film during heavy screen sessions.' },
      { icon: '🌓', name: 'Match screen to ambient light', desc: 'Screen should be 3–5× brighter than ambient light. Avoid working in very dark rooms with a bright screen.' }
    ],
    exercises: [
      { emoji: '🌬️', name: '4-7-8 Breathing + Eye Rest', dur: '90s' },
      { emoji: '🌊', name: '20-20-20 Eye Reset', dur: '20s' },
      { emoji: '🌟', name: 'Reach for the Sky', dur: '30s' },
      { emoji: '🏔️', name: 'Mountain Pose Reset', dur: '30s' }
    ],
    warning: '⚠️ Sudden vision changes, double vision, or eye pain = urgent ophthalmology assessment. Rule out glaucoma and retinal issues.',
    stats: [
      { val: '75%', label: 'Screen workers affected' },
      { val: '↓60%', label: 'Blink rate reduction' },
      { val: '20-20-20', label: '#1 solution' }
    ]
  },
  {
    id: 26,
    zone: 'eye',
    cat: 'eye',
    emoji: '😴',
    name: 'Dry Eyes',
    alias: 'Keratoconjunctivitis Sicca',
    severity: 'low',
    cause: 'Reduced blinking during screen use causes the three-layer tear film to evaporate faster than it is replenished. The resulting corneal dryness causes burning, foreign-body sensation, and paradoxical tearing.',
    fullCause: '<strong>Screen glare and blue light</strong> inhibit blink reflex via the trigeminal nerve. Air conditioning further evaporates the already thin tear film. Contact lens wearers experience this 3× more severely.',
    tags: ['Tear Film', 'Blinking', 'Burning', 'Contact Lenses'],
    solutions: [
      { icon: '💧', name: 'Preservative-free artificial tears', desc: 'Use during and after screen work. Preservatives in some eye drops cause chronic irritation with frequent use.' },
      { icon: '💨', name: 'Humidifier at your desk', desc: 'Raise ambient humidity above 40% — significantly reduces tear film evaporation rate.' },
      { icon: '😌', name: 'Blink consciously 10× per break', desc: 'Set an intention to blink fully and completely (not half-blinks). This resets the tear film.' }
    ],
    exercises: [
      { emoji: '🌊', name: '20-20-20 Eye Reset', dur: '20s' },
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '🎯', name: 'Sternum to Sky', dur: '30s' },
      { emoji: '💧', name: 'Hydration Walk', dur: '90s' }
    ],
    warning: '⚠️ Persistent dry eyes despite drops, corneal scarring risk, or autoimmune disease (Sjögren\'s) = ophthalmologist referral for punctal plugs or Restasis.',
    stats: [
      { val: '50%', label: 'Screen workers affected' },
      { val: '↑Afternoon', label: 'Severity pattern' },
      { val: 'Humidity', label: 'Key environmental fix' }
    ]
  },
  {
    id: 27,
    zone: 'eye',
    cat: 'eye',
    emoji: '🤯',
    name: 'Migraine',
    alias: 'Ocular / Tension-Triggered Migraine',
    severity: 'high',
    cause: 'Screen blue light, eye strain, poor posture compressing cervical nerves, stress, and dehydration all act as migraine triggers in susceptible individuals. Desk work concentrates multiple triggers simultaneously.',
    fullCause: '<strong>Cortical spreading depression</strong> — the wave of neuronal inhibition that causes migraine — can be triggered by visual cortex overactivation from sustained blue-light exposure. Cervical nerve root irritation adds a second pathway.',
    tags: ['Migraine', 'Blue Light', 'Triggers', 'Neurological'],
    solutions: [
      { icon: '🕶️', name: 'Blue light glasses during screen work', desc: 'FL-41 tinted lenses (rose-tinted) are specifically validated for migraine prophylaxis in photosensitive individuals.' },
      { icon: '📐', name: 'Apply the 20-20-20 rule strictly', desc: 'Prevents the visual cortex overactivation that can precede a migraine aura.' },
      { icon: '🌊', name: 'Identify and avoid your triggers', desc: 'Keep a migraine diary: track screen time, sleep, caffeine, stress, and hydration alongside attacks.' }
    ],
    exercises: [
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '🌊', name: '20-20-20 Eye Reset', dur: '20s' },
      { emoji: '↔️', name: 'Neck Side Stretch', dur: '30s' },
      { emoji: '🏔️', name: 'Mountain Pose Reset', dur: '30s' }
    ],
    warning: '⚠️ First-ever severe headache, headache with fever/stiff neck, or neurological symptoms (weakness, speech problems) with headache = emergency evaluation.',
    stats: [
      { val: '15%', label: 'Population prevalence' },
      { val: 'Screens', label: 'Major modern trigger' },
      { val: 'Women', label: '3× more common' }
    ]
  },

  // INTERNAL (zone: internal)
  {
    id: 28,
    zone: 'internal',
    cat: 'internal',
    emoji: '💨',
    name: 'IBS / Digestive Pain',
    alias: 'Irritable Bowel from Postural Compression',
    severity: 'low',
    cause: 'Sitting in a slumped posture compresses the abdomen, impairs intestinal peristalsis, and reduces vagal nerve tone — all of which worsen IBS symptoms. Dehydration from inactivity further slows gut transit.',
    fullCause: '<strong>The vagus nerve regulates gut motility</strong>. Chronic desk-posture stress reduces vagal tone, shifting the gut into a "fight or flight" state that slows peristalsis and increases gut hypersensitivity.',
    tags: ['IBS', 'Digestion', 'Bloating', 'Vagus Nerve'],
    solutions: [
      { icon: '🪑', name: 'Sit upright after eating', desc: 'Slumping after lunch compresses the stomach and slows gastric emptying. Sit tall or take a short walk.' },
      { icon: '🚶', name: 'Walk for 10 minutes after meals', desc: 'Post-meal walking is the most evidence-based intervention for improving gastric emptying and reducing bloating.' },
      { icon: '🌾', name: 'High-fiber diet and adequate water', desc: 'Soluble fiber and 2.5L water per day maintain gut transit speed independent of posture.' }
    ],
    exercises: [
      { emoji: '🌀', name: 'Seated Spinal Twist', dur: '45s' },
      { emoji: '🐈', name: 'Seated Cat-Cow', dur: '60s' },
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '💧', name: 'Hydration Walk', dur: '90s' }
    ],
    warning: '⚠️ Blood in stool, unintentional weight loss, or pain that wakes you at night alongside gut symptoms = urgent GI workup to exclude inflammatory bowel disease or malignancy.',
    stats: [
      { val: '10–15%', label: 'Population IBS prevalence' },
      { val: 'Posture', label: 'Modifiable factor' },
      { val: 'Walk', label: 'Best intervention' }
    ]
  },
  {
    id: 29,
    zone: 'internal',
    cat: 'internal',
    emoji: '😮‍💨',
    name: 'Chest Tightness',
    alias: 'Pec Minor Compression / Postural Dyspnea',
    severity: 'medium',
    cause: 'Hunched posture shortens the pectoral muscles, which compress the chest wall and reduce ribcage expansion. This restricts diaphragmatic breathing and can cause a sensation of chest tightness and reduced lung capacity.',
    fullCause: '<strong>A kyphotic thoracic spine</strong> reduces the anterior-posterior diameter of the chest, limiting the full excursion of the diaphragm. The scalenes and upper chest become the primary breathing muscles — shallow, inefficient, anxiety-inducing.',
    tags: ['Chest', 'Breathing', 'Pectorals', 'Anxiety'],
    solutions: [
      { icon: '🚪', name: 'Doorway chest stretch 3× daily', desc: 'Opens the pec minor and anterior chest wall to restore full ribcage expansion capacity.' },
      { icon: '🌬️', name: 'Diaphragmatic breathing exercises', desc: 'Practice belly breathing (not chest breathing) for 5 minutes daily to retrain the breathing pattern.' },
      { icon: '🌟', name: "Reach for the Sky — 'Sternum to Sky' cue", desc: "Imagine a string pulling your sternum upward — this instantly expands the chest and corrects breathing posture." }
    ],
    exercises: [
      { emoji: '🎯', name: 'Doorway Chest Opener', dur: '30s' },
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '🌟', name: 'Reach for the Sky', dur: '30s' },
      { emoji: '🎯', name: 'Sternum to Sky', dur: '30s' }
    ],
    warning: '⚠️ Chest pain with exertion, radiation to the arm or jaw, shortness of breath, or sweating = call emergency services immediately to rule out cardiac event.',
    stats: [
      { val: 'Breathing', label: 'Primary impact' },
      { val: 'Gradual', label: 'Onset' },
      { val: 'Posture', label: 'Root cause' }
    ]
  },
  {
    id: 30,
    zone: 'internal',
    cat: 'internal',
    emoji: '😴',
    name: 'Chronic Fatigue & Brain Fog',
    alias: 'Sedentary Fatigue Syndrome',
    severity: 'medium',
    cause: 'A sedentary lifestyle reduces cardiovascular output, brain-derived neurotrophic factor (BDNF) production, and mitochondrial density in muscle cells. The result is persistent fatigue and cognitive sluggishness even without physical exertion.',
    fullCause: '<strong>Physical activity directly stimulates BDNF production</strong> — the brain\'s primary growth factor for neurons involved in learning, memory, and alertness. Inactivity rapidly reduces BDNF, explaining the brain fog of desk workers.',
    tags: ['Fatigue', 'Brain Fog', 'BDNF', 'Cognitive', 'Energy'],
    solutions: [
      { icon: '🏃', name: 'Micro-movement breaks every 45 minutes', desc: 'Even 90 seconds of movement restores blood flow to the prefrontal cortex and boosts alertness for 20–30 minutes.' },
      { icon: '😴', name: 'Protect 7–9 hours of quality sleep', desc: 'Adenosine (sleep pressure) and BDNF restoration both require adequate sleep. No exercise compensates for poor sleep.' },
      { icon: '🧠', name: 'Combine movement with cognitive tasks', desc: 'Walking meetings, standing for phone calls — physical activity during cognitive work enhances both simultaneously.' }
    ],
    exercises: [
      { emoji: '🌟', name: 'Reach for the Sky', dur: '30s' },
      { emoji: '🌬️', name: '4-7-8 Breathing', dur: '90s' },
      { emoji: '🧘', name: 'Full Body Shake', dur: '30s' },
      { emoji: '💧', name: 'Hydration Walk', dur: '90s' }
    ],
    warning: '⚠️ Fatigue lasting more than 6 months that is not relieved by rest = myalgic encephalomyelitis (ME/CFS) criteria. Requires specialist assessment.',
    stats: [
      { val: 'BDNF', label: 'Primary mechanism' },
      { val: '45-min', label: 'Break interval' },
      { val: 'Fast', label: 'Improvement with movement' }
    ]
  }
];

export const myPainProfile = [
  { name: 'Tech Neck', severity: 'high', status: 'Active', emoji: '🦒' },
  { name: 'Lumbar Pain', severity: 'medium', status: 'Moderate', emoji: '🔥' },
  { name: 'Carpal Tunnel', severity: 'medium', status: 'Moderate', emoji: '✋' },
  { name: 'Eye Strain', severity: 'low', status: 'Improving ↓', emoji: '👁️' }
];
