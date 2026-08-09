// Salvaged from /Users/paul/Documents/new_ad_analyzer/client/src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL || "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

if (!url || !anonKey) {
  console.warn("[supabase] missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — auth/storage will fail");
}

// Fall back to a valid-looking placeholder so `createClient` doesn't throw at
// module init when env is missing (which would blank-screen the entire app).
// Calls will still fail at request time — that's the correct signal for the
// features that actually need Supabase, without killing pages that don't.
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  anonKey || "placeholder-anon-key",
  { auth: { persistSession: true, autoRefreshToken: true } },
);
