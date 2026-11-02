// Salvaged from /Users/paul/Documents/new_ad_analyzer/server/src/utils/supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("⚠️  Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — server will start but DB calls will fail");
}

// The exact base URL the service-role client is built with. Exported so
// /api/health can report which project the server writes to (the project
// URL is public; it is in the client bundle). Never export the key.
export const supabaseAdminUrl = supabaseUrl ?? "http://localhost:54321";

// Service-role client — bypasses RLS. Use for trusted server-side writes.
export const supabaseAdmin = createClient(
  supabaseAdminUrl,
  supabaseServiceKey ?? "missing"
);

// Anon client (for verifying user JWTs)
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
export const supabaseAuth = supabaseAnonKey && supabaseUrl
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export default supabaseAdmin;
