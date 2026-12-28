import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { checkSupabaseHealth } from "@/lib/supabase/health";

const url = "https://example.supabase.co";
const publishable = "sb_publishable_test";

function legacyKey(role: string) {
  const claims = Buffer.from(JSON.stringify({ role })).toString("base64url");
  return `eyJ0ZXN0Ijp0cnVlfQ.${claims}.test`;
}

describe("Supabase health", () => {
  it("checks Auth and three tables without requesting rows or caching", async () => {
    const calls: string[] = [];
    const requestProbe: typeof fetch = async (input, init) => {
      const request = new Request(input, init);
      assert.equal(request.headers.get("apikey"), publishable);
      assert.equal(request.headers.has("authorization"), false);
      assert.equal(request.cache, "no-store");
      assert.equal(request.redirect, "error");
      assert.ok(init?.signal);
      calls.push(`${request.method} ${request.url}`);
      return new Response(null);
    };
    const result = await checkSupabaseHealth(url, publishable, requestProbe);

    assert.deepEqual(calls, [
      `GET ${url}/auth/v1/settings`,
      `HEAD ${url}/rest/v1/home_items?select=id&limit=0`,
      `HEAD ${url}/rest/v1/documents?select=id&limit=0`,
      `HEAD ${url}/rest/v1/reminders?select=id&limit=0`,
    ]);
    assert.deepEqual(result, {
      ok: true,
      database: true,
      keyKind: "publishable",
      urlHost: "example.supabase.co",
    });
  });

  it("reports a failed table check even when Auth accepts the anonymous JWT", async () => {
    const key = legacyKey("anon");
    const result = await checkSupabaseHealth(url, key, async (input, init) => {
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("authorization"), `Bearer ${key}`);
      const status = String(input).includes("/documents?") ? 403 : 200;
      return new Response(null, { status });
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "database-unavailable");
    assert.ok("status" in result);
    assert.equal(result.status, 403);
  });

  it("distinguishes Auth outages from rejected keys and omits upstream bodies", async () => {
    for (const status of [401, 526]) {
      let requests = 0;
      const result = await checkSupabaseHealth(url, publishable, async () => {
        requests++;
        return new Response("private details", { status });
      });
      assert.equal(requests, 1);
      assert.equal(result.ok, false);
      const reason = status === 401 ? "invalid-api-key" : "auth-unavailable";
      assert.equal(result.reason, reason);
      assert.doesNotMatch(
        JSON.stringify(result),
        /private details|sb_publishable_test/,
      );
    }
  });

  it("returns a safe error on connection failure", async () => {
    const result = await checkSupabaseHealth(url, publishable, async () => {
      throw new Error("private details");
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "connection-failed");
    assert.doesNotMatch(JSON.stringify(result), /private details/);
  });

  it("never sends a privileged key or a request with missing configuration", async () => {
    let requests = 0;
    for (const key of [undefined, "sb_secret_test", legacyKey("service_role")]) {
      const result = await checkSupabaseHealth(url, key, async () => {
        requests++;
        return new Response(null);
      });
      assert.equal(result.ok, false);
    }
    assert.equal(requests, 0);
  });
});
