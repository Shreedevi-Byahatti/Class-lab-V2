// The portfolio API as production wires it: Supabase storage, the real student
// and teacher auth. Mounted by api/index.ts only when PORTFOLIO_API=1.
import { portfolioRouter } from "./routes.js";
import { supabaseDb } from "./supabaseDb.js";
import { requireStudent } from "../_utils/playAuth.js";
import { requireAuth } from "../_utils/auth.js";

export default portfolioRouter(supabaseDb, { student: requireStudent, teacher: requireAuth });
