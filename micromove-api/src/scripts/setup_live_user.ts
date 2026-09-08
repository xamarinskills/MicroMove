import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';

const adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const email = 'e2e-live-team@micromove.io';
  const password = 'Password123!';

  console.log('Setting up live test user:', email);
  const { data: user, error: err } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: 'E2E Live Tester' },
  });

  if (err) {
    console.log('User create info:', err.message);
  } else {
    console.log('User created with ID:', user.user.id);
  }

  // Find user ID
  const { data: usersData } = await adminClient.auth.admin.listUsers();
  const targetUser = usersData?.users?.find(u => u.email === email);

  if (targetUser) {
    console.log('Target user ID:', targetUser.id);
    await adminClient
      .from('profiles')
      .update({ plan: 'pro', display_name: 'E2E Live Tester' })
      .eq('id', targetUser.id);
    console.log('Profile plan set to "pro"');
  }

  // Sign in to verify token generation
  const anonClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  const { data: loginData, error: loginErr } = await anonClient.auth.signInWithPassword({ email, password });
  if (loginErr) {
    console.error('Login error:', loginErr.message);
  } else {
    console.log('✅ SIGN IN SUCCESSFUL!');
    console.log('User ID:', loginData.user?.id);
    console.log('Access Token Length:', loginData.session?.access_token?.length);
  }
}

main();
