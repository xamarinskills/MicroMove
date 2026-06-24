-- ── ADD COLUMNS TO BADGES TABLE ───────────────────────────────────────────
ALTER TABLE badges
ADD COLUMN IF NOT EXISTS emoji TEXT,
ADD COLUMN IF NOT EXISTS difficulty TEXT,
ADD COLUMN IF NOT EXISTS tooltip TEXT,
ADD COLUMN IF NOT EXISTS visual_theme TEXT,
ADD COLUMN IF NOT EXISTS accent_color TEXT,
ADD COLUMN IF NOT EXISTS progress_color TEXT,
ADD COLUMN IF NOT EXISTS card_border_color TEXT,
ADD COLUMN IF NOT EXISTS status_type TEXT,
ADD COLUMN IF NOT EXISTS display_order INTEGER,
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS gradient_start TEXT,
ADD COLUMN IF NOT EXISTS gradient_end TEXT,
ADD COLUMN IF NOT EXISTS category_label TEXT;

-- ── SEED/UPDATE BADGES CATALOG ─────────────────────────────────────────────

-- Helper function to upsert badge presentation metadata
CREATE OR REPLACE FUNCTION upsert_badge_metadata(
    p_slug TEXT,
    p_name TEXT,
    p_desc TEXT,
    p_points INTEGER,
    p_category TEXT,
    p_condition_type TEXT,
    p_condition_value INTEGER,
    p_emoji TEXT,
    p_difficulty TEXT,
    p_tooltip TEXT,
    p_visual_theme TEXT,
    p_accent_color TEXT,
    p_progress_color TEXT,
    p_card_border_color TEXT,
    p_status_type TEXT,
    p_display_order INTEGER,
    p_is_featured BOOLEAN,
    p_gradient_start TEXT,
    p_gradient_end TEXT,
    p_category_label TEXT
) RETURNS VOID AS $$
BEGIN
    INSERT INTO badges (
        slug, name, description, points, category, condition_type, condition_value,
        emoji, difficulty, tooltip, visual_theme, accent_color, progress_color,
        card_border_color, status_type, display_order, is_featured, gradient_start, gradient_end, category_label
    ) VALUES (
        p_slug, p_name, p_desc, p_points, p_category, p_condition_type, p_condition_value,
        p_emoji, p_difficulty, p_tooltip, p_visual_theme, p_accent_color, p_progress_color,
        p_card_border_color, p_status_type, p_display_order, p_is_featured, p_gradient_start, p_gradient_end, p_category_label
    )
    ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        description = COALESCE(EXCLUDED.description, badges.description),
        points = EXCLUDED.points,
        category = EXCLUDED.category,
        condition_type = EXCLUDED.condition_type,
        condition_value = EXCLUDED.condition_value,
        emoji = EXCLUDED.emoji,
        difficulty = EXCLUDED.difficulty,
        tooltip = EXCLUDED.tooltip,
        visual_theme = EXCLUDED.visual_theme,
        accent_color = EXCLUDED.accent_color,
        progress_color = EXCLUDED.progress_color,
        card_border_color = EXCLUDED.card_border_color,
        status_type = EXCLUDED.status_type,
        display_order = EXCLUDED.display_order,
        is_featured = EXCLUDED.is_featured,
        gradient_start = EXCLUDED.gradient_start,
        gradient_end = EXCLUDED.gradient_end,
        category_label = EXCLUDED.category_label;
END;
$$ LANGUAGE plpgsql;

