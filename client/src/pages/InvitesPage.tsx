// Invites console — a full page (reached from Settings) for sending and
// managing teacher invites. Search, status filters, a sortable aligned table,
// per-row resend / revoke, bulk invite, export-all, and (for admins) a
// panel to grant specific people access without making them admins.
//
// ACCESS: the route bounces students; this page further gates on
// canManageInvites (admin OR granted via invite_managers). Every invite
// route enforces the same server-side — the client gate is just UX.
//
// LAYOUT follows the house content-page shell (App.tsx:106-108 mounts
// pages in a non-scrolling <main>, so the page owns its own scroll):
// `h-full overflow-y-auto` root on --ctp-base, centered `max-w-6xl` column,
// header (text-2xl), stat row, section cards on --ctp-mantle.
//
// PREVIEWABLE: all network flows through the injected `api` adapter
// (defaults to the real client). A harness renders <InvitesPage
// api={mockApi} /> with fixtures to see the page with no auth / no DB.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import {
  apiWhoami,
  apiListInvites,
  apiInviteTeacher,
  apiInviteBatch,
  apiRevokeInvite,
  apiListInviteManagers,
  apiAddInviteManager,
  apiRemoveInviteManager,
  type InviteRow,
  type InviteStatus,
  type InviteBatchResult,
  type InviteManager,
} from "@/lib/api";

// ── Injectable adapter (the only network surface the page touches) ───
export type InvitesApi = {
  whoami: typeof apiWhoami;
  listInvites: typeof apiListInvites;
  invite: typeof apiInviteTeacher;
  inviteBatch: typeof apiInviteBatch;
  revoke: typeof apiRevokeInvite;
  listManagers: typeof apiListInviteManagers;
  addManager: typeof apiAddInviteManager;
  removeManager: typeof apiRemoveInviteManager;
};

const realApi: InvitesApi = {
  whoami: apiWhoami,
  listInvites: apiListInvites,
  invite: apiInviteTeacher,
  inviteBatch: apiInviteBatch,
  revoke: apiRevokeInvite,
  listManagers: apiListInviteManagers,
  addManager: apiAddInviteManager,
  removeManager: apiRemoveInviteManager,
};

const LIMIT = 50;

const STATUS_CHIPS: { key: InviteStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "activated", label: "Activated" },
  { key: "emailed", label: "Emailed" },
  { key: "needs_resend", label: "Needs resend" },
];

