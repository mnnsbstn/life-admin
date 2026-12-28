# V0.4 — Integrations (Production checklist)

Ergänzung zu [V1_PRODUCTION_SETUP.md](./V1_PRODUCTION_SETUP.md). Alle Variablen nur in **Vercel → Environment Variables** (Production) bzw. lokal `.env.local` — **nie** ins Git.

**App-Origin:** `LIFE_ADMIN_APP_ORIGIN` oder deine Vercel-URL (für OAuth-Redirects und Webhook-URLs).

---

## Kalender (Export & OAuth Push)

| Variable | Pflicht | Zweck |
|----------|---------|--------|
| `CALENDAR_FEED_SIGNING_SECRET` | Für ICS-Abo-URL | Signiert `/api/calendar/...` — [CALENDAR_EMAIL.md](./CALENDAR_EMAIL.md) |
| `GOOGLE_CALENDAR_CLIENT_ID` / `SECRET` | Für Google Push | [GOOGLE_CALENDAR_OAUTH.md](./GOOGLE_CALENDAR_OAUTH.md) |
| `GOOGLE_OAUTH_STATE_SECRET` | Für Google Push | Beliebiges langes Geheimnis |
| `MICROSOFT_CALENDAR_*` | Für Outlook Push | [MICROSOFT_CALENDAR_OAUTH.md](./MICROSOFT_CALENDAR_OAUTH.md) |

**OAuth redirect URLs** (Google Cloud / Azure App):

- `https://DEINE-URL/api/integrations/google/calendar/callback`
- `https://DEINE-URL/api/integrations/microsoft/calendar/callback`

Nach dem Verbinden in **Einstellungen → Kalender**: manueller Sync legt/aktualisiert Events; Reminder- und Vertragsänderungen spiegeln Patch/Löschen (SBSTN-167/168).

---

## Inbox & Smart Capture (Automation)

| Variable | Pflicht | Zweck |
|----------|---------|--------|
| `INBOX_WEBHOOK_SECRET` | Für `POST /api/inbox/capture` | Bearer-Token — [INBOX_WEBHOOK.md](./INBOX_WEBHOOK.md) |
| `INBOX_WEBHOOK_HOUSEHOLD_ID` | Bei Auto-Apply | UUID des Ziel-Haushalts |
| `INBOX_WEBHOOK_AUTO_APPLY` | Optional | `auto` / `reminder` / `document` / `contract` / `false` |
| `SUPABASE_SERVICE_ROLE_KEY` | Bei Auto-Apply + Supabase | Server-only (RLS-Bypass) |
| `SMART_CAPTURE_API_KEY` | Optional | LLM statt Heuristik |

**Schnelltest (parse only):**

```bash
curl -sS -X POST "https://DEINE-URL/api/inbox/capture" \
  -H "Authorization: Bearer $INBOX_WEBHOOK_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"text":"Rechnung Strom fällig am 15.01.2027 Betrag 89,90 EUR"}'
```

Erwartung: JSON mit `suggestions` o. ä., kein `401` / `503 inbox-webhook-unconfigured`.

---

## Resend (Einladungen + Inbound)

| Variable | Pflicht | Zweck |
|----------|---------|--------|
| `RESEND_API_KEY` | Einladungen + Inbound-Fetch | Outbound: [INVITATION_EMAIL.md](./INVITATION_EMAIL.md) |
| `INVITATION_EMAIL_FROM` | Einladungen | z. B. `Life Admin <mail@deine-domain.de>` |
| `RESEND_WEBHOOK_SECRET` | Inbound | Svix-Signatur — [RESEND_INBOUND.md](./RESEND_INBOUND.md) |

**Inbound:** Resend Dashboard → Webhook → `https://DEINE-URL/api/inbox/resend`, Event `email.received`. Domain **Receiving** aktivieren.

Optional gleiche Auto-Apply-Env wie oben (`INBOX_WEBHOOK_*` + `SUPABASE_SERVICE_ROLE_KEY`).

---

## Abhängigkeiten (immer für Prod)

| Variable | Zweck |
|----------|--------|
| `NEXT_PUBLIC_DATA_SOURCE=supabase` | Echte Daten |
| `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` | Client + Server Auth |

Vercel Cron ruft täglich `/api/health/supabase` auf (`vercel.json`) — keine Extra-Env nötig.

---

## Reihenfolge beim Rollout

1. Basis V1 (Supabase + Auth) — [V1_PRODUCTION_SETUP.md](./V1_PRODUCTION_SETUP.md)
2. Kalender-Feed-Secret + optional OAuth (Push + Import)
3. Inbox Bearer-Webhook testen
4. Resend Inbound (Webhook + Testmail)

Smoke-Schritte: [RELEASE_SMOKE_TEST.md](./RELEASE_SMOKE_TEST.md) § V0.4.