// AI provider key resolution — server env vars only.
//
// History: this used to ALSO try a per-user override from
// user_profiles.fal_key / user_profiles.openai_key (BrightChamps'
// BYO-API-keys feature). The standalone product pays centrally for AI,
// and plaintext keys in the DB is a leak we don't need; migration 006c
// drops both columns and the BYO call sites here.
//
// userId is kept in the signature so call sites don't need to change.
// When per-user keys come back, it'll be from a KMS reference, not a
// plaintext column.

type KeyColumn = "fal_key" | "openai_key";

export async function getEffectiveKey(
  _userId: string,
  column: KeyColumn,
  envName: string,
): Promise<string> {
  const envKey = process.env[envName];
  if (envKey) return envKey;
  throw new Error(
    `No API key available for ${column}. Set ${envName} in the server env.`,
  );
}
