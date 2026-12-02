export const SUPABASE_URL = "https://itcropqmpdqlovigeydd.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_G2aSd_fp-CGlQQEhGglATg_KH8nqSw-";

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("__SUPABASE_") &&
  SUPABASE_ANON_KEY.length > 40 &&
  !SUPABASE_ANON_KEY.includes("__SUPABASE_");
