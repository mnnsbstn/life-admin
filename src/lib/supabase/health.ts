const tables = ["home_items", "documents", "reminders"];

function publicKeyKind(key: string) {
  if (key.startsWith("sb_publishable_")) return "publishable";
  if (!key.startsWith("eyJ")) return null;

  // Reject misconfigured legacy service keys. Supabase validates the signature.
  try {
    const payload = JSON.parse(
      Buffer.from(key.split(".")[1], "base64url").toString(),
    );
    return payload.role === "anon" ? "anon-jwt" : null;
  } catch {
    return null;
  }
}

/** Public, read-only probe shared by Vercel Cron and the release smoke test. */
export async function checkSupabaseHealth(
  url: string | undefined,
  key: string | undefined,
  request: typeof fetch = fetch,
) {
  if (!url || !key) return { ok: false, reason: "env-missing" };
  const keyKind = publicKeyKind(key);
  if (!keyKind) return { ok: false, reason: "invalid-api-key" };

  let project: URL;
  try {
    project = new URL(url);
  } catch {
    return { ok: false, reason: "invalid-url" };
  }
  if (!["http:", "https:"].includes(project.protocol)) {
    return { ok: false, reason: "invalid-url" };
  }

  const info = { urlHost: project.host, keyKind };
  const headers: Record<string, string> = { apikey: key };
  if (keyKind === "anon-jwt") headers.Authorization = `Bearer ${key}`;
  const options: RequestInit = {
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  };

  try {
    const auth = await request(`${project.origin}/auth/v1/settings`, options);
    await auth.body?.cancel();
    if (!auth.ok) {
      const reason = auth.status === 401 ? "invalid-api-key" : "auth-unavailable";
      return { ...info, ok: false, reason, status: auth.status };
    }

    // Exercise the Data API under RLS without returning any household records.
    const responses = await Promise.all(
      tables.map((table) =>
        request(`${project.origin}/rest/v1/${table}?select=id&limit=0`, {
          ...options,
          method: "HEAD",
        }),
      ),
    );
    const failed = responses.find((response) => !response.ok);
    if (failed) {
      return {
        ...info,
        ok: false,
        reason: "database-unavailable",
        status: failed.status,
      };
    }
    return { ...info, ok: true, database: true };
  } catch {
    return { ...info, ok: false, reason: "connection-failed" };
  }
}
