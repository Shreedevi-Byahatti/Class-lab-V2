// "Email me a new link": shared by the sign-in screen's Forgot password and the
// expired-link page. Our API sends a scanner-proof link through ClassLab's own
// mail (api/_routes/auth.routes.ts, /send-link). Only when the server can't
// send mail, or can't be reached, do we fall back to Supabase's own reset email.
import { supabase } from "@/lib/supabase";
import { apiSendLink } from "@/lib/api";

export async function requestNewLink(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  try {
    const r = await apiSendLink(clean);
    if (r.emailConfigured) return;
  } catch (e) {
    // A 400 is a bad address: say so rather than trying another sender.
    if ((e as { status?: number }).status === 400) throw new Error("That doesn't look like an email address.");
  }
  const { error } = await supabase.auth.resetPasswordForEmail(clean, {
    redirectTo: `${window.location.origin}/auth/welcome`,
  });
  if (error) throw error;
}
