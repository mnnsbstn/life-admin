# Resend inbound → Smart Capture

Receive mail via [Resend Inbound](https://resend.com/docs/dashboard/receiving/introduction) and run the same **Smart Capture** pipeline as [`INBOX_WEBHOOK.md`](./INBOX_WEBHOOK.md).

## Endpoint

`POST /api/inbox/resend`

Resend delivers events through **Svix**. The route verifies the raw body with your webhook signing secret, handles `email.received`, then loads the message through Resend’s **Receiving API**.

No Bearer token — authentication is Svix signature verification only.

## Configuration

| Env | Purpose |
|-----|---------|
| `RESEND_WEBHOOK_SECRET` | Svix signing secret from the Resend webhook |
| `RESEND_API_KEY` | API key with access to fetch received emails |
| `INBOX_WEBHOOK_HOUSEHOLD_ID` | Required when auto-apply is enabled (see below) |
| `INBOX_WEBHOOK_AUTO_APPLY` | Optional: `auto`, `reminder`, `document`, `contract`, or `false` |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for apply on Supabase data source |
| `SMART_CAPTURE_*` | Optional LLM (see `docs/SMART_CAPTURE.md`) |

### Auto-apply

Unlike `POST /api/inbox/capture`, the Resend route does not accept per-request `householdId` / `apply`. To persist parsed items automatically, set:

- `INBOX_WEBHOOK_AUTO_APPLY=auto` (or a specific kind)
- `INBOX_WEBHOOK_HOUSEHOLD_ID=<uuid>`

Parse-only (default): omit `INBOX_WEBHOOK_AUTO_APPLY` or set it to `false`.

## Resend dashboard

1. Enable **Receiving** for your domain in Resend.
2. Add a webhook pointing to `https://<your-host>/api/inbox/resend`.
3. Subscribe to `email.received`.
4. Copy the webhook signing secret into `RESEND_WEBHOOK_SECRET`.

## Response

Same shapes as the capture webhook: `SmartCaptureResult`, optionally `applied`, plus `emailId`. Non-`email.received` events return `{ "ok": true, "ignored": "<type>" }`.

GitHub Pages static demo does not expose this route.