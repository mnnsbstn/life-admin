import { NextResponse } from "next/server";

import {
  runInboxCapturePipeline,
  wantsInboxApply,
} from "@/lib/inbox/capture-pipeline";
import {
  isInboxWebhookConfigured,
  verifyInboxWebhookSecret,
} from "@/lib/inbox/webhook-auth";
import type { SmartCaptureApplyMode } from "@/lib/smart-capture/apply";

type InboxCaptureBody = {
  text?: string;
  body?: string;
  householdId?: string;
  apply?: SmartCaptureApplyMode;
};

export async function POST(request: Request) {
  if (!isInboxWebhookConfigured()) {
    return NextResponse.json(
      { error: "inbox-webhook-unconfigured" },
      { status: 503 },
    );
  }

  const auth = request.headers.get("authorization");
  if (!verifyInboxWebhookSecret(auth)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let text = "";
  let householdIdInput: string | undefined;
  let applyMode: SmartCaptureApplyMode | undefined;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json()) as InboxCaptureBody;
    text = (body.text ?? body.body ?? "").trim();
    householdIdInput = body.householdId;
    applyMode = body.apply;
  } else {
    text = (await request.text()).trim();
  }

  const pipeline = await runInboxCapturePipeline(text, {
    householdId: householdIdInput,
    apply: wantsInboxApply(applyMode) ? applyMode : undefined,
  });

  if ("error" in pipeline) {
    return NextResponse.json(
      {
        error: pipeline.error,
        ...(pipeline.parse ? { parse: pipeline.parse } : {}),
      },
      { status: pipeline.status },
    );
  }

  if (pipeline.kind === "parse") {
    return NextResponse.json(pipeline.result);
  }

  return NextResponse.json({ ...pipeline.result, applied: pipeline.applied });
}