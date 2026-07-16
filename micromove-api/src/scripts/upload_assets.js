/**
 * upload_assets.js
 *
 * Scans local folders and assets, uploads them to Supabase Storage (exercise-videos bucket),
 * and seeds the exercise_media database table with step videos, step images, and thumbnails.
 */
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not found in env!');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

const ROOT_DIR = path.resolve(__dirname, '../../../');
const LOCAL_VIDEOS_DIR = path.join(ROOT_DIR, 'exercises-videos');
const LOCAL_ASSETS_DIR = path.join(ROOT_DIR, 'src/assets');

// Helper to upload file to storage
async function uploadToStorage(bucket, storagePath, localFilePath) {
  const fileBuffer = fs.readFileSync(localFilePath);
  
  // Determine contentType based on extension
  let contentType = 'application/octet-stream';
  if (localFilePath.endsWith('.mp4')) contentType = 'video/mp4';
  else if (localFilePath.endsWith('.png')) contentType = 'image/png';
  else if (localFilePath.endsWith('.jpg') || localFilePath.endsWith('.jpeg')) contentType = 'image/jpeg';
  else if (localFilePath.endsWith('.webp')) contentType = 'image/webp';

  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, fileBuffer, {
      contentType,
      upsert: true
    });

  if (error) {
    throw new Error(`Failed to upload ${storagePath}: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
  return data.publicUrl;
}

async function main() {
  console.log('🏁 Starting exercise assets upload and database seeding...');

  // 1. Ensure exercise-videos bucket is created and public
  console.log('📦 Verifying "exercise-videos" storage bucket...');
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) {
    console.error('❌ Failed to list buckets:', listError.message);
    process.exit(1);
  }

  const bucketExists = buckets.find(b => b.name === 'exercise-videos');
  if (!bucketExists) {
    console.log('  → Creating "exercise-videos" bucket...');
    const { error: createError } = await supabase.storage.createBucket('exercise-videos', {
      public: true,
      allowedMimeTypes: null
    });
    if (createError) {
      console.error('❌ Failed to create bucket:', createError.message);
      process.exit(1);
    }
  } else {
    console.log('  → Bucket already exists. Updating configuration...');
    const { error: updateError } = await supabase.storage.updateBucket('exercise-videos', {
      public: true,
      allowedMimeTypes: null
    });
    if (updateError) {
      console.warn('⚠️ Warning during bucket update:', updateError.message);
    }
  }

  // 2. Fetch all exercises to build slug -> id mapping
  console.log('📂 Fetching exercises from database...');
  const { data: exercises, error: dbError } = await supabase
    .from('exercises')
    .select('id, slug, name');
  
  if (dbError) {
    console.error('❌ Failed to fetch exercises:', dbError.message);
    process.exit(1);
  }

  console.log(`  → Found ${exercises.length} exercises in database.`);
  const slugToExercise = new Map();
  for (const ex of exercises) {
    slugToExercise.set(ex.slug, ex);
  }

  // 3. Clear existing custom media rows for calf-raises and brugger-relief to avoid duplication
  console.log('🧹 Cleaning old step media records for calf-raises and brugger-relief...');
  const exSlugs = ['calf-raises', 'brugger-relief'];
  const exIds = exSlugs.map(s => slugToExercise.get(s)?.id).filter(Boolean);
  if (exIds.length > 0) {
    const { error: deleteError } = await supabase
      .from('exercise_media')
      .delete()
      .in('exercise_id', exIds)
      .in('type', ['video', 'image']);
    if (deleteError) {
      console.warn('⚠️ Warning during media cleanup:', deleteError.message);
    }
  }

  // 4. Process exercise-brugger-relief
  const bruggerEx = slugToExercise.get('brugger-relief');
  if (bruggerEx) {
    console.log(`🎬 Processing assets for: ${bruggerEx.name} (${bruggerEx.slug})...`);
    
    // Videos mapping
    const videos = [
      { local: '1.mp4', remote: 'step-01.mp4', order: 1 },
      { local: '2.mp4', remote: 'step-02.mp4', order: 2 },
      { local: '3.mp4', remote: 'step-03.mp4', order: 3 },
      { local: '4.mp4', remote: 'step-04.mp4', order: 4 },
      { local: '5.mp4', remote: 'step-05.mp4', order: 5 },
      { local: '6.mp4', remote: 'step-06.mp4', order: 6 },
    ];
    for (const v of videos) {
      const localPath = path.join(LOCAL_VIDEOS_DIR, 'exercise-brugger-relief', v.local);
      if (fs.existsSync(localPath)) {
        const storagePath = `brugger-relief/${v.remote}`;
        const publicUrl = await uploadToStorage('exercise-videos', storagePath, localPath);
        
        await supabase.from('exercise_media').insert({
          exercise_id: bruggerEx.id,
          type: 'video',
          url: publicUrl,
          is_primary: false,
          sort_order: v.order,
          metadata: { source: 'supabase', step_order: v.order }
        });
        console.log(`  → Uploaded video: ${v.remote}`);
      }
    }

    // Images mapping
    const images = [
      { local: 'exercise-brugger-relief-0.png', remote: 'step-01.png', order: 1 },
      { local: 'exercise-brugger-relief-1.png', remote: 'step-02.png', order: 2 },
      { local: 'exercise-brugger-relief-2.png', remote: 'step-03.png', order: 3 },
      { local: 'exercise-brugger-relief-3.png', remote: 'step-04.png', order: 4 },
      { local: 'exercise-brugger-relief-4.png', remote: 'step-05.png', order: 5 },
      { local: 'exercise-brugger-relief-5.png', remote: 'step-06.png', order: 6 },
      { local: 'exercise-brugger-relief-6.png', remote: 'step-07.png', order: 7 },
      { local: 'exercise-brugger-relief-7.png', remote: 'step-08.png', order: 8 },
    ];
    for (const img of images) {
      const localPath = path.join(LOCAL_VIDEOS_DIR, 'exercise-brugger-relief', img.local);
      if (fs.existsSync(localPath)) {
        const storagePath = `brugger-relief/${img.remote}`;
        const publicUrl = await uploadToStorage('exercise-videos', storagePath, localPath);
        
        await supabase.from('exercise_media').insert({
          exercise_id: bruggerEx.id,
          type: 'image',
          url: publicUrl,
          is_primary: false,
          sort_order: img.order,
          metadata: { source: 'supabase', step_order: img.order }
        });
        console.log(`  → Uploaded step image: ${img.remote}`);
      }
    }
  }

  // 5. Process exercise-calf-raises
  const calfEx = slugToExercise.get('calf-raises');
  if (calfEx) {
    console.log(`🎬 Processing assets for: ${calfEx.name} (${calfEx.slug})...`);
    
    // Videos mapping
    const videos = [
      { local: '1.mp4', remote: 'step-01.mp4', order: 1 },
      { local: '2.mp4', remote: 'step-02.mp4', order: 2 },
      { local: '3.mp4', remote: 'step-03.mp4', order: 3 },
      { local: '4.mp4', remote: 'step-04.mp4', order: 4 },
      { local: '5.mp4', remote: 'step-05.mp4', order: 5 },
      { local: '7.mp4', remote: 'step-06.mp4', order: 6 },
      { local: '8.mp4', remote: 'step-07.mp4', order: 7 },
      { local: '9.mp4', remote: 'step-08.mp4', order: 8 },
      { local: 'last.mp4', remote: 'step-09.mp4', order: 9 },
    ];
    for (const v of videos) {
      const localPath = path.join(LOCAL_VIDEOS_DIR, 'exercise-calf-raises', v.local);
      if (fs.existsSync(localPath)) {
        const storagePath = `calf-raises/${v.remote}`;
        const publicUrl = await uploadToStorage('exercise-videos', storagePath, localPath);
        
        await supabase.from('exercise_media').insert({
          exercise_id: calfEx.id,
          type: 'video',
          url: publicUrl,
          is_primary: false,
          sort_order: v.order,
          metadata: { source: 'supabase', step_order: v.order }
        });
        console.log(`  → Uploaded video: ${v.remote}`);
      }
    }

    // Images mapping
    const images = [
      { local: 'exercise-calf-raises-Start.png', remote: 'step-01.png', order: 1 },
      { local: 'exercise-calf-raises-1.png', remote: 'step-02.png', order: 2 },
      { local: 'exercise-calf-raises-2.png', remote: 'step-03.png', order: 3 },
      { local: 'exercise-calf-raises-3.png', remote: 'step-04.png', order: 4 },
      { local: 'exercise-calf-raises-4.png', remote: 'step-05.png', order: 5 },
      { local: 'exercise-calf-raises-5.png', remote: 'step-06.png', order: 6 },
      { local: 'exercise-calf-raises-6.png', remote: 'step-07.png', order: 7 },
      { local: 'exercise-calf-raises-End.png', remote: 'step-08.png', order: 8 },
    ];
    for (const img of images) {
      const localPath = path.join(LOCAL_VIDEOS_DIR, 'exercise-calf-raises', img.local);
      if (fs.existsSync(localPath)) {
        const storagePath = `calf-raises/${img.remote}`;
        const publicUrl = await uploadToStorage('exercise-videos', storagePath, localPath);
        
        await supabase.from('exercise_media').insert({
          exercise_id: calfEx.id,
          type: 'image',
          url: publicUrl,
          is_primary: false,
          sort_order: img.order,
          metadata: { source: 'supabase', step_order: img.order }
        });
        console.log(`  → Uploaded step image: ${img.remote}`);
      }
    }
  }

  // 6. Process and upload overall thumbnails for EVERY exercise in database
  console.log('🖼 Processing and uploading thumbnails for all exercises...');
  for (const ex of exercises) {
    const assetFilename = `exercise-${ex.slug}.png`;
    const localAssetPath = path.join(LOCAL_ASSETS_DIR, assetFilename);

    if (fs.existsSync(localAssetPath)) {
      const storagePath = `${ex.slug}/thumbnail.png`;
      console.log(`  → Uploading thumbnail for: ${ex.slug}...`);
      const publicUrl = await uploadToStorage('exercise-videos', storagePath, localAssetPath);

      // Set any other thumbnails for this exercise to non-primary
      await supabase
        .from('exercise_media')
        .update({ is_primary: false })
        .eq('exercise_id', ex.id)
        .eq('type', 'thumbnail');

      // Insert new primary thumbnail
      const { data: existingThumb } = await supabase
        .from('exercise_media')
        .select('id')
        .eq('exercise_id', ex.id)
        .eq('url', publicUrl)
        .maybeSingle();

      if (existingThumb) {
        await supabase
          .from('exercise_media')
          .update({ is_primary: true })
          .eq('id', existingThumb.id);
      } else {
        await supabase.from('exercise_media').insert({
          exercise_id: ex.id,
          type: 'thumbnail',
          url: publicUrl,
          is_primary: true,
          sort_order: 0,
          metadata: { source: 'supabase' }
        });
      }
      console.log(`    ✓ Thumbnail registered for ${ex.slug}`);
    } else {
      console.log(`  ⚠️ Local thumbnail asset not found on disk: ${assetFilename} (Skipping)`);
    }
  }

  console.log('✨ All assets uploaded and database records seeded successfully!');
}

main().catch(err => {
  console.error('❌ Seeding failed with error:', err.message);
  process.exit(1);
});
