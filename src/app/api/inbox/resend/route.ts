import { NextResponse } from "next/server";

import {
  inboxAutoApplyFromEnv,
  runInboxCapturePipeline,
} from "@/lib/inbox/capture-pipeline";
import {
  buildSmartCaptureTextFromEmail,
  fetchResendReceivedEmail,
  isResendInboundConfigured,
} from "@/lib/inbox/resend-received-email";
import { verifyResendWebhook } from "@/lib/inbox/resend-webhook";

export async function POST(request: Request) {
  if (!isResendInboundConfigured()) {
    return NextResponse.json(
      { error: "resend-inbound-unconfigured" },
      { status: 503 },
    );
  }

  const payload = await request.text();

  let event;
  try {
    event = verifyResendWebhook(payload, {
      id: request.headers.get("svix-id"),
      timestamp: request.headers.get("svix-timestamp"),
      signature: request.headers.get("svix-signature"),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "invalid-webhook";
    const status = message === "missing-svix-headers" ? 400 : 401;
    return NextResponse.json({ error: message }, { status });
  }

  if (event.type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: event.type });
  }

  const emailId = event.data.email_id;
  if (!emailId) {
    return NextResponse.json({ error: "missing-email-id" }, { status: 400 });
  }

  let email;
  try {
    email = await fetchResendReceivedEmail(emailId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "resend-fetch-failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const text = buildSmartCaptureTextFromEmail(email);
  const pipeline = await runInboxCapturePipeline(text, {
    apply: inboxAutoApplyFromEnv(),
  });

  if ("error" in pipeline) {
    return NextResponse.json(
      {
        error: pipeline.error,
        emailId,
        ...(pipeline.parse ? { parse: pipeline.parse } : {}),
      },
      { status: pipeline.status },
    );
  }

  if (pipeline.kind === "parse") {
    return NextResponse.json({ emailId, ...pipeline.result });
  }

  return NextResponse.json({
    emailId,
    ...pipeline.result,
    applied: pipeline.applied,
  });
}