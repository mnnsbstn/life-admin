import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  inboxAutoApplyFromEnv,
  wantsInboxApply,
} from "@/lib/inbox/capture-pipeline";
import {
  buildSmartCaptureTextFromEmail,
  stripHtmlToText,
} from "@/lib/inbox/resend-received-email";

describe("resend inbound email text", () => {
  it("builds capture text with headers", () => {
    const text = buildSmartCaptureTextFromEmail({
      subject: "Stromabrechnung",
      from: "billing@example.com",
      text: "Betrag 120,00 EUR",
    });
    assert.match(text, /Betreff: Stromabrechnung/);
    assert.match(text, /Von: billing@example.com/);
    assert.match(text, /Betrag 120,00 EUR/);
  });

  it("falls back from html to plain text", () => {
    const html = "<p>Hallo <strong>Team</strong></p><br/><p>FG</p>";
    assert.equal(stripHtmlToText(html), "Hallo Team\nFG");
    const built = buildSmartCaptureTextFromEmail({ html });
    assert.match(built, /Hallo Team/);
  });
});

describe("inbox auto-apply env", () => {
  const prev = process.env.INBOX_WEBHOOK_AUTO_APPLY;

  afterEach(() => {
    if (prev === undefined) delete process.env.INBOX_WEBHOOK_AUTO_APPLY;
    else process.env.INBOX_WEBHOOK_AUTO_APPLY = prev;
  });

  it("parses apply modes", () => {
    process.env.INBOX_WEBHOOK_AUTO_APPLY = "auto";
    assert.equal(inboxAutoApplyFromEnv(), "auto");
    process.env.INBOX_WEBHOOK_AUTO_APPLY = "reminder";
    assert.equal(inboxAutoApplyFromEnv(), "reminder");
    process.env.INBOX_WEBHOOK_AUTO_APPLY = "false";
    assert.equal(inboxAutoApplyFromEnv(), undefined);
  });

  it("knows apply request modes", () => {
    assert.equal(wantsInboxApply(true), true);
    assert.equal(wantsInboxApply("document"), true);
    assert.equal(wantsInboxApply(undefined), false);
  });
});