// =============================================
// Supabase Client — StudentsHelper
// =============================================
const SUPABASE_URL  = 'https://tytesbmeywfxlavswkpr.supabase.co';
const SUPABASE_KEY  = 'sb_publishable_qbJLtFatH4zqaPj6vZcahQ_cLFs68Ab';

// createClient is injected by the CDN <script> above this file
const { createClient } = window.supabase;
window.sb = createClient(SUPABASE_URL, SUPABASE_KEY);
