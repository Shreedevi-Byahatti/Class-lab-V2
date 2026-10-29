// Invite-email delivery via Resend's HTTP API (plain fetch, no SDK).
//
// Deliberately OPTIONAL: when RESEND_API_KEY is absent every helper
// reports "not configured" and the invite flow falls back to mint-only
// (links surfaced to the admin for manual delivery / CSV export). This
// keeps the bulk tool useful before DNS + provider setup is done, and
// means a provider outage degrades to the old manual flow, never a 500.
//
// Env:
//   RESEND_API_KEY     rs_... (server-side only, never sent to client)
//   INVITE_EMAIL_FROM  display sender, e.g.  ClassLab <invites@mail.example.com>
//                      The domain MUST be verified in Resend (SPF+DKIM)
//                      or every send is rejected.
//
// Why our own sender instead of Supabase inviteUserByEmail:
//   the app's invite artifact is a generateLink action link minted by
//   auth.routes.ts (email-free by design, admin stays in control). Own
//   delivery keeps that architecture, gives us the funnel (sent_at /
//   send_error per invite), our own template, and pacing that is not
//   coupled to the Supabase project's email rate settings. Supabase
//   custom SMTP is still required separately for the self-serve
//   password-reset path (AuthGate resetPasswordForEmail).

const RESEND_ENDPOINT = "https://api.resend.com/emails/batch";

export function inviteEmailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY && !!process.env.INVITE_EMAIL_FROM;
}

/** Email kinds: a first activation, or a fresh link for someone who already
 *  has an account (forgot password / expired link). */
export type LinkEmailKind = "invite" | "reset";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One activation / reset email. `link` is our /auth/welcome link (authLinks.ts). */
export function buildInviteEmail(link: string, kind: LinkEmailKind = "invite"): { subject: string; html: string; text: string } {
  const reset = kind === "reset";
  const subject = reset ? "Your ClassLab sign-in link" : "Your ClassLab teacher account is ready";
  const heading = reset ? "Set a new password" : "Welcome to ClassLab";
  const intro = reset
    ? "Someone (hopefully you) asked for a new ClassLab password link. Click below to set a new password and sign in."
    : "Your teacher account is ready. ClassLab is where your students build and code real projects in class, and you run the room. Click below to set your password and step inside.";
  const button = reset ? "Set my password" : "Activate my account";
  // Every new link cancels the older ones, so the newest email is the only
  // one that works; an expired link offers "Email me a new link" itself.
  const small =
    "This link works once, and only the newest ClassLab email works. If it has expired, open ClassLab and tap \u201cEmail me a new link\u201d.";
  const href = escapeHtml(link);
  // Table-based inline-styled HTML: the only markup that renders
  // consistently across Gmail/Outlook/school webmail. Copy is short and
  // action-first; the raw URL fallback is for clients that strip buttons.
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f6f5fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5fa;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
        <tr><td style="font-size:22px;font-weight:800;color:#1e1e2e;padding-bottom:8px;">${heading}</td></tr>
        <tr><td style="font-size:14px;line-height:1.6;color:#4c4f69;padding-bottom:20px;">${intro}</td></tr>
        <tr><td style="padding-bottom:20px;">
          <a href="${href}"
             style="display:inline-block;background:#8839ef;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 28px;border-radius:999px;">
            ${button}
          </a>
        </td></tr>
        <tr><td style="font-size:12px;line-height:1.6;color:#8c8fa1;border-top:1px solid #ece9f4;padding-top:16px;">
          Button not working? Paste this link into your browser:<br>
          <span style="word-break:break-all;color:#7287fd;">${href}</span><br><br>
          ${small}
          If you weren't expecting this email you can safely ignore it.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  const text = [
    heading,
    "",
    reset ? "Open the link below to set a new password and sign in:" : "Your teacher account is ready. Open the link below to set your password and sign in:",
    link,
    "",
    small.replace("\u201c", '"').replace("\u201d", '"'),
    "If you weren't expecting this email you can safely ignore it.",
  ].join("\n");
  return { subject, html, text };
}

/**
 * Send activation emails for a minted batch in ONE Resend batch call
 * (max 100 per call; our route caps batches at 50 so this always fits).
 *
 * All-or-nothing per call by provider design: on failure the caller
 * records send_error for the whole chunk and the admin still has every
 * link for manual delivery. Returns { ok } or { ok:false, error }.
 */
export async function sendInviteEmails(
  items: { email: string; link: string; kind?: LinkEmailKind }[],
): Promise<{ ok: boolean; error?: string }> {
  if (!inviteEmailConfigured()) return { ok: false, error: "email not configured" };
  if (items.length === 0) return { ok: true };
  const from = process.env.INVITE_EMAIL_FROM!;
  const payload = items.map(({ email, link, kind }) => {
    const { subject, html, text } = buildInviteEmail(link, kind);
    return { from, to: [email], subject, html, text };
  });
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, error: `resend ${res.status}: ${body.slice(0, 300)}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: `resend fetch failed: ${e instanceof Error ? e.message : String(e)}` };
  }
}
