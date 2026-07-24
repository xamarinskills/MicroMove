// src/lib/supabase.js
// Re-export single TypeScript client instance to guarantee ONE Supabase client singleton across both TS and JS modules.

import { supabase } from './supabase';

export { supabase };
export default supabase;
