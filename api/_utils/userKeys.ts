// Per-user API key storage with env-var fallback. Mirrors the BAD project's pattern
// (server/src/utils/userKeys.ts).
//
// The key column on user_profiles is server-side only — the client never reads
// the actual values, only presence flags via /api/settings/me.
import supabase from "./supabase.js";

type KeyColumn = "fal_key" | "openai_key";

export async function getUserKey(userId: string, column: KeyColumn): Promise<string | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select(column)
    .eq("id", userId)
    .single();
  if (error || !data) return null;
  return ((data as Record<string, string | null>)[column]) ?? null;
}

export async function setUserKey(userId: string, column: KeyColumn, value: string): Promise<void> {
  // Make sure a row exists, then update.
  await supabase
    .from("user_profiles")
    .upsert({ id: userId, email: "", [column]: value, updated_at: new Date().toISOString() } as any, {
      onConflict: "id",
      ignoreDuplicates: false,
    });
  const { error } = await supabase
    .from("user_profiles")
    .update({ [column]: value, updated_at: new Date().toISOString() } as any)
    .eq("id", userId);
  if (error) throw new Error(`setUserKey(${column}): ${error.message}`);
}

export async function removeUserKey(userId: string, column: KeyColumn): Promise<void> {
  const { error } = await supabase
    .from("user_profiles")
    .update({ [column]: null, updated_at: new Date().toISOString() } as any)
    .eq("id", userId);
  if (error) throw new Error(`removeUserKey(${column}): ${error.message}`);
}

/** Return the user's key for the given service, or the server-level env-var fallback. */
export async function getEffectiveKey(
  userId: string,
  column: KeyColumn,
  envName: string,
): Promise<string> {
  const userKey = await getUserKey(userId, column);
  if (userKey) return userKey;
  const envKey = process.env[envName];
  if (envKey) return envKey;
  throw new Error(
    `No API key available for ${column}. Add your key in Settings (top-nav ⚙) or set ${envName} in the server env.`,
  );
}

export async function getProfile(userId: string): Promise<{
  email: string;
  role: string;
  hasFalKey: boolean;
  hasOpenAIKey: boolean;
}> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("email,role,fal_key,openai_key")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`getProfile: ${error.message}`);
  return {
    email: (data as any)?.email ?? "",
    role: (data as any)?.role ?? "user",
    hasFalKey: !!(data as any)?.fal_key,
    hasOpenAIKey: !!(data as any)?.openai_key,
  };
}