-- 1. Consistency / Streak themed
SELECT upsert_badge_metadata('first-step', 'First Step', 'Complete your very first exercise break', 10, 'streak', 'session_count', 1, '🌱', 'Beginner', 'Awarded the moment you finish your first 90-second break session.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 1, true, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('getting-started', 'Getting Started', 'Complete 3 days of exercise breaks in a row', 25, 'streak', 'streak_days', 3, '🌅', 'Beginner', 'Complete 3 days of exercise breaks in a row.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 2, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('on-a-roll', 'On a Roll', 'Maintain a 7-day streak — one full week of consistent movement', 75, 'streak', 'streak_days', 7, '🎯', 'Intermediate', 'Maintain a 7-day streak — one full week of consistent movement.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 3, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('two-week-warrior', 'Two Week Warrior', 'Keep your streak alive for 14 consecutive days', 150, 'streak', 'streak_days', 14, '🗓️', 'Intermediate', 'Keep your streak alive for 14 consecutive days.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 4, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('monthly-mover', 'Monthly Mover', '30-day unbroken streak — a full month of daily breaks!', 300, 'streak', 'streak_days', 30, '💯', 'Advanced', '30-day unbroken streak — a full month of daily breaks!', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 5, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('quarter-strong', 'Quarter Strong', '90 consecutive days — you have made movement a true habit', 750, 'streak', 'streak_days', 90, '🔩', 'Advanced', '90 consecutive days — you have made movement a true habit.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 6, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('half-year-hero', 'Half Year Hero', '180-day streak — exceptional commitment to your health', 1500, 'streak', 'streak_days', 180, '🏆', 'Advanced', '180-day streak — exceptional commitment to your health.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 7, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('year-of-movement', 'Year of Movement', '365-day unbroken streak — an extraordinary achievement', 5000, 'streak', 'streak_days', 365, '🌟', 'Advanced', '365-day unbroken streak — an extraordinary achievement.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 8, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('early-bird', 'Early Bird', 'Complete an exercise break before 9am on 5 different days', 100, 'schedule', 'custom', 5, '🌅', 'Beginner', 'Complete an exercise break before 9am on 5 different days.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 9, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('lunchtime-lifter', 'Lunchtime Lifter', 'Complete a break between 11:30 AM and 1:30 PM on 5 days', 75, 'schedule', 'custom', 5, '🍱', 'Beginner', 'Complete a break between 11:30 AM and 1:30 PM on 5 days.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 10, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('perfectly-timed', 'Perfectly Timed', 'Never miss a scheduled break for 5 days straight', 150, 'schedule', 'no_skip_days', 5, '⏱️', 'Intermediate', 'Never miss a scheduled break for 5 days straight.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 11, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('habit-locked', 'Habit Locked', 'Complete breaks at the same time every day for 7 days', 200, 'schedule', 'custom', 7, '🔒', 'Advanced', 'Complete breaks at the same time every day for 7 days.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 12, false, '#C8F135', '#35F1C8', 'Consistency');

-- 2. Hydration themed
SELECT upsert_badge_metadata('hydrated', 'Hydrated', 'Log your first glass of water using a hydration reminder', 10, 'hydration', 'custom', 1, '💧', 'Beginner', 'Tap the hydration reminder notification and confirm you drank water.', 'hydration', '#358CF1', '#358CF1', 'rgba(53,140,241,.3)', 'earned', 13, false, '#358CF1', '#35F1C8', 'Hydration');
SELECT upsert_badge_metadata('hydration-pro', 'Hydration Pro', 'Drink water 5 times in a single workday', 50, 'hydration', 'custom', 5, '🚰', 'Intermediate', 'Five confirmed hydration check-ins on the same calendar day unlocks this badge.', 'hydration', '#358CF1', '#358CF1', 'rgba(53,140,241,.3)', 'earned', 14, false, '#358CF1', '#35F1C8', 'Hydration');
SELECT upsert_badge_metadata('hydration-hero', 'Hydration Hero', 'Log water intake every day for 10 consecutive days', 150, 'hydration', 'custom', 10, '🌊', 'Intermediate', 'At least one confirmed hydration per day keeps the streak alive.', 'hydration', '#358CF1', '#358CF1', 'rgba(53,140,241,.3)', 'earned', 15, false, '#358CF1', '#35F1C8', 'Hydration');
SELECT upsert_badge_metadata('water-master', 'Water Master', 'Complete 50 total hydration check-ins', 300, 'hydration', 'custom', 50, '🏆', 'Advanced', 'Cumulative across all days — every confirmed water reminder counts.', 'hydration', '#358CF1', '#358CF1', 'rgba(53,140,241,.3)', 'earned', 16, false, '#358CF1', '#35F1C8', 'Hydration');

-- 3. Eye Care themed
SELECT upsert_badge_metadata('eyes-relaxed', 'Eyes Relaxed', 'Perform the 20-20-20 rule once to relax your eyes', 10, 'eyecare', 'custom', 1, '👁️', 'Beginner', 'Complete any single Eye Break 20-20-20 notification.', 'eyecare', '#35F1C8', '#35F1C8', 'rgba(53,241,200,.3)', 'earned', 17, false, '#35F1C8', '#358CF1', 'Eye Care');
SELECT upsert_badge_metadata('blink-master', 'Blink Master', 'Complete 20 eye breaks to reduce digital eye strain', 50, 'eyecare', 'custom', 20, '✨', 'Intermediate', 'All 20-20-20 breaks count cumulatively regardless of which day they were taken.', 'eyecare', '#35F1C8', '#35F1C8', 'rgba(53,241,200,.3)', 'earned', 18, false, '#35F1C8', '#358CF1', 'Eye Care');
SELECT upsert_badge_metadata('eye-guardian', 'Eye Guardian', 'Complete 50 eye breaks across your journey', 150, 'eyecare', 'custom', 50, '🔬', 'Advanced', 'Complete 50 eye breaks across your journey.', 'eyecare', '#35F1C8', '#35F1C8', 'rgba(53,241,200,.3)', 'earned', 19, false, '#35F1C8', '#358CF1', 'Eye Care');
SELECT upsert_badge_metadata('eye-soother', 'Eye Soother', 'Complete 10 eye exercises', 75, 'explorer', 'custom', 10, '👓', 'Beginner', 'Perform eye relaxation exercises.', 'eyecare', '#35F1C8', '#35F1C8', 'rgba(53,241,200,.3)', 'earned', 20, false, '#35F1C8', '#358CF1', 'Eye Care');
SELECT upsert_badge_metadata('breath-master', 'Breath Master', 'Complete 20 deep breathing exercises', 75, 'explorer', 'custom', 20, '🧘', 'Advanced', 'Only Full Body Reset breathing exercises count toward this badge.', 'eyecare', '#35F1C8', '#35F1C8', 'rgba(53,241,200,.3)', 'earned', 21, false, '#35F1C8', '#358CF1', 'Eye Care');

-- 4. Exercises themed
SELECT upsert_badge_metadata('stretch-master', 'Stretch Master', 'Complete 10 stretch exercises across any session', 100, 'exercises', 'custom', 10, '🤸', 'Intermediate', 'Any exercise from any category counts. Cumulative across all your sessions.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 22, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('neck-ninja', 'Neck Ninja', 'Complete 30 Neck & Shoulder exercises', 75, 'explorer', 'category_count', 30, '🦒', 'Intermediate', 'Only exercises in the Neck & Shoulders category count toward this badge.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 23, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('back-defender', 'Back Defender', 'Complete 25 Back & Core exercises', 100, 'exercises', 'custom', 25, '🔵', 'Intermediate', 'Only Back & Core category exercises count. Cat-Cow, seated twists, pelvic tilts all qualify.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 24, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('centurion', 'Centurion', 'Complete 100 total exercise sessions across your journey', 500, 'exercises', 'custom', 100, '💪', 'Advanced', 'Complete 100 total exercise sessions across your entire MicroMove journey.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 25, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('wrist-whisperer', 'Wrist Whisperer', 'Complete 10 wrist and hand exercises', 75, 'explorer', 'category_count', 10, '🖱️', 'Beginner', 'Complete 10 wrist and hand exercises.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 26, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('core-crusher', 'Core Crusher', 'Complete 20 Lower Back & Core exercises', 75, 'explorer', 'category_count', 20, '🏋️', 'Intermediate', 'Complete 20 Lower Back & Core exercises.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 27, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('shoulder-opener', 'Shoulder Opener', 'Complete 10 shoulder mobility exercises', 75, 'explorer', 'category_count', 10, '👐', 'Beginner', 'Complete 10 shoulder mobility exercises.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 28, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('hip-liberator', 'Hip Liberator', 'Complete 15 hip opening exercises', 75, 'explorer', 'category_count', 15, '🔓', 'Intermediate', 'Complete 15 hip opening exercises.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 29, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('full-body-fanatic', 'Full Body Fanatic', 'Complete exercises from all 10 categories at least once', 250, 'explorer', 'all_categories', 10, '🕺', 'Advanced', 'Complete exercises from all 10 categories at least once.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 30, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('neck-relief', 'Neck Relief', 'Log 30 neck-targeted sessions with active Tech Neck', 150, 'recovery', 'custom', 30, '💆', 'Intermediate', 'Log 30 neck-targeted sessions with an active Tech Neck condition.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 31, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('back-to-life', 'Back to Life', 'Complete 30 lower back exercises with active back pain', 150, 'recovery', 'custom', 30, '脊', 'Intermediate', 'Complete 30 lower back exercises with active back pain tracked.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 32, false, '#F1358C', '#8C35F1', 'Exercises');
SELECT upsert_badge_metadata('wrist-relief', 'Wrist Relief', 'Complete 30 wrist sessions with active carpal tunnel', 150, 'recovery', 'custom', 30, '✍️', 'Intermediate', 'Complete 30 wrist sessions with carpal tunnel tracked.', 'exercises', '#F1358C', '#F1358C', 'rgba(241,53,140,.3)', 'earned', 33, false, '#F1358C', '#8C35F1', 'Exercises');

-- 5. Streaks themed
SELECT upsert_badge_metadata('week-warrior', 'Week Warrior', 'Maintain a 7-day streak of consistent movement', 100, 'streaks', 'custom', 7, '⚡', 'Beginner', 'Complete at least one exercise break per day for 7 consecutive days.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 34, false, '#F1A935', '#F1358C', 'Streaks');
SELECT upsert_badge_metadata('fortnight', 'Fortnight Force', 'Maintain a 14-day unbroken streak', 150, 'streaks', 'custom', 14, '🗓️', 'Intermediate', 'Maintain a 14-day unbroken streak.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 35, false, '#F1A935', '#F1358C', 'Streaks');
SELECT upsert_badge_metadata('unstoppable', 'Unstoppable', 'Achieve a 30-day streak of daily movement breaks', 300, 'streaks', 'custom', 30, '🚀', 'Advanced', 'Achieve a 30-day streak.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 36, false, '#F1A935', '#F1358C', 'Streaks');
SELECT upsert_badge_metadata('weekend-warrior', 'Weekend Warrior', 'Complete breaks on Saturday and Sunday', 200, 'special', 'custom', 2, '🤠', 'Intermediate', 'Complete at least one break on Saturday and Sunday.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 37, false, '#F1A935', '#F1358C', 'Streaks');
SELECT upsert_badge_metadata('comeback-kid', 'Comeback Kid', 'Resume breaks after being inactive for 3+ days', 150, 'special', 'custom', 3, '🔙', 'Intermediate', 'Resume breaks after being inactive for 3+ days.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 38, false, '#F1A935', '#F1358C', 'Streaks');
SELECT upsert_badge_metadata('micromove-og', 'MicroMove OG', 'Awarded to core posture community members', 1000, 'special', 'custom', 1, '👑', 'Advanced', 'Welcome to the core community of posture champions.', 'streaks', '#F1A935', '#F1A935', 'rgba(241,169,53,.3)', 'earned', 39, false, '#F1A935', '#F1358C', 'Streaks');

-- 6. Milestones themed
SELECT upsert_badge_metadata('pain-crusher', 'Pain Crusher', 'Achieve a pain score of 2.0 or below', 250, 'milestone', 'custom', 2, '💊', 'Advanced', 'Movement is medicine — achieve a pain score of 2.0 or below.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 40, true, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('health-champion', 'Health Champion', 'Reach a health score of 90 or above', 500, 'milestone', 'custom', 90, '🏆', 'Advanced', 'Reach a health score of 90 or above.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 41, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('pain-warrior', 'Pain Warrior', 'Maintain 14-day streak with active condition', 400, 'recovery', 'custom', 14, '🛡️', 'Intermediate', 'Maintain a 14-day streak while managing an active condition.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 42, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('team-player', 'Team Player', 'Join a team and support corporate health', 50, 'team', 'custom', 1, '🤝', 'Beginner', 'Join a team.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 43, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('team-motivator', 'Team Motivator', 'Finish in the top 3 on your team leaderboard for a week', 200, 'team', 'custom', 1, '📣', 'Intermediate', 'Finish in the top 3 on your team leaderboard for a week.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 44, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('team-champion', 'Team Champion', 'Lead your team leaderboard for a full month', 500, 'team', 'custom', 1, '🎖️', 'Advanced', 'Lead your team leaderboard for a full month.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 45, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('desk-breaker', 'Desk Breaker', 'Complete 10 exercise breaks', 50, 'milestone', 'session_count', 10, '🔨', 'Beginner', 'Complete 10 exercise breaks.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 46, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('movement-maker', 'Movement Maker', 'Complete 25 exercise sessions', 100, 'milestone', 'session_count', 25, '🏃', 'Intermediate', 'Complete 25 exercise sessions.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 47, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('fifty-sessions', 'Fifty Sessions', 'Hit the 50-session mark', 200, 'milestone', 'session_count', 50, '📈', 'Intermediate', 'Hit the 50-session mark — you are building a real practice.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 48, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('century-club', 'Century Club', '100 sessions completed. Welcome to the club', 400, 'milestone', 'session_count', 100, '💯', 'Advanced', '100 sessions completed. Welcome to the club.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 49, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('unstoppable-250', 'Unstoppable 250', '250 sessions — movement is your superpower', 750, 'milestone', 'session_count', 250, '🏔️', 'Advanced', '250 sessions — movement is clearly your superpower.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 50, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('elite-500', 'Elite 500', '500 sessions completed. Elite status unlocked', 1500, 'milestone', 'session_count', 500, '🏅', 'Advanced', '500 sessions completed. Elite status unlocked.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 51, false, '#8C35F1', '#F1358C', 'Milestones');
SELECT upsert_badge_metadata('legend-1000', 'Legend 1000', '1,000 sessions — you are a MicroMove legend', 5000, 'milestone', 'session_count', 1000, '🐉', 'Advanced', '1,000 sessions — you are a MicroMove legend.', 'milestones', '#8C35F1', '#8C35F1', 'rgba(140,53,241,.3)', 'earned', 52, false, '#8C35F1', '#F1358C', 'Milestones');

-- 7. Setup themed (Fall back to Consistency)
SELECT upsert_badge_metadata('profile-complete', 'Profile Complete', 'Complete your profile setup', 30, 'setup', 'custom', 1, '👤', 'Beginner', 'Complete your profile setup.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 53, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('goal-setter', 'Goal Setter', 'Set your first active health goal', 20, 'setup', 'custom', 1, '🎯', 'Beginner', 'Set your first active health goal.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 54, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('condition-tracker', 'Condition Tracker', 'Track your pain conditions', 20, 'setup', 'custom', 1, '📊', 'Beginner', 'Track your pain conditions.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 55, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('schedule-master', 'Schedule Master', 'Configure your weekly movement schedule', 50, 'setup', 'custom', 1, '📅', 'Beginner', 'Configure your weekly movement schedule.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 56, false, '#C8F135', '#35F1C8', 'Consistency');

-- 8. Special / Other themed (Fall back to Streaks / Consistency)
SELECT upsert_badge_metadata('night-owl', 'Night Owl', 'Complete a break after 8:00 PM', 100, 'special', 'custom', 1, '🦉', 'Beginner', 'Complete a break after 8:00 PM.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 57, false, '#C8F135', '#35F1C8', 'Consistency');
SELECT upsert_badge_metadata('speed-demon', 'Speed Demon', 'Complete a break in record time', 50, 'special', 'custom', 1, '🏎️', 'Beginner', 'Complete a break in record time.', 'consistency', '#C8F135', '#C8F135', 'rgba(200,241,53,.3)', 'earned', 58, false, '#C8F135', '#35F1C8', 'Consistency');

-- Cleanup temporary helper
DROP FUNCTION upsert_badge_metadata;

-- ── TRIGGER FUNCTION FOR SESSION COMPLETION ────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_session_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_user_id UUID;
    v_last_active DATE;
    v_current_streak INTEGER;
    v_longest_streak INTEGER;
    v_total_sessions INTEGER;
    v_badge RECORD;
    v_already_earned BOOLEAN;
    v_timezone TEXT;
    v_user_local_date DATE;
BEGIN
    -- Only fire when status transitions to 'completed'
    IF (NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed')) THEN
        v_user_id := NEW.user_id;
        
        -- Fetch existing streak profile for this user and their timezone
        SELECT 
            us.last_active_date, 
            us.current_streak, 
            us.longest_streak, 
            us.total_sessions,
            p.timezone
        INTO 
            v_last_active, 
            v_current_streak, 
            v_longest_streak, 
            v_total_sessions,
            v_timezone
        FROM public.user_streaks us
        LEFT JOIN public.profiles p ON p.id = us.user_id
        WHERE us.user_id = v_user_id;
        
        -- Create record if not found (fallback)
        IF NOT FOUND THEN
            INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, total_sessions)
            VALUES (v_user_id, 0, 0, 0)
            RETURNING last_active_date, current_streak, longest_streak, total_sessions
            INTO v_last_active, v_current_streak, v_longest_streak, v_total_sessions;
        END IF;

        -- Normalize non-standard timezone names
        IF v_timezone LIKE 'UTC-05:00 Eastern Time%' THEN
            v_timezone := 'America/New_York';
        ELSIF v_timezone LIKE 'UTC-06:00 Central Time%' THEN
            v_timezone := 'America/Chicago';
        ELSIF v_timezone LIKE 'UTC-07:00 Mountain Time%' THEN
            v_timezone := 'America/Denver';
        ELSIF v_timezone LIKE 'UTC-08:00 Pacific Time%' THEN
            v_timezone := 'America/Los_Angeles';
        ELSIF v_timezone LIKE 'UTC+00:00 GMT%' THEN
            v_timezone := 'Europe/London';
        ELSIF v_timezone LIKE 'UTC+01:00 Central European%' THEN
            v_timezone := 'Europe/Paris';
        ELSIF v_timezone LIKE 'UTC+05:30 India%' THEN
            v_timezone := 'Asia/Kolkata';
        ELSIF v_timezone LIKE 'UTC+08:00 China%' THEN
            v_timezone := 'Asia/Shanghai';
        ELSIF v_timezone LIKE 'UTC+09:00 Japan%' THEN
            v_timezone := 'Asia/Tokyo';
        END IF;

        -- Fallback to America/New_York (or UTC) if empty or null
        IF v_timezone IS NULL OR v_timezone = '' THEN
            v_timezone := 'America/New_York';
        END IF;

        -- Convert completed_at timestamp to user's local date
        v_user_local_date := (NEW.completed_at AT TIME ZONE v_timezone)::date;

        -- 1. Increment completed session count
        v_total_sessions := v_total_sessions + 1;
        
        -- 2. Calculate daily streak using local user dates
        IF v_last_active IS NULL THEN
            v_current_streak := 1;
        ELSIF v_last_active = v_user_local_date THEN
            -- User already logged a session today; streak doesn't change
            NULL;
        ELSIF v_last_active = v_user_local_date - 1 THEN
            -- Completed yesterday; extend streak
            v_current_streak := v_current_streak + 1;
        ELSE
            -- Inactivity gap; reset streak to 1
            v_current_streak := 1;
        END IF;
        
        -- Update longest streaks
        IF v_current_streak > v_longest_streak THEN
            v_longest_streak := v_current_streak;
        END IF;
        
        -- Update the user's streak accumulator row
        UPDATE public.user_streaks
        SET current_streak = v_current_streak,
            longest_streak = v_longest_streak,
            highest_streak = v_longest_streak,
            total_sessions = v_total_sessions,
            last_active_date = v_user_local_date,
            updated_at = NOW()
        WHERE user_id = v_user_id;
        
        -- 3. Evaluate Badges Catalog
        FOR v_badge IN 
            SELECT id, slug, condition_type, condition_value, points 
            FROM public.badges 
        LOOP
            -- Check if user already earned this specific badge
            SELECT EXISTS (
                SELECT 1 FROM public.user_badges 
                WHERE user_id = v_user_id AND badge_id = v_badge.id
            ) INTO v_already_earned;
            
            IF NOT v_already_earned THEN
                -- Match against session count milestones
                IF v_badge.condition_type = 'session_count' AND v_total_sessions >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points
                    UPDATE public.user_streaks
                    SET total_points = total_points + v_badge.points
                    WHERE user_id = v_user_id;
                    
                -- Match against streak day milestones
                ELSIF v_badge.condition_type = 'streak_days' AND v_longest_streak >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points
                    UPDATE public.user_streaks
                    SET total_points = total_points + v_badge.points
                    WHERE user_id = v_user_id;
                END IF;
            END IF;
        END LOOP;
        
    END IF;
    RETURN NEW;
END;
$function$;

-- Re-bind trigger to scheduled_sessions table if needed
DROP TRIGGER IF EXISTS trg_scheduled_sessions_complete ON public.scheduled_sessions;
CREATE TRIGGER trg_scheduled_sessions_complete
    AFTER UPDATE ON public.scheduled_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_session_completion();

