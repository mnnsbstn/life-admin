# V1 Production — SBSTN-55

Stand: Supabase-Projekt **life-admin** (Region **eu-central-1**) ist angelegt; alle **5 Migrationen** sind angewendet (Schema, Auth-Trigger, Storage, Einladungen, Demo-Seed).

**Supabase Dashboard:** [Project `oxnyvzsvrvnncorsgyjo`](https://supabase.com/dashboard/project/oxnyvzsvrvnncorsgyjo)

| Variable | Wert (Quelle) |
|----------|----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → API → Project URL** (`https://oxnyvzsvrvnncorsgyjo.supabase.co`) — **nur** diese Adresse, **nicht** die Dashboard-URL aus der Browser-Leiste (sonst Login-Fehler *Invalid path specified in request URL*) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API → anon** oder **publishable** key — **nie** `service_role` |

Keys **nicht** ins Git committen; nur in Vercel (und lokal `.env.local`) setzen.

---

## Deine Schritte (Vercel)

1. **[vercel.com/new](https://vercel.com/new)** → GitHub → **`mnnsbstn/life-admin`** importieren.
2. **Environment Variables** (Production):

   | Name | Value |
   |------|--------|
   | `NEXT_PUBLIC_DATA_SOURCE` | `supabase` |
   | `NEXT_PUBLIC_SUPABASE_URL` | *(aus Supabase API Settings)* |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | *(anon/publishable key)* |

3. **Deploy** → Production-URL notieren, z. B. `https://life-admin-xxxx.vercel.app`.

---

## Supabase Auth (nach erstem Deploy)

**Authentication → URL configuration** (Projekt life-admin):

| Feld | Wert |
|------|------|
| **Site URL** | `https://DEINE-VERCEL-URL.vercel.app` |
| **Redirect URLs** | `https://DEINE-VERCEL-URL.vercel.app/auth/callback` |
| | `http://localhost:3000/auth/callback` |

**Authentication → Providers → Email:** aktiv.

**Wichtig für V1 (Nov. 2026):** **Confirm email** deaktivieren, solange kein SMTP eingerichtet ist — sonst können sich neue Nutzer registrieren, aber **nicht einloggen** (*Email not confirmed*). Smoke-Test: [RELEASE_SMOKE_TEST.md](./RELEASE_SMOKE_TEST.md).

**Site URL (Production):** `https://life-admin-sand-nu.vercel.app` — Details: [DEINE-LIVE-URL.md](./DEINE-LIVE-URL.md)

---

## Smoke-Test (V1 fertig)

1. `/today` → Redirect **Login**
2. **Registrieren** → `/today` mit **Beispieldaten** (Demo-Seed)
3. Home Item anlegen, Dokument hochladen + Download
4. **Einstellungen** → „Supabase (alle Module + Storage)“

Wenn alles grün: [SBSTN-55](https://linear.app/mnnsbstn/issue/SBSTN-55) in Linear auf **Done**.

Ausführliche Referenz: [VERCEL_SUPABASE.md](./VERCEL_SUPABASE.md)

---

## V0.4 — Optionale Integrationen

Kalender-OAuth, Inbox-Webhooks und Resend Inbound sind **nicht** für den V1-Kern nötig. Checkliste inkl. Env-Tabellen und `curl`-Beispielen:

**[V04_INTEGRATIONS_PRODUCTION.md](./V04_INTEGRATIONS_PRODUCTION.md)**

Kurz: `LIFE_ADMIN_APP_ORIGIN` auf die Production-URL setzen; OAuth-Callbacks und Resend-Webhook auf dieselbe Origin zeigen lassen.
