const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const conditionsPath = '/Users/sumit/.gemini/antigravity-ide/brain/5f995cf3-6891-4a3f-8383-ebce1fa4a05b/scratch/conditions.json';
const conditions = JSON.parse(fs.readFileSync(conditionsPath, 'utf8'));

const nameMapping = {
  "Chin Tucks": "Chin Tuck",
  "Neck Side Stretch": "Neck Side Stretch",
  "Neck Half Circles": "Cervical Rotation",
  "Face Pulls": "Scapular Setting",
  "Shoulder rolls daily": "Shoulder Blade Squeeze",
  "Shoulder Rolls": "Shoulder Blade Squeeze",
  "Wall Angel slides": "Wall Angels",
  "Wall Angels": "Wall Angels",
  "Doorway Opener": "Doorway Chest Stretch",
  "Doorway Chest Opener": "Doorway Chest Stretch",
  "Shoulder Blade Squeeze": "Shoulder Blade Squeeze",
  "Chin tucks": "Chin Tuck",
  "Chin Tucks every 30 minutes": "Chin Tuck",
  "Wrist Extensor Stretch": "Wrist Extension Stretch",
  "Prayer Stretch": "Wrist Flexion Stretch",
  "Wrist Circles": "Wrist Circles",
  "Fist to Fan": "Finger Tendon Glides",
  "Forearm Self-Massage": "Forearm Self-Massage",
  "Forearm Extensor Stretch": "Wrist Extension Stretch",
  "Finger Lifts": "Finger Tendon Glides",
  "Thumb Circles": "Wrist Circles",
  "Spinal Twist": "Seated Spinal Twist",
  "Cat-Cow": "Seated Cat-Cow",
  "Lumbar Extension": "Standing Lumbar Extension",
  "Glute Bridge": "Glute Bridge",
  "Dead Bug": "Dead Bug",
  "Piriformis Stretch": "Seated Figure-4 Piriformis Stretch",
  "Couch Stretch": "Couch Stretch",
  "Hip Flexor Stretch": "Standing Hip Flexor Lunge Stretch",
  "Eye Palming": "Eye Palming",
  "Conscious Blinking": "Conscious Blinking",
  "20-20-20 Rule": "20-20-20 Rule",
  "Near-Far Focus Drill": "Near-Far Focus Drill",
  "Eye Tracking Circles": "Eye Tracking Circles",
  "Ankle Pumps": "Seated Ankle Pumps",
  "Calf Raises": "Calf Raises",
  "Quad Stretch": "Standing Quad Stretch",
  "Hamstring Stretch": "Hamstring Chair Stretch"
};

const customBlocked = {
  "tech-neck": ["Upper Trap Foam Roll"],
  "cervical-spondylosis": ["Upper Trap Foam Roll"],
  "lumbar-pain": ["Seated Spinal Twist"],
  "sciatica": ["Seated Spinal Twist", "Seated Cat-Cow"],
  "degenerative-disc-disease": ["Seated Spinal Twist"],
  "herniated-slipped-disc": ["Seated Spinal Twist", "Seated Cat-Cow"],
  "carpal-tunnel-syndrome": ["Forearm Self-Massage"],
  "wrist-tendonitis": ["Forearm Self-Massage"]
};

function findExerciseId(exerciseName, dbExercises) {
  const mappedName = nameMapping[exerciseName] || nameMapping[exerciseName.trim()];
  if (mappedName) {
    const ex = dbExercises.find(e => e.name.toLowerCase() === mappedName.toLowerCase());
    if (ex) return ex.id;
  }

  let ex = dbExercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase());
  if (ex) return ex.id;

  ex = dbExercises.find(e => e.name.toLowerCase().includes(exerciseName.toLowerCase()) || 
                             exerciseName.toLowerCase().includes(e.name.toLowerCase()));
  if (ex) return ex.id;

  const words = exerciseName.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  if (words.length > 0) {
    ex = dbExercises.find(e => {
      const eWords = e.name.toLowerCase().split(/\s+/);
      return words.some(w => eWords.includes(w));
    });
    if (ex) return ex.id;
  }

  return null;
}

async function seed() {
  console.log('Loading database records...');
  
  const { data: dbConditions, error: condErr } = await supabase.from('conditions').select('id, name, slug');
  if (condErr) {
    console.error('Failed to load conditions from DB:', condErr);
    process.exit(1);
  }

  const { data: dbExercises, error: exErr } = await supabase.from('exercises').select('id, name, slug');
  if (exErr) {
    console.error('Failed to load exercises from DB:', exErr);
    process.exit(1);
  }

  console.log(`Loaded ${dbConditions.length} conditions and ${dbExercises.length} exercises.`);

  const insertData = [];

  for (const c of conditions) {
    const slug = c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const matchedCond = dbConditions.find(dc => dc.slug === slug);
    if (!matchedCond) {
      console.warn(`Condition not found in DB for slug: ${slug}`);
      continue;
    }

    // 1. Process safe exercises
    if (c.exercises && c.exercises.length > 0) {
      for (const exObj of c.exercises) {
        const exId = findExerciseId(exObj.name, dbExercises);
        if (exId) {
          insertData.push({
            condition_id: matchedCond.id,
            exercise_id: exId,
            is_blocked: false,
            reason: `Recommended safe exercise for ${c.name}`
          });
        } else {
          console.warn(`Could not match exercise: "${exObj.name}" for condition: "${c.name}"`);
        }
      }
    }

    // 2. Process blocked exercises
    const blockedList = customBlocked[slug] || [];
    for (const blockedName of blockedList) {
      const exId = findExerciseId(blockedName, dbExercises);
      if (exId) {
        insertData.push({
          condition_id: matchedCond.id,
          exercise_id: exId,
          is_blocked: true,
          reason: `High risk for ${c.name} flareups`
        });
      }
    }
  }

  const uniqueInsertData = [];
  const seenKeys = new Set();

  for (const item of insertData) {
    const key = `${item.condition_id}:${item.exercise_id}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      uniqueInsertData.push(item);
    } else if (item.is_blocked) {
      const idx = uniqueInsertData.findIndex(x => x.condition_id === item.condition_id && x.exercise_id === item.exercise_id);
      if (idx !== -1) {
        uniqueInsertData[idx] = item;
      }
    }
  }

  console.log(`Deduplicated to ${uniqueInsertData.length} unique exercise restriction mapping records.`);

  if (uniqueInsertData.length > 0) {
    const { data, error } = await supabase
      .from('exercise_restrictions')
      .upsert(uniqueInsertData, { onConflict: 'condition_id,exercise_id' })
      .select('id');

    if (error) {
      console.error('Upsert failed:', error);
      process.exit(1);
    }
    console.log(`Successfully seeded ${data.length} exercise restrictions!`);
  } else {
    console.log('No records to insert.');
  }
}

seed();
