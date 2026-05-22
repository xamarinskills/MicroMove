import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseAdmin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function testOverview() {
  const userId = '23b0c5e7-6a4a-4217-a8e6-c96e8bba3846';
  try {
      const [profileRes, streakRes, sessionsRes] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', userId).single(),
        supabaseAdmin.from('user_streaks').select('*').eq('user_id', userId).maybeSingle(),
        supabaseAdmin
          .from('scheduled_sessions')
          .select('*')
          .eq('user_id', userId)
          .gte('scheduled_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
          .lte('scheduled_at', new Date(new Date().setHours(23, 59, 59, 999)).toISOString())
          .order('scheduled_at', { ascending: true })
      ]);

      if (profileRes.error || !profileRes.data) {
        console.error('Profile fetch failed', profileRes.error);
        return;
      }

      const p = profileRes.data;
      const plan = p.plan || 'free';
      const isPremium = plan !== 'free';
      const isBasicPlus = ['basic', 'pro', 'team'].includes(plan);

      const s = streakRes.data || {};
      const todaySessions = sessionsRes.data || [];

      // 2. Format today's schedule
      const today_schedule = todaySessions.map(sess => ({
        id: sess.id,
        time: new Date(sess.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        exercise: sess.title,
        status: sess.status,
        duration_secs: (sess.duration_min || 0) * 60
      }));

      console.log("Success!");
  } catch (err) {
      console.error("Overview error:", err);
  }
}
testOverview();
