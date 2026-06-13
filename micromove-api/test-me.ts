import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!);

async function testMe() {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'testuser123@company.com',
    password: 'Password123!'
  });
  
  if (error || !data.session) {
    console.error("Login failed:", error);
    return;
  }

  const token = data.session.access_token;
  console.log("Got token");

  const res = await fetch('http://localhost:5001/api/auth/me', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('GET /me Status:', res.status);
  console.log(await res.text());
  
  const res2 = await fetch('http://localhost:5001/api/dashboard', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('GET /dashboard Status:', res2.status);
  console.log(await res2.text());
}
testMe();
