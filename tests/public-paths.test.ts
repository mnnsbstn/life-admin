import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isPublicAppPath } from "@/lib/auth/public-paths";

describe("public app paths (proxy bypass)", () => {
  it("allows inbox webhooks without session", () => {
    assert.equal(isPublicAppPath("/api/inbox/capture"), true);
    assert.equal(isPublicAppPath("/api/inbox/resend"), true);
  });

  it("allows calendar feed and oauth callbacks", () => {
    assert.equal(isPublicAppPath("/api/calendar/hh/token"), true);
    assert.equal(
      isPublicAppPath("/api/integrations/google/calendar/callback"),
      true,
    );
  });

  it("still protects app routes", () => {
    assert.equal(isPublicAppPath("/today"), false);
    assert.equal(
      isPublicAppPath("/api/integrations/google/calendar/connect"),
      false,
    );
  });
});