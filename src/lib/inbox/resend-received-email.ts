const RESEND_API = "https://api.resend.com";

export interface ResendReceivedEmail {
  subject?: string;
  from?: string;
  text?: string | null;
  html?: string | null;
}

export function buildSmartCaptureTextFromEmail(
  email: ResendReceivedEmail,
): string {
  const lines: string[] = [];
  if (email.subject) lines.push(`Betreff: ${email.subject}`);
  if (email.from) lines.push(`Von: ${email.from}`);
  if (lines.length) lines.push("");

  const body =
    email.text?.trim() ||
    (email.html ? stripHtmlToText(email.html) : "") ||
    "";
  lines.push(body);
  return lines.join("\n").trim();
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

export function isResendInboundConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.RESEND_WEBHOOK_SECRET?.trim(),
  );
}

export async function fetchResendReceivedEmail(
  emailId: string,
): Promise<ResendReceivedEmail> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("resend-api-unconfigured");
  }

  const res = await fetch(`${RESEND_API}/emails/receiving/${emailId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`resend-fetch-failed: ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as ResendReceivedEmail;
  return data;
}