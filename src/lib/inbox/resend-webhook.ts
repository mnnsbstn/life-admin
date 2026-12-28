import { Webhook } from "svix";

export interface ResendEmailReceivedEvent {
  type: "email.received";
  data: {
    email_id: string;
    subject?: string;
    from?: string;
  };
}

export function verifyResendWebhook(
  payload: string,
  headers: {
    id: string | null;
    timestamp: string | null;
    signature: string | null;
  },
): ResendEmailReceivedEvent {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error("resend-webhook-unconfigured");
  }
  if (!headers.id || !headers.timestamp || !headers.signature) {
    throw new Error("missing-svix-headers");
  }

  const wh = new Webhook(secret);
  const verified = wh.verify(payload, {
    "svix-id": headers.id,
    "svix-timestamp": headers.timestamp,
    "svix-signature": headers.signature,
  }) as unknown;

  return verified as ResendEmailReceivedEvent;
}