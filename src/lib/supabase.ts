import { createClient } from '@supabase/supabase-js';

// Configura con tu anon/public key del dashboard de Supabase → Settings → API
const SUPABASE_URL = 'https://mlyipbknrbipwceclazn.supabase.co';
const SUPABASE_ANON_KEY = 'REEMPLAZA_CON_TU_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
