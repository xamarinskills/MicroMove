import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function checkErrors() {
  const userId = '23b0c5e7-6a4a-4217-a8e6-c96e8bba3846';
  const profileRes = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, bio, role, plan, is_active, last_seen_at, created_at, updated_at, timezone')
      .eq('id', userId)
      .single();
  console.log("me.ts error:", profileRes.error);

  const streakRes = await supabase.from('user_streaks').select('*').eq('user_id', userId).maybeSingle();
  console.log("streak error:", streakRes.error);

  const sessionsRes = await supabase
    .from('scheduled_sessions')
    .select('*')
    .eq('user_id', userId);
  console.log("sessions error:", sessionsRes.error);
}
checkErrors();
