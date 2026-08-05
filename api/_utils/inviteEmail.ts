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

/** One activation email. `link` is the generateLink action link. */
export function buildInviteEmail(link: string): { subject: string; html: string; text: string } {
  const subject = "Your ClassLab teacher account is ready";
  // Table-based inline-styled HTML: the only markup that renders
  // consistently across Gmail/Outlook/school webmail. Copy is short and
  // action-first; the raw URL fallback is for clients that strip buttons.
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f6f5fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5fa;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
        <tr><td style="font-size:22px;font-weight:800;color:#1e1e2e;padding-bottom:8px;">Welcome to ClassLab</td></tr>
        <tr><td style="font-size:14px;line-height:1.6;color:#4c4f69;padding-bottom:20px;">
          Your teacher account is ready. ClassLab is where your students build and code
          real projects in class, and you run the room. Click below to set your password
          and step inside.
        </td></tr>
        <tr><td style="padding-bottom:20px;">
          <a href="${link}"
             style="display:inline-block;background:#8839ef;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 28px;border-radius:999px;">
            Activate my account
          </a>
        </td></tr>
        <tr><td style="font-size:12px;line-height:1.6;color:#8c8fa1;border-top:1px solid #ece9f4;padding-top:16px;">
          Button not working? Paste this link into your browser:<br>
          <span style="word-break:break-all;color:#7287fd;">${link}</span><br><br>
          This link is personal to you and expires, so use it soon. If you weren't
          expecting this email you can safely ignore it.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  const text = [
    "Welcome to ClassLab",
    "",
    "Your teacher account is ready. Open the link below to set your password and sign in:",
    link,
    "",
    "This link is personal to you and expires, so use it soon.",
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
  items: { email: string; link: string }[],
): Promise<{ ok: boolean; error?: string }> {
  if (!inviteEmailConfigured()) return { ok: false, error: "email not configured" };
  if (items.length === 0) return { ok: true };
  const from = process.env.INVITE_EMAIL_FROM!;
  const payload = items.map(({ email, link }) => {
    const { subject, html, text } = buildInviteEmail(link);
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
