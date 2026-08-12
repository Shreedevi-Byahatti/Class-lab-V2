/**
 * Standalone LOCAL preview for the Invites page. Renders the REAL
 * <InvitesPage> component (the same one the /settings/invites route uses)
 * with an injected in-memory mock adapter — no auth, no Supabase, no
 * network. Safe to run against the prod-pointing dev server because the
 * mock never calls the real API. Open /preview-invites.html.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { TopNav } from "@/components/TopNav";
import { InvitesPage, type InvitesApi } from "@/pages/InvitesPage";
import type { InviteRow, InviteManager } from "@/lib/api";

// ?theme=dark|light overrides the html data-theme (App normally sets this).
const themeParam = new URLSearchParams(location.search).get("theme");
if (themeParam) document.documentElement.setAttribute("data-theme", themeParam);

const SCHOOLS = ["greenwood", "sunrise", "oakridge", "maple", "riverside", "hillside"];
function iso(daysAgo: number): string {
  return new Date(2026, 6, 10 - daysAgo, 9, 0, 0).toISOString();
}

// Showcase rows: one of each visible status, then a realistic long tail so
// the filters + pagination have something real to act on.
let INVITES: InviteRow[] = [
  { email: "asha.rao@greenwood.edu", invitedAt: iso(6), activated: true, sentAt: iso(6), sendError: null },
  { email: "rahul.mehta@sunrise.edu", invitedAt: iso(3), activated: false, sentAt: iso(3), sendError: null },
  { email: "priya.nair@oakridge.edu", invitedAt: iso(2), activated: false, sentAt: iso(2), sendError: "550 mailbox full" },
  { email: "vikram.singh@maple.edu", invitedAt: iso(1), activated: false, sentAt: null, sendError: null },
];
for (let i = 0; i < 118; i++) {
  const s = SCHOOLS[i % SCHOOLS.length];
  const activated = i % 3 === 0;
  const emailed = i % 2 === 0;
  INVITES.push({
    email: `teacher${i + 5}@${s}.edu`,
    invitedAt: iso((i % 20) + 1),
    activated,
    sentAt: emailed ? iso((i % 20) + 1) : null,
    sendError: !activated && i % 9 === 0 ? "421 greylisted, retry later" : null,
  });
}

// ?rows=N caps the fixture so the whole page (roster + pagination +
// admin panel) fits one screenshot; default = all 122.
const rowCap = Number(new URLSearchParams(location.search).get("rows") ?? "0");
if (rowCap > 0) INVITES = INVITES.slice(0, rowCap);

let MANAGERS: InviteManager[] = [
  { email: "coordinator@greenwood.edu", grantedAt: iso(5) },
  { email: "office@sunrise.edu", grantedAt: iso(1) },
];

const mockApi: InvitesApi = {
  whoami: async () => ({
    allowed: true,
    me: {
      userId: "u1",
      email: "admin@classlab.dev",
      role: "teacher",
      displayName: "Admin",
      isAdmin: true,
      canManageInvites: true,
    },
  }),
  listInvites: async (opts = {}) => {
    let rows = INVITES.slice();
    const q = (opts.q ?? "").toLowerCase();
    if (q) rows = rows.filter((r) => r.email.includes(q));
    if (opts.status === "pending") rows = rows.filter((r) => !r.activated);
    else if (opts.status === "activated") rows = rows.filter((r) => r.activated);
    else if (opts.status === "emailed") rows = rows.filter((r) => r.sentAt);
    else if (opts.status === "needs_resend") rows = rows.filter((r) => r.sendError);
    rows.sort((a, b) =>
      opts.dir === "asc" ? a.invitedAt.localeCompare(b.invitedAt) : b.invitedAt.localeCompare(a.invitedAt),
    );
    const total = rows.length;
    const limit = opts.limit ?? 100;
    const offset = opts.offset ?? 0;
    return { invites: rows.slice(offset, offset + limit), totalCount: total, limit, offset, emailConfigured: true };
  },
  invite: async (email: string, _confirmReissue?: boolean, sendEmail?: boolean) => ({
    ok: true,
    email,
    inviteLink: `https://classlab.app/auth/welcome#mock-${email}`,
    emailed: !!sendEmail,
    emailConfigured: true,
  }),
  inviteBatch: async (emails: string[], sendEmail: boolean) => ({
    results: emails.map((e) => ({ email: e, status: "invited" as const, link: `https://classlab.app/auth/welcome#mock-${e}` })),
    emailed: !!sendEmail,
    emailConfigured: true,
  }),
  revoke: async (email: string) => {
    INVITES = INVITES.filter((r) => r.email !== email);
    return { ok: true, email };
  },
  listManagers: async () => ({ managers: MANAGERS.slice() }),
  addManager: async (email: string) => {
    if (!MANAGERS.find((m) => m.email === email)) MANAGERS = [{ email, grantedAt: iso(0) }, ...MANAGERS];
    return { ok: true, email };
  },
  removeManager: async (email: string) => {
    MANAGERS = MANAGERS.filter((m) => m.email !== email);
    return { ok: true, email };
  },
};

// Mirror the real app shell (App.tsx:106-108) so the page is judged in
// context: fixed TopNav + a non-scrolling <main> the page scrolls inside.
// On /settings/invites TopNav makes no network/DB call, so this stays
// prod-safe.
createRoot(document.getElementById("root")!).render(
  <MemoryRouter initialEntries={["/settings/invites"]}>
    <div className="h-full flex flex-col">
      <TopNav />
      <main className="flex-1 min-h-0 overflow-hidden">
        <InvitesPage api={mockApi} />
      </main>
    </div>
  </MemoryRouter>,
);
