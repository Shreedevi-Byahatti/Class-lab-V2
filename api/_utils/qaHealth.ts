// Staging target diagnostic for /api/health.
//
// A QA run must know which database the server WRITES to before it touches a
// lesson. The existing health booleans say a key is set, not where it points,
// and an authenticated "read" is not safe proof (requireAuth can upsert a
// profile). This adds two non-secret facts, computed without any DB or
// network call:
//
//   target       the declared CLASSLAB_TARGET, only if it is exactly
//                "staging" or "local-staging"; anything else is "unset".
//                A label alone proves nothing; read it with supabaseRef.
//   supabaseRef  the FULL project ref of the URL the service-role client is
//                actually built with (supabaseAdminUrl in _utils/supabase.ts),
//                ONLY when that URL is the canonical project base: exactly
//                https://<20 lowercase alphanumerics>.supabase.co with at most
//                one trailing "/". Userinfo, a port, a path, a query, a
//                fragment, a case change or whitespace could change where
//                requests go, so they give null. The URL itself is never
//                returned, and no key is read.
//
// Pure: reads only the values it is given.

export type QaTarget = "staging" | "local-staging" | "unset";

const RECOGNISED_TARGETS: readonly QaTarget[] = ["staging", "local-staging"];
/** The whole value must be the canonical project base; nothing is stripped first. */
const CANONICAL_PROJECT_BASE = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/;

export interface QaHealthFields {
  target: QaTarget;
  supabaseRef: string | null;
}

export function qaHealthFields(env: Record<string, string | undefined>, adminUrl: string): QaHealthFields {
  const t = (env.CLASSLAB_TARGET ?? "").trim();
  return {
    target: (RECOGNISED_TARGETS as readonly string[]).includes(t) ? (t as QaTarget) : "unset",
    supabaseRef: CANONICAL_PROJECT_BASE.exec(adminUrl)?.[1] ?? null,
  };
}