/** Derive the display status of a single invite row. */
function rowStatus(r: InviteRow): { label: string; color: string; bg: string } {
  if (r.activated) return { label: "Activated", color: "var(--ctp-green)", bg: "rgba(166,227,161,0.15)" };
  if (r.sendError) return { label: "Needs resend", color: "var(--ctp-red)", bg: "rgba(243,139,168,0.15)" };
  if (r.sentAt) return { label: "Emailed", color: "var(--ctp-blue)", bg: "rgba(137,180,250,0.15)" };
  return { label: "Waiting", color: "var(--ctp-yellow)", bg: "rgba(249,226,175,0.15)" };
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  // toLocaleDateString on an Invalid Date returns the string "Invalid Date"
  // instead of throwing, so guard explicitly.
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** CSV cell: neutralize spreadsheet formula injection (leading = + - @) then
 *  RFC-4180 quote. */
function csvCell(c: string): string {
  return `"${(/^[=+\-@\t\r]/.test(c) ? `'${c}` : c).replace(/"/g, '""')}"`;
}
function downloadCsvFile(name: string, rows: string[][]): void {
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

type Counts = { total: number; pending: number; activated: number; needsResend: number };

export function InvitesPage({ api = realApi }: { api?: InvitesApi } = {}) {
  const navigate = useNavigate();
  const location = useLocation();

  // "Back" returns to wherever Settings was opened from (history back). If
  // the page was loaded directly (no in-app history — a fresh tab / bookmark
  // / shared link), fall back to the app home instead of leaving the app.
  const goBack = () => (location.key !== "default" ? navigate(-1) : navigate("/"));

  // Access gate.
  const [gate, setGate] = useState<"loading" | "ok" | "denied">("loading");
  const [isAdmin, setIsAdmin] = useState(false);

  // Roster + filters.
  const [rows, setRows] = useState<InviteRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<InviteStatus>("all");
  const [offset, setOffset] = useState(0);
  const [invitedDir, setInvitedDir] = useState<"asc" | "desc">("desc"); // sort by invite date

  // Single mint + shared feedback.
  const [email, setEmail] = useState("");
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [lastLink, setLastLink] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [singleSend, setSingleSend] = useState(true); // email the link on single invite (when configured)
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // Bulk.
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkSend, setBulkSend] = useState(false);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const [bulkResults, setBulkResults] = useState<InviteBatchResult[]>([]);
  const [exporting, setExporting] = useState(false);

  // Access managers (admin-only panel).
  const [managers, setManagers] = useState<InviteManager[] | null>(null);
  const [managerEmail, setManagerEmail] = useState("");
  const [managerBusy, setManagerBusy] = useState(false);

  // ── Gate check on mount ────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    api
      .whoami()
      .then((w) => {
        if (!alive) return;
        if (w.allowed && w.me.canManageInvites) {
          setIsAdmin(w.me.isAdmin);
          setGate("ok");
        } else {
          setGate("denied");
        }
      })
      .catch(() => alive && setGate("denied"));
    return () => {
      alive = false;
    };
  }, [api]);

  // Debounce search → reset to first page, but ONLY when the normalized query
  // actually changes (so a trailing space / case-only edit doesn't yank a
  // paginated user back to page 1).
  const lastAppliedQ = useRef("");
  useEffect(() => {
    const t = setTimeout(() => {
      const next = qInput.trim().toLowerCase();
      if (next !== lastAppliedQ.current) {
        lastAppliedQ.current = next;
        setQ(next);
        setOffset(0);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  // ── Loaders ────────────────────────────────────────────────────────
  const loadRoster = useCallback(async () => {
    setRosterLoading(true);
    try {
      const r = await api.listInvites({ q, status, limit: LIMIT, offset, dir: invitedDir });
      // If a mutation/filter shrank the roster so this offset is now past the
      // end, snap back to the last valid page (the offset change re-fetches)
      // so the user is never stranded on an empty page. No totalCount>0 guard:
      // paging past the end returns a 416 whose count is null → totalCount 0,
      // and the math below snaps that to offset 0 (which re-fetches real data).
      if (r.invites.length === 0 && offset > 0) {
        setOffset(Math.max(0, Math.floor((r.totalCount - 1) / LIMIT) * LIMIT));
        return;
      }
      setRows(r.invites);
      setTotalCount(r.totalCount);
      setEmailConfigured(r.emailConfigured);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load invites");
    } finally {
      setRosterLoading(false);
    }
  }, [api, q, status, offset, invitedDir]);

  const loadCounts = useCallback(async () => {
    try {
      const [all, pending, activated, needs] = await Promise.all([
        api.listInvites({ status: "all", limit: 1, offset: 0 }),
        api.listInvites({ status: "pending", limit: 1, offset: 0 }),
        api.listInvites({ status: "activated", limit: 1, offset: 0 }),
        api.listInvites({ status: "needs_resend", limit: 1, offset: 0 }),
      ]);
      setCounts({
        total: all.totalCount,
        pending: pending.totalCount,
        activated: activated.totalCount,
        needsResend: needs.totalCount,
      });
    } catch {
      /* stat row is optional */
    }
  }, [api]);

  const loadManagers = useCallback(async () => {
    try {
      const r = await api.listManagers();
      setManagers(r.managers);
    } catch {
      setManagers([]);
    }
  }, [api]);

  /** Re-pull roster + counts after any mutation. */
  const refresh = useCallback(() => {
    void loadRoster();
    void loadCounts();
  }, [loadRoster, loadCounts]);

  useEffect(() => {
    if (gate === "ok") void loadRoster();
  }, [gate, loadRoster]);
  useEffect(() => {
    if (gate === "ok") void loadCounts();
  }, [gate, loadCounts]);
  useEffect(() => {
    if (gate === "ok" && isAdmin) void loadManagers();
  }, [gate, isAdmin, loadManagers]);

  // ── Actions ────────────────────────────────────────────────────────
  const parseBulkEmails = useCallback(
    () =>
      [
        ...new Set(
          bulkText
            .split(/[\s,;]+/)
            .map((e) => e.trim().toLowerCase())
            .filter((e) => e.includes("@") && e.includes(".")),
        ),
      ],
    [bulkText],
  );

  async function mintLink(target: string, opts: { confirmReissue?: boolean; sendEmail?: boolean } = {}) {
    setBusyEmail(target);
    setError(null);
    setNote(null);
    setCopied(false);
    try {
      const r = await api.invite(target, opts.confirmReissue, opts.sendEmail);
      setLastLink({ email: r.email, link: r.inviteLink });
      setEmail("");
      if (opts.sendEmail) {
        setNote(
          r.emailed
            ? `Invite emailed to ${target} (the link is also shown below).`
            : `Link created for ${target}${r.emailError ? ` — but the email failed: ${r.emailError}` : " — email was not sent"}. Share the link below.`,
        );
      }
      refresh();
    } catch (err) {
      const e = err as { status?: number; body?: { needsConfirm?: boolean }; message?: string };
      const needsConfirm =
        e?.status === 409 || e?.body?.needsConfirm || String(e?.message ?? "").includes("already_activated");
      if (needsConfirm) {
        const ok = window.confirm(
          `${target} is already signed up. Re-issuing this link sends them through set-password again — anyone with the link could take over the account.\n\nMint a new link anyway?`,
        );
        if (ok) {
          // Keep the busy lock held across the retry: awaiting here (instead of
          // clearing busyEmail and returning the promise) means the outer
          // finally only clears busyEmail after the re-mint fully settles, so
          // the form can't be double-submitted mid-reissue.
          await mintLink(target, { confirmReissue: true, sendEmail: opts.sendEmail });
          return;
        }
        setError("Cancelled — no new link minted.");
      } else {
        setError(e?.message ?? "Failed to create invite link");
      }
    } finally {
      setBusyEmail(null);
    }
  }

  /** Resend a pending invite: email it when delivery is configured,
   *  otherwise mint a fresh link and copy it to the clipboard. */
  async function resend(target: string) {
    if (busyEmail !== null) return; // single-flight across all row actions
    setBusyEmail(target);
    setError(null);
    setNote(null);
    try {
      if (emailConfigured) {
        const r = await api.inviteBatch([target], true);
        const skipped = r.results.some((x) => x.status === "already_activated");
        const adminOnly = r.results.some((x) => x.status === "exists_admin_only");
        setNote(
          adminOnly
            ? `${target} already has an account — only an admin can re-issue its link.`
            : skipped
              ? `${target} is already active — nothing to resend.`
              : r.emailed
                ? `Reminder emailed to ${target}.`
                : `Re-minted a link for ${target}${r.emailError ? ` (email failed: ${r.emailError})` : ""}.`,
        );
      } else {
        const r = await api.invite(target, false);
        await navigator.clipboard.writeText(r.inviteLink).catch(() => {});
        setLastLink({ email: r.email, link: r.inviteLink });
        setNote(`New link for ${target} minted and copied to your clipboard.`);
      }
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resend failed");
    } finally {
      setBusyEmail(null);
    }
  }

  async function revoke(target: string) {
    if (busyEmail !== null) return; // single-flight across all row actions
    if (!window.confirm(`Revoke the pending invite for ${target}? Their activation link will stop working.`)) return;
    setBusyEmail(target);
    setError(null);
    setNote(null);
    try {
      await api.revoke(target);
      setNote(`Revoked the invite for ${target}.`);
      refresh();
    } catch (e) {
      const err = e as { status?: number; message?: string };
      setError(
        err?.status === 409
          ? `${target} has already activated their account, so the invite can't be revoked here.`
          : (err?.message ?? "Revoke failed"),
      );
    } finally {
      setBusyEmail(null);
    }
  }

  async function runBulk() {
    const emails = parseBulkEmails();
    if (emails.length === 0 || bulkRunning) return;
    setBulkRunning(true);
    setBulkResults([]);
    setError(null);
    setNote(null);
    const CHUNK = 50;
    const all: InviteBatchResult[] = [];
    let sendFailure: string | null = null;
    try {
      for (let i = 0; i < emails.length; i += CHUNK) {
        setBulkProgress({ done: i, total: emails.length });
        const chunk = emails.slice(i, i + CHUNK);
        const r = await api.inviteBatch(chunk, bulkSend && emailConfigured);
        all.push(...r.results);
        if (bulkSend && emailConfigured && !r.emailed && r.emailError) sendFailure = r.emailError;
        setBulkResults([...all]);
      }
      setBulkProgress({ done: emails.length, total: emails.length });
      const minted = all.filter((r) => r.link).length;
      const skipped = all.filter((r) => r.status === "already_activated").length;
      const adminOnly = all.filter((r) => r.status === "exists_admin_only").length;
      const failed = all.filter((r) => r.status === "error").length;
      setNote(
        sendFailure
          ? `Minted ${minted} links but email delivery failed (${sendFailure}). Use the CSV to deliver them manually.`
          : `Done: ${minted} link${minted === 1 ? "" : "s"} minted${bulkSend && emailConfigured ? " and emailed" : ""}` +
            (skipped ? `, ${skipped} already active` : "") +
            (adminOnly ? `, ${adminOnly} admin-only (skipped)` : "") +
            (failed ? `, ${failed} failed` : "") +
            ".",
      );
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk invite failed");
    } finally {
      setBulkRunning(false);
    }
  }

  /** Remind every still-pending teacher (up to 500). */
  /** Export the ENTIRE roster (all pages, unfiltered) to a CSV. */
  async function exportAllCsv() {
    if (exporting) return;
    setExporting(true);
    setError(null);
    setNote(null);
    try {
      const PAGE = 500; // server caps limit at 500 → page through
      const all: InviteRow[] = [];
      let off = 0;
      for (let guard = 0; guard < 1000; guard++) {
        const r = await api.listInvites({ limit: PAGE, offset: off });
        all.push(...r.invites);
        if (r.invites.length === 0 || all.length >= r.totalCount) break;
        off += PAGE;
      }
      downloadCsvFile(`classlab-invites-all-${new Date().toISOString().slice(0, 10)}.csv`, [
        ["email", "status", "invited_at", "sent_at", "send_error"],
        ...all.map((r) => [r.email, rowStatus(r).label, r.invitedAt ?? "", r.sentAt ?? "", r.sendError ?? ""]),
      ]);
      setNote(`Exported ${all.length} invite${all.length === 1 ? "" : "s"} to CSV.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  function downloadCsv() {
    downloadCsvFile(`classlab-invites-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["email", "status", "link"],
      ...bulkResults.map((r) => [r.email, r.status, r.link ?? ""]),
    ]);
  }

  async function copyLast() {
    if (!lastLink) return;
    try {
      await navigator.clipboard.writeText(lastLink.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked; the field is selectable */
    }
  }

  async function addManager(e: FormEvent) {
    e.preventDefault();
    const target = managerEmail.trim().toLowerCase();
    if (!target.includes("@") || managerBusy) return;
    setManagerBusy(true);
    setError(null);
    try {
      await api.addManager(target);
      setManagerEmail("");
      setNote(`${target} can now manage invites.`);
      void loadManagers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not grant access");
    } finally {
      setManagerBusy(false);
    }
  }

  async function removeManager(target: string) {
    if (!window.confirm(`Remove ${target}'s access to the Invites page?`)) return;
    setManagerBusy(true);
    setError(null);
    try {
      await api.removeManager(target);
      setNote(`Removed ${target}'s access.`);
      void loadManagers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove access");
    } finally {
      setManagerBusy(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────
  if (gate === "denied") return <Navigate to="/" replace />;
  if (gate === "loading") {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-current border-t-transparent animate-spin opacity-40" aria-label="Loading" />
      </div>
    );
  }

  const bulkCount = parseBulkEmails().length;
  const pageStart = totalCount === 0 ? 0 : offset + 1;
  const pageEnd = offset + rows.length;

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-6 md:px-10 py-8">
        {/* Header */}
        <div className="mb-6">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1 text-[12px] font-semibold mb-3 transition-colors"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ctp-text)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--ctp-subtext0)")}
          >
            ← Back
          </button>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              Invites
            </h1>
            <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              Send teachers their activation links, track who has joined, and resend when they need a nudge.
            </p>
          </div>
        </div>

        {(error || note) && (
          <div
            className="rounded-lg px-3 py-2 text-[13px] font-medium mb-5"
            style={
              error
                ? { background: "rgba(243,139,168,0.12)", color: "var(--ctp-red)", border: "1px solid rgba(243,139,168,0.3)" }
                : { background: "rgba(166,227,161,0.12)", color: "var(--ctp-green)", border: "1px solid rgba(166,227,161,0.3)" }
            }
          >
            {error ?? note}
          </div>
        )}

        {/* Stat row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <Stat label="Total" value={counts?.total} color="var(--ctp-mauve)" />
          <Stat label="Pending" value={counts?.pending} color="var(--ctp-yellow)" />
          <Stat label="Activated" value={counts?.activated} color="var(--ctp-green)" />
          <Stat label="Needs resend" value={counts?.needsResend} color="var(--ctp-red)" />
        </div>

        {/* ── Send an invite ─────────────────────────────────────────── */}
        <section
          className="rounded-xl p-5 space-y-4 mb-6"
          style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
        >
          <h2 className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>
            Send an invite
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) void mintLink(email.trim().toLowerCase(), { sendEmail: singleSend && emailConfigured });
            }}
            className="flex gap-2"
          >
            <input
              type="email"
              required
              placeholder="teacher@school.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input flex-1 min-w-0"
              disabled={busyEmail !== null}
            />
            <button type="submit" className="btn-primary shrink-0" disabled={busyEmail !== null || !email.trim()}>
              {busyEmail !== null ? "Creating…" : singleSend && emailConfigured ? "Send invite" : "Generate invite"}
            </button>
          </form>

          {emailConfigured ? (
            <label className="flex items-center gap-1.5 text-[12px] font-medium -mt-1" style={{ color: "var(--ctp-text)" }}>
              <input
                type="checkbox"
                checked={singleSend}
                onChange={(e) => setSingleSend(e.target.checked)}
                disabled={busyEmail !== null}
              />
              Email the activation link to the teacher
            </label>
          ) : (
            <div
              className="text-[12px] -mt-1"
              style={{ color: "var(--ctp-overlay1)" }}
              title="Set RESEND_API_KEY and INVITE_EMAIL_FROM on the server to enable email"
            >
              Email delivery is off — a link is created for you to share manually.
            </div>
          )}

          {lastLink && (
            <div
              className="rounded-lg px-3 py-2.5"
              style={{ background: "rgba(166,227,161,0.10)", border: "1px solid rgba(166,227,161,0.3)" }}
            >
              <div className="text-[11px] font-bold mb-1.5" style={{ color: "var(--ctp-green)" }}>
                ✓ Activation link for {lastLink.email} — you can also copy it to share directly:
              </div>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={lastLink.link}
                  onFocus={(e) => e.currentTarget.select()}
                  className="input flex-1 min-w-0 text-[11px] font-mono"
                />
                <button type="button" className="btn-primary shrink-0" onClick={copyLast}>
                  {copied ? "Copied ✓" : "Copy"}
                </button>
              </div>
            </div>
          )}

          {/* Bulk (collapsible) */}
          <div className="rounded-lg" style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}>
            <button
              type="button"
              onClick={() => setBulkOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 text-[12px] font-bold uppercase tracking-wider"
              style={{ color: "var(--ctp-subtext0)" }}
            >
              <span>Bulk invite</span>
              <span>{bulkOpen ? "−" : "+"}</span>
            </button>
            {bulkOpen && (
              <div className="px-3 pb-3 space-y-2.5">
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"Paste emails, one per line (commas and spaces work too)\nasha@school.com\nrahul@school.com"}
                  rows={4}
                  className="input w-full text-[12px] font-mono resize-y"
                  disabled={bulkRunning}
                />
                <div className="flex items-center gap-3 flex-wrap">
                  <label
                    className="flex items-center gap-1.5 text-[12px] font-medium"
                    style={{ color: emailConfigured ? "var(--ctp-text)" : "var(--ctp-overlay1)" }}
                    title={emailConfigured ? "Sends each teacher their activation link" : "Set RESEND_API_KEY and INVITE_EMAIL_FROM on the server to enable"}
                  >
                    <input
                      type="checkbox"
                      checked={bulkSend && emailConfigured}
                      onChange={(e) => setBulkSend(e.target.checked)}
                      disabled={!emailConfigured || bulkRunning}
                    />
                    Email each teacher their link
                  </label>
                  {!emailConfigured && (
                    <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
                      (email off — links minted for manual delivery)
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn-primary shrink-0 ml-auto"
                    disabled={bulkRunning || bulkCount === 0}
                    onClick={() => void runBulk()}
                  >
                    {bulkRunning && bulkProgress
                      ? `Inviting ${bulkProgress.done} of ${bulkProgress.total}…`
                      : `Invite ${bulkCount || ""} teacher${bulkCount === 1 ? "" : "s"}`}
                  </button>
                </div>

                {bulkResults.length > 0 && (
                  <>
                    <div className="space-y-1 max-h-[200px] overflow-y-auto">
                      {bulkResults.map((r) => (
                        <div
                          key={r.email}
                          className="flex items-center gap-2 text-[11px] px-2 py-1 rounded"
                          style={{ background: "var(--ctp-mantle)" }}
                        >
                          <span className="flex-1 min-w-0 truncate font-semibold" style={{ color: "var(--ctp-text)" }}>
                            {r.email}
                          </span>
                          <span
                            className="font-bold shrink-0"
                            style={{
                              color:
                                r.status === "invited"
                                  ? "var(--ctp-green)"
                                  : r.status === "reinvited"
                                    ? "var(--ctp-yellow)"
                                    : r.status === "already_activated" || r.status === "exists_admin_only"
                                      ? "var(--ctp-overlay1)"
                                      : "var(--ctp-red)",
                            }}
                            title={r.error}
                          >
                            {r.status === "invited"
                              ? "✓ invited"
                              : r.status === "reinvited"
                                ? "↻ new link"
                                : r.status === "already_activated"
                                  ? "already active"
                                  : r.status === "exists_admin_only"
                                    ? "admin only — skipped"
                                    : "failed"}
                          </span>
                          {r.link && (
                            <button
                              type="button"
                              className="font-bold shrink-0"
                              style={{ color: "var(--ctp-mauve)" }}
                              onClick={() => void navigator.clipboard.writeText(r.link!).catch(() => {})}
                            >
                              Copy link
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button type="button" className="text-[12px] font-bold" style={{ color: "var(--ctp-blue)" }} onClick={downloadCsv}>
                      ⬇ Download results CSV
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ── Roster ─────────────────────────────────────────────────── */}
        <section
          className="rounded-xl p-5 mb-6"
          style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
        >
          <div className="flex items-center gap-3 flex-wrap mb-4">
            <h2 className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>
              Invited teachers
            </h2>
            <button
              type="button"
              className="btn-secondary text-[12px] ml-auto"
              disabled={exporting}
              onClick={() => void exportAllCsv()}
              title="Download the whole roster (all pages) as a CSV"
            >
              {exporting ? "Exporting…" : "⬇ Export all"}
            </button>
          </div>

          {/* Toolbar: search + filter chips */}
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <input
              type="search"
              placeholder="Search email…"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              className="input text-[13px] flex-1 min-w-[180px] max-w-[320px]"
            />
            <div className="flex items-center gap-1.5 p-1 rounded-lg flex-wrap" style={{ background: "var(--ctp-base)" }}>
              {STATUS_CHIPS.map((c) => {
                const active = status === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => {
                      setStatus(c.key);
                      setOffset(0);
                    }}
                    className="text-[12px] font-semibold px-2.5 py-1 rounded-md transition-colors"
                    style={
                      active
                        ? { background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }
                        : { background: "transparent", color: "var(--ctp-subtext0)" }
                    }
                    onMouseEnter={(e) => {
                      if (!active) e.currentTarget.style.color = "var(--ctp-text)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active) e.currentTarget.style.color = "var(--ctp-subtext0)";
                    }}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid var(--ctp-surface0)" }}>
            <table className="w-full text-left border-collapse" style={{ minWidth: 620 }}>
              <thead>
                <tr style={{ background: "var(--ctp-mantle)" }}>
                  {["Teacher", "Status", "Invited", "Last emailed", ""].map((h, i) => (
                    <th
                      key={h || "actions"}
                      className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        color: "var(--ctp-subtext0)",
                        borderBottom: "1px solid var(--ctp-surface0)",
                        textAlign: i === 4 ? "right" : "left",
                        width: i === 1 ? 130 : i === 2 || i === 3 ? 120 : i === 4 ? 150 : "auto",
                      }}
                    >
                      {h === "Invited" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInvitedDir((d) => (d === "desc" ? "asc" : "desc"));
                            setOffset(0);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: "var(--ctp-subtext0)" }}
                          title="Sort by invite date"
                        >
                          Invited
                          <span aria-hidden style={{ color: "var(--ctp-mauve)" }}>
                            {invitedDir === "desc" ? "↓" : "↑"}
                          </span>
                        </button>
                      ) : (
                        h
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-10 text-center text-[13px]" style={{ color: "var(--ctp-overlay0)" }}>
                      {rosterLoading ? "Loading…" : "No invites match this filter."}
                    </td>
                  </tr>
                ) : (
                  rows.map((inv) => {
                    const s = rowStatus(inv);
                    const busy = busyEmail === inv.email;
                    const anyBusy = busyEmail !== null; // lock ALL row actions while one is in flight
                    return (
                      <tr
                        key={inv.email}
                        style={{ background: "var(--ctp-base)" }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--ctp-surface0)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--ctp-base)")}
                      >
                        <td className="px-3 py-2.5 align-middle" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
                          <div className="text-[13px] font-semibold truncate max-w-[280px]" style={{ color: "var(--ctp-text)" }}>
                            {inv.email}
                          </div>
                          {inv.sendError && (
                            <div className="text-[11px] truncate max-w-[280px]" style={{ color: "var(--ctp-red)" }} title={inv.sendError}>
                              {inv.sendError}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-middle" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
                          <span
                            className="inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{ background: s.bg, color: s.color }}
                          >
                            {s.label}
                          </span>
                        </td>
                        <td
                          className="px-3 py-2.5 align-middle text-[12px] tabular-nums whitespace-nowrap"
                          style={{ color: "var(--ctp-overlay1)", borderBottom: "1px solid var(--ctp-surface0)" }}
                        >
                          {fmtDate(inv.invitedAt)}
                        </td>
                        <td
                          className="px-3 py-2.5 align-middle text-[12px] tabular-nums whitespace-nowrap"
                          style={{ color: "var(--ctp-overlay1)", borderBottom: "1px solid var(--ctp-surface0)" }}
                        >
                          {fmtDate(inv.sentAt)}
                        </td>
                        <td
                          className="px-3 py-2.5 align-middle text-right whitespace-nowrap"
                          style={{ borderBottom: "1px solid var(--ctp-surface0)" }}
                        >
                          {inv.activated ? (
                            <span className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
                              —
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                className="text-[11px] font-bold"
                                style={{ color: "var(--ctp-mauve)" }}
                                disabled={anyBusy}
                                onClick={() => void resend(inv.email)}
                                title={emailConfigured ? "Re-mint and email their link" : "Mint a fresh link and copy it"}
                              >
                                {busy ? "…" : emailConfigured ? "Resend" : "New link"}
                              </button>
                              <button
                                type="button"
                                className="text-[11px] font-bold"
                                style={{ color: "var(--ctp-red)" }}
                                disabled={anyBusy}
                                onClick={() => void revoke(inv.email)}
                              >
                                Revoke
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination (also shown when offset>0 so Prev is always reachable) */}
          {(totalCount > LIMIT || offset > 0) && (
            <div className="flex items-center justify-between text-[12px] mt-3" style={{ color: "var(--ctp-subtext0)" }}>
              <span>
                Showing {pageStart}–{pageEnd} of {totalCount}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-secondary text-[12px]"
                  disabled={offset === 0 || rosterLoading}
                  onClick={() => setOffset(Math.max(0, offset - LIMIT))}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="btn-secondary text-[12px]"
                  disabled={pageEnd >= totalCount || rosterLoading}
                  onClick={() => setOffset(offset + LIMIT)}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ── Who can manage invites (admin-only) ────────────────────── */}
        {isAdmin && (
          <>
            <div className="flex items-center gap-2.5 mt-8 mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
                Access
              </span>
              <span className="flex-1 h-px" style={{ background: "var(--ctp-surface0)" }} />
            </div>
            <section
              className="rounded-xl p-5"
              style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
            >
              <div className="mb-3">
                <h2 className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>
                  Who can manage invites
                </h2>
                <p className="text-[12px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
                  Grant a specific person access to this page without making them an admin. They can send and manage
                  invites, but only admins can edit this list.
                </p>
              </div>

              <form onSubmit={addManager} className="flex gap-2 mb-3">
                <input
                  type="email"
                  placeholder="person@school.com"
                  value={managerEmail}
                  onChange={(e) => setManagerEmail(e.target.value)}
                  className="input flex-1 min-w-0 max-w-[360px]"
                  disabled={managerBusy}
                />
                <button type="submit" className="btn-primary shrink-0" disabled={managerBusy || !managerEmail.trim()}>
                  Grant access
                </button>
              </form>

              <div className="space-y-1.5">
                {managers === null ? (
                  <div className="text-[12px]" style={{ color: "var(--ctp-overlay0)" }}>
                    Loading…
                  </div>
                ) : managers.length === 0 ? (
                  <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
                    No one extra yet — only admins can manage invites.
                  </div>
                ) : (
                  managers.map((m) => (
                    <div
                      key={m.email}
                      className="flex items-center gap-3 rounded-lg px-3 py-2"
                      style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
                    >
                      <span className="text-[13px] font-semibold flex-1 min-w-0 truncate" style={{ color: "var(--ctp-text)" }}>
                        {m.email}
                      </span>
                      <span className="text-[11px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>
                        since {fmtDate(m.grantedAt)}
                      </span>
                      <button
                        type="button"
                        className="text-[11px] font-bold shrink-0"
                        style={{ color: "var(--ctp-red)" }}
                        disabled={managerBusy}
                        onClick={() => void removeManager(m.email)}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

/** Summary tile (matches PortfolioPage/RoomsListPage Stat). */
function Stat({ label, value, color }: { label: string; value: number | undefined; color: string }) {
  return (
    <div className="rounded-lg p-3" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </div>
      <div className="text-2xl font-bold mt-1 tabular-nums" style={{ color: "var(--ctp-text)" }}>
        {value ?? "—"}
      </div>
    </div>
  );
}
