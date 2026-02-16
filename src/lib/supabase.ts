import { createClient } from '@supabase/supabase-js';

// Configura con tu anon/public key del dashboard de Supabase → Settings → API
const SUPABASE_URL = 'https://mlyipbknrbipwceclazn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1seWlwYmtucmJpcHdjZWNsYXpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwOTk5ODQsImV4cCI6MjA4NjY3NTk4NH0.ouWI5EvC15ULTwJehLrq2rSG4bD78QSyS7chmUF6S50';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
