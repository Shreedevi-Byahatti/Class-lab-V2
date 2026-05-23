// Salvaged from /Users/paul/Documents/new_ad_analyzer/client/src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL || "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

if (!url || !anonKey) {
  console.warn("[supabase] missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — auth/storage will fail");
}

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
