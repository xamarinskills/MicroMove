import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function checkProfile() {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', '23b0c5e7-6a4a-4217-a8e6-c96e8bba3846');
  console.log("Profiles:", data, error);
}
checkProfile();
