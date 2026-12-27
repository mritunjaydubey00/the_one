import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

// Supports both legacy JWT anon keys AND new Supabase Publishable Keys (sb_p_...)
export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: {
    headers: {
      // Pass publishable key header if using the new key format
      ...(supabaseKey.startsWith('sb_p_') || supabaseKey.startsWith('sb_publishable')
        ? { apikey: supabaseKey }
        : {}),
    },
  },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
