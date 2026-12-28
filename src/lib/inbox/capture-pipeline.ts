import { resolveInboxWebhookHouseholdId } from "@/lib/inbox/webhook-household";
import {
  applySmartCaptureToHousehold,
  type SmartCaptureApplied,
  type SmartCaptureApplyMode,
} from "@/lib/smart-capture/apply";
import { parseSmartCaptureInput } from "@/lib/smart-capture/parse";
import type { SmartCaptureResult } from "@/lib/smart-capture/types";

export function wantsInboxApply(
  apply: SmartCaptureApplyMode | undefined,
): apply is SmartCaptureApplyMode {
  return (
    apply === true ||
    apply === "auto" ||
    apply === "reminder" ||
    apply === "document" ||
    apply === "contract"
  );
}

export function isInboxAutoApplyConfigured(): boolean {
  return Boolean(
    inboxAutoApplyFromEnv() &&
      process.env.INBOX_WEBHOOK_HOUSEHOLD_ID?.trim(),
  );
}

export function inboxAutoApplyFromEnv(): SmartCaptureApplyMode | undefined {
  const raw = process.env.INBOX_WEBHOOK_AUTO_APPLY?.trim().toLowerCase();
  if (!raw || raw === "0" || raw === "false" || raw === "no") return undefined;
  if (raw === "auto" || raw === "true" || raw === "1" || raw === "yes") {
    return "auto";
  }
  if (
    raw === "reminder" ||
    raw === "document" ||
    raw === "contract"
  ) {
    return raw;
  }
  return undefined;
}

export type CapturePipelineSuccess =
  | { kind: "parse"; result: SmartCaptureResult }
  | {
      kind: "applied";
      result: SmartCaptureResult;
      applied: SmartCaptureApplied;
    };

export type CapturePipelineFailure = {
  error: string;
  status: number;
  parse?: SmartCaptureResult;
};

export async function runInboxCapturePipeline(
  text: string,
  options: {
    householdId?: string;
    apply?: SmartCaptureApplyMode;
  },
): Promise<CapturePipelineSuccess | CapturePipelineFailure> {
  const trimmed = text.trim();
  if (trimmed.length < 8) {
    return { error: "text-too-short", status: 400 };
  }

  const result = await parseSmartCaptureInput(trimmed);
  const applyMode = options.apply;

  if (!wantsInboxApply(applyMode)) {
    return { kind: "parse", result };
  }

  const householdResolved = resolveInboxWebhookHouseholdId(options.householdId);
  if ("error" in householdResolved) {
    return {
      error: householdResolved.error,
      status: householdResolved.status,
      parse: result,
    };
  }

  try {
    const applied = await applySmartCaptureToHousehold(
      householdResolved.householdId,
      result,
      applyMode === true ? "auto" : applyMode,
    );
    return { kind: "applied", result, applied };
  } catch (err) {
    const message = err instanceof Error ? err.message : "apply-failed";
    const status =
      message === "no-apply-target"
        ? 422
        : message === "household-not-found"
          ? 404
          : message === "service-role-required"
            ? 503
            : 500;
    return { error: message, status, parse: result };
  }
}