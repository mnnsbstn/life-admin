import type { CalendarEventInput } from "@/lib/calendar/types";
import { refreshGoogleCalendarAccessToken } from "@/lib/integrations/google-calendar/oauth";
import type {
  CalendarProvider,
  UserCalendarConnection,
} from "@/lib/domain/types";
import { addDays, format, parseISO } from "date-fns";

export interface CalendarSyncSourceRef {
  kind: string;
  id: string;
}

export async function upsertGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  event: CalendarEventInput,
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(googleAllDayBody(event)),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar insert failed: ${text.slice(0, 200)}`);
  }

  const data = (await res.json()) as { id?: string };
  if (!data.id) throw new Error("Google Calendar response missing event id");
  return data.id;
}

function googleAllDayBody(event: CalendarEventInput) {
  const start = parseISO(event.date);
  const endExclusive = format(addDays(start, 1), "yyyy-MM-dd");
  const startKey = format(start, "yyyy-MM-dd");
  return {
    summary: event.title,
    description: event.description,
    start: { date: startKey },
    end: { date: endExclusive },
  };
}

export async function patchGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  externalEventId: string,
  event: CalendarEventInput,
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(externalEventId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(googleAllDayBody(event)),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar patch failed: ${text.slice(0, 200)}`);
  }
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  externalEventId: string,
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(externalEventId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (res.status === 404 || res.status === 410) return;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar delete failed: ${text.slice(0, 200)}`);
  }
}

export async function listGoogleCalendarEvents(
  accessToken: string,
  calendarId: string,
  options: { timeMin: string; timeMax: string; pageToken?: string },
): Promise<{
  items: Array<{
    id?: string;
    summary?: string;
    description?: string;
    status?: string;
    start?: { date?: string; dateTime?: string };
  }>;
  nextPageToken?: string;
}> {
  const params = new URLSearchParams({
    singleEvents: "true",
    orderBy: "startTime",
    timeMin: options.timeMin,
    timeMax: options.timeMax,
    maxResults: "250",
  });
  if (options.pageToken) params.set("pageToken", options.pageToken);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar list failed: ${text.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      summary?: string;
      description?: string;
      status?: string;
      start?: { date?: string; dateTime?: string };
    }>;
    nextPageToken?: string;
  };

  return { items: data.items ?? [], nextPageToken: data.nextPageToken };
}

export async function ensureGoogleAccessToken(
  connection: UserCalendarConnection,
  updateAccessToken: (
    userId: string,
    provider: CalendarProvider,
    accessToken: string,
    expiresAt: string,
  ) => Promise<void>,
): Promise<string> {
  const now = Date.now();
  const expiresAt = connection.accessTokenExpiresAt
    ? Date.parse(connection.accessTokenExpiresAt)
    : 0;

  if (connection.accessToken && expiresAt > now + 60_000) {
    return connection.accessToken;
  }

  const refreshed = await refreshGoogleCalendarAccessToken(
    connection.refreshToken,
  );
  const expires = new Date(now + refreshed.expires_in * 1000).toISOString();
  await updateAccessToken(
    connection.userId,
    connection.provider,
    refreshed.access_token,
    expires,
  );
  return refreshed.access_token;
}
