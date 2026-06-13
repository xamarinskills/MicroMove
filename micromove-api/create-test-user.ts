import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing Supabase URL or Service Role Key");
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createVerifiedUser() {
  const email = 'testuser123@company.com';
  const password = 'Password123!';

  console.log(`Creating auto-verified user: ${email}...`);

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // This bypasses the email verification step!
    user_metadata: {
      first_name: 'Test',
      last_name: 'User',
      display_name: 'Test User'
    }
  });

  if (error) {
    console.error("Failed to create user:", error.message);
  } else {
    console.log("✅ User created and verified successfully!");
    console.log("User ID:", data.user.id);
    console.log("Email:", email);
    console.log("Password:", password);
    console.log("\nYou can now go to http://localhost:5173/login and log in immediately.");
  }
}

createVerifiedUser();
