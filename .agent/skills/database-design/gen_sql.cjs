const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load parsed conditions
const conditionsPath = '/Users/sumit/.gemini/antigravity-ide/brain/5f995cf3-6891-4a3f-8383-ebce1fa4a05b/scratch/conditions.json';
const conditions = JSON.parse(fs.readFileSync(conditionsPath, 'utf8'));

// Helper to escape SQL strings
function esc(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/'/g, "''")}'`;
}

// Helper to format tags array
function formatTags(tags) {
  if (!tags || tags.length === 0) return "'{}'::text[]";
  const escapedTags = tags.map(t => `"${t.replace(/"/g, '\\"')}"`);
  return `'` + `{${escapedTags.join(',')}}` + `'::text[]`;
}

// Deterministic UUID for new conditions (so seed is idempotent)
function getStaticUUID(slug) {
  const hash = crypto.createHash('md5').update('condition-' + slug).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

// Category color details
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

// Start SQL build
let sql = `-- Migration: Add enhanced columns to conditions table
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS category_label TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS severity TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS medical_alias TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS short_cause TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS full_cause TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS exercise_count INTEGER DEFAULT 0;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS warning_text TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS accent_color TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS category_color TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS severity_color TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS gradient_start TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS gradient_end TEXT;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS solutions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE conditions ADD COLUMN IF NOT EXISTS stats JSONB DEFAULT '[]'::jsonb;

-- Seed data for 30 conditions
`;

conditions.forEach((c) => {
  const uuid = getStaticUUID(c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  const category = c.cat || c.zone || 'upper';
  const label = catLabels[category] || category;
  const accentColor = catColors[category] || '#F1358C';
  const severityColor = sevColors[c.severity] || '#F1A935';
  const gradient = catGradients[category] || { start: '#F1358C', end: '#FF75B3' };
  
  // Exercise count is the length of exercises
  const exCount = c.exercises ? c.exercises.length : 0;
  
  // solutions and stats as JSON
  const solutionsJson = JSON.stringify(c.solutions || []);
  const statsJson = JSON.stringify(c.stats || []);

  sql += `
INSERT INTO conditions (
  id, name, slug, description, body_region, icon,
  category, category_label, severity, medical_alias, short_cause, full_cause,
  tags, exercise_count, warning_text, display_order, accent_color, category_color,
  severity_color, gradient_start, gradient_end, is_featured, solutions, stats
) VALUES (
  '${uuid}',
  ${esc(c.name)},
  ${esc(c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))},
  ${esc(c.cause || c.description)},
  ${esc(c.zone || c.cat)},
  ${esc(c.emoji || c.icon)},
  ${esc(category)},
  ${esc(label)},
  ${esc(c.severity)},
  ${esc(c.alias)},
  ${esc(c.cause)},
  ${esc(c.fullCause)},
  ${formatTags(c.tags)},
  ${exCount},
  ${esc(c.warning)},
  ${c.id},
  '${accentColor}',
  '${accentColor}',
  '${severityColor}',
  '${gradient.start}',
  '${gradient.end}',
  ${c.id === 1 ? 'TRUE' : 'FALSE'},
  ${esc(solutionsJson)}::jsonb,
  ${esc(statsJson)}::jsonb
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  body_region = EXCLUDED.body_region,
  icon = EXCLUDED.icon,
  category = EXCLUDED.category,
  category_label = EXCLUDED.category_label,
  severity = EXCLUDED.severity,
  medical_alias = EXCLUDED.medical_alias,
  short_cause = EXCLUDED.short_cause,
  full_cause = EXCLUDED.full_cause,
  tags = EXCLUDED.tags,
  exercise_count = EXCLUDED.exercise_count,
  warning_text = EXCLUDED.warning_text,
  display_order = EXCLUDED.display_order,
  accent_color = EXCLUDED.accent_color,
  category_color = EXCLUDED.category_color,
  severity_color = EXCLUDED.severity_color,
  gradient_start = EXCLUDED.gradient_start,
  gradient_end = EXCLUDED.gradient_end,
  is_featured = EXCLUDED.is_featured,
  solutions = EXCLUDED.solutions,
  stats = EXCLUDED.stats;
`;
});

fs.writeFileSync('/Users/sumit/.gemini/antigravity-ide/brain/5f995cf3-6891-4a3f-8383-ebce1fa4a05b/scratch/seed.sql', sql);
console.log('SQL generated successfully.');
