# Release — Smoke-Test

**Production:** [https://life-admin-sand-nu.vercel.app](https://life-admin-sand-nu.vercel.app)  
**Demo (Mock):** [https://mnnsbstn.github.io/life-admin/](https://mnnsbstn.github.io/life-admin/)

Linear: [SBSTN-99](https://linear.app/mnnsbstn/issue/SBSTN-99/release-production-smoke-test)

---

## Automatisch (CI / lokal)

```bash
npm run release:smoke
```

Prüft u. a. Login-Seite (200), Auth-Gate `/today` (307), `/api/health/supabase` (`ok: true`), GitHub Pages erreichbar.

---

## Manuell (V1 Sign-off)

| # | Check | Erwartung |
|---|--------|-----------|
| 1 | **Login / Registrieren** | Nach Sign-up → `/today`, **kein** 500 |
| 2 | **Home-Item** anlegen + Reload | Eintrag bleibt |
| 3 | **Dokument** Upload + Download | Storage-Bucket ok |
| 4 | **Einstellungen** | Laufzeit „Supabase (alle Module + Storage)“ |
| 5 | **Einladung** (optional) | Link kopieren unter Settings |

Voraussetzung Auth: [SBSTN-101](https://linear.app/mnnsbstn/issue/SBSTN-101/release-supabase-auth-urls-and-e-mail-einstellungen) — URLs + **E-Mail-Bestätigung** (siehe unten).

### V0.4 Integrationen (optional, nach Env-Setup)

Env-Referenz: [V04_INTEGRATIONS_PRODUCTION.md](./V04_INTEGRATIONS_PRODUCTION.md)

| # | Check | Erwartung |
|---|--------|-----------|
| 6 | **Smart Capture** `/capture` | Paste-Text → Vorschläge |
| 7 | **Kalender ICS-Abo** (Settings) | Link generierbar wenn `CALENDAR_FEED_SIGNING_SECRET` gesetzt |
| 8 | **Google/Outlook verbinden** | OAuth Callback ohne Fehler; Push- und Import-Button melden Erfolg (`docs/CALENDAR_IMPORT.md`) |
| 9 | **Inbox capture** | `POST /api/inbox/capture` mit Bearer → Parse-JSON |
| 10 | **Resend inbound** | Unauthed `POST /api/inbox/resend` → JSON (`503` ohne Env, kein Login-Redirect); Testmail → Webhook 200 + `emailId` |

---

## Stand 4. Nov. 2026 (Agent)

| Bereich | Ergebnis |
|---------|----------|
| PR #28 Login/Session-Fix | **Merged** (1. Nov. 2026) |
| Vercel Env / Supabase API | **OK** — Health: `ok:true`, Host `oxnyvzsvrvnncorsgyjo.supabase.co` |
| Auth-Gate | **OK** — `/today` → `/login?next=…` |
| GitHub Pages Deploy | **OK** — Workflow grün; `/today/` Mock read-only (200) |
| GitHub Pages (SBSTN-102) | **Verifiziert** — siehe `npm run release:smoke` |
| Registrierung neuer User | **Blockiert** — Login-Fehler *Email not confirmed*; Bestätigungsmail kam für Test-Adresse nicht an |

**Blocker für vollständigen Smoke-Test:** In Supabase **Authentication → Providers → Email** für V1 entweder **Confirm email deaktivieren** (empfohlen für schnellen Go-live) **oder** SMTP/Custom SMTP konfigurieren. Danach Registrierung erneut testen.

**Rate limits (Nov. 2026):** Mehrere Registrierungen in kurzer Zeit liefern `email rate limit exceeded` — **15 Min. pausieren** oder Testuser im [Supabase Auth Users](https://supabase.com/dashboard/project/oxnyvzsvrvnncorsgyjo/auth/users)-Panel manuell anlegen/bestätigen.

## Stand 10. Nov. 2026 — manuell grün

Nach Migration `20261110100000_fix_household_members_rls` (RLS-Rekursion): Login, `/today`, `/home`, `/settings` (Supabase-Laufzeit) verifiziert.

Screenshot: siehe Agent-Artefakt `release-smoke-login.png` (Cloud Run Nov. 2026).

---

## Nach Freigabe

- [SBSTN-99](https://linear.app/mnnsbstn/issue/SBSTN-99) → **Done**
- Parent [SBSTN-97](https://linear.app/mnnsbstn/issue/SBSTN-97) (V1 Sign-off) prüfen
