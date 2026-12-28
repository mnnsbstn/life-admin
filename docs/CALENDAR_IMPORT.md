# Calendar import (pull → reminders)

**Settings → Google / Microsoft Kalender → Von … importieren**

Imports external calendar events into the active household as **reminders** (standalone link, medium priority). Window: **30 days ago** through **365 days ahead**.

## Dedup

Each external event id is stored once per user and provider in `calendar_synced_events` (`source_kind: import`). Re-import skips events already linked (including items previously **pushed** from Life Admin).

## Requirements

Same OAuth setup as push — see [GOOGLE_CALENDAR_OAUTH.md](./GOOGLE_CALENDAR_OAUTH.md) and [MICROSOFT_CALENDAR_OAUTH.md](./MICROSOFT_CALENDAR_OAUTH.md).

Scopes already include read (`calendar.events` / `Calendars.ReadWrite`).

## Not in MVP

- No automatic two-way merge on edit
- No import into contracts/documents
- No per-calendar picker (Google uses stored `calendar_id`, default `primary`)