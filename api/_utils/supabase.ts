// Salvaged from /Users/paul/Documents/new_ad_analyzer/server/src/utils/supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("⚠️  Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — server will start but DB calls will fail");
}

// Service-role client — bypasses RLS. Use for trusted server-side writes.
export const supabaseAdmin = createClient(
  supabaseUrl ?? "http://localhost:54321",
  supabaseServiceKey ?? "missing"
);

// Anon client (for verifying user JWTs)
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
export const supabaseAuth = supabaseAnonKey && supabaseUrl
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export default supabaseAdmin;
