import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

async function updateUsers() {
  const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
  if (error) {
    console.error("List users error:", error);
    return;
  }
  
  console.log(`Found ${users.length} users. Auto-confirming all...`);
  
  for (const user of users) {
    if (!user.email_confirmed_at) {
      console.log(`Confirming user: ${user.email}`);
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        email_confirm: true
      });
    }
  }
  console.log("Done!");
}

updateUsers();
