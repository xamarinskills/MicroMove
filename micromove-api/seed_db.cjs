const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Load conditions.json
const conditionsPath = '/Users/sumit/.gemini/antigravity-ide/brain/5f995cf3-6891-4a3f-8383-ebce1fa4a05b/scratch/conditions.json';
const conditions = JSON.parse(fs.readFileSync(conditionsPath, 'utf8'));

// Deterministic UUID based on slug
function getStaticUUID(slug) {
  const hash = crypto.createHash('md5').update('condition-' + slug).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

const catColors = {
  upper: '#F1358C',
  arm: '#F1A935',
  back: '#358CF1',
  hip: '#C8F135',
  eye: '#8C35F1',
  internal: '#35F1C8'
};

const catGradients = {
  upper: { start: '#F1358C', end: '#FF75B3' },
  arm: { start: '#F1A935', end: '#FFD77A' },
  back: { start: '#358CF1', end: '#7AB8FF' },
  hip: { start: '#C8F135', end: '#E3FF7A' },
  eye: { start: '#8C35F1', end: '#B77AFF' },
  internal: { start: '#35F1C8', end: '#7AFFDF' }
};

const catLabels = {
  upper: 'Neck & Shoulders',
  arm: 'Arms & Hands',
  back: 'Back & Core',
  hip: 'Hips & Legs',
  eye: 'Eyes & Head',
  internal: 'Internal'
};

const sevColors = {
  high: '#F1358C',
  medium: '#F1A935',
  low: '#C8F135'
};

async function seed() {
  console.log('Cleaning up old conditions and seeding new ones...');

  const records = conditions.map((c) => {
    const slug = c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = getStaticUUID(slug);
    const category = c.cat || c.zone || 'upper';
    const label = catLabels[category] || category;
    const accentColor = catColors[category] || '#F1358C';
    const severityColor = sevColors[c.severity] || '#F1A935';
    const gradient = catGradients[category] || { start: '#F1358C', end: '#FF75B3' };
    const exCount = c.exercises ? c.exercises.length : 0;

    return {
      id,
      name: c.name,
      slug,
      description: c.cause || c.description,
      body_region: c.zone || c.cat,
      icon: c.emoji || c.icon,
      category,
      category_label: label,
      severity: c.severity,
      medical_alias: c.alias,
      short_cause: c.cause,
      full_cause: c.fullCause,
      tags: c.tags || [],
      exercise_count: exCount,
      warning_text: c.warning,
      display_order: c.id,
      accent_color: accentColor,
      category_color: accentColor,
      severity_color: severityColor,
      gradient_start: gradient.start,
      gradient_end: gradient.end,
      is_featured: c.id === 1,
      solutions: c.solutions || [],
      stats: c.stats || []
    };
  });

  const validSlugs = records.map(r => r.slug);

  // Fetch conditions to delete
  const { data: toDelete, error: fetchError } = await supabase
    .from('conditions')
    .select('id, slug')
    .not('slug', 'in', `(${validSlugs.map(s => `"${s}"`).join(',')})`);

  if (fetchError) {
    console.error('Error fetching conditions to delete:', fetchError);
    process.exit(1);
  }

  if (toDelete && toDelete.length > 0) {
    const idsToDelete = toDelete.map(d => d.id);
    console.log(`Pruning ${toDelete.length} legacy conditions:`, toDelete.map(d => d.slug).join(', '));

    // Delete related user conditions first
    const { error: uCondError } = await supabase
      .from('user_conditions')
      .delete()
      .in('condition_id', idsToDelete);

    if (uCondError) {
      console.error('Error deleting related user conditions:', uCondError);
      process.exit(1);
    }

    // Delete related exercise restrictions
    const { error: restrictionError } = await supabase
      .from('exercise_restrictions')
      .delete()
      .in('condition_id', idsToDelete);

    if (restrictionError) {
      console.error('Error deleting related exercise restrictions:', restrictionError);
      process.exit(1);
    }

    // Now delete the conditions
    const { error: condDeleteError } = await supabase
      .from('conditions')
      .delete()
      .in('id', idsToDelete);

    if (condDeleteError) {
      console.error('Error deleting conditions:', condDeleteError);
      process.exit(1);
    }
  }

  // Upsert the 30 reference conditions
  const { data, error } = await supabase
    .from('conditions')
    .upsert(records, { onConflict: 'slug' })
    .select('id, name');

  if (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }

  console.log(`Successfully seeded ${data.length} conditions!`);
  
  // Verify category counts
  const { data: finalConditions, error: countError } = await supabase
    .from('conditions')
    .select('category');
    
  if (countError) {
    console.error('Verification failed:', countError);
    process.exit(1);
  }

  const catCounts = {
    all: finalConditions.length,
    upper: 0,
    arm: 0,
    back: 0,
    hip: 0,
    eye: 0,
    internal: 0
  };

  finalConditions.forEach(c => {
    if (catCounts[c.category] !== undefined) {
      catCounts[c.category]++;
    }
  });

  console.log('--- Category Counts Verification ---');
  console.log(`🔥 All: ${catCounts.all} (Expected: 30)`);
  console.log(`🦒 Neck & Shoulders (upper): ${catCounts.upper} (Expected: 6)`);
  console.log(`✋ Arms & Hands (arm): ${catCounts.arm} (Expected: 5)`);
  console.log(`🔵 Back: ${catCounts.back} (Expected: 6)`);
  console.log(`🦵 Hips & Legs (hip): ${catCounts.hip} (Expected: 7)`);
  console.log(`👁 Eyes & Head (eye): ${catCounts.eye} (Expected: 3)`);
  console.log(`🫁 Internal: ${catCounts.internal} (Expected: 3)`);
  
  const allCorrect = catCounts.all === 30 &&
                     catCounts.upper === 6 &&
                     catCounts.arm === 5 &&
                     catCounts.back === 6 &&
                     catCounts.hip === 7 &&
                     catCounts.eye === 3 &&
                     catCounts.internal === 3;
                     
  if (allCorrect) {
    console.log('✅ ALL SEED COUNTS MATCH THE MOCKUP REFERENCE EXACTLY!');
  } else {
    console.log('❌ SEED COUNTS MISMATCH MOCKUP REFERENCE!');
  }
}

seed();
