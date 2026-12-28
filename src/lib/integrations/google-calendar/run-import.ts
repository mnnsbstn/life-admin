import {
  defaultCalendarImportWindow,
  importCalendarCandidates,
  parseGoogleCalendarListItem,
  type CalendarImportResult,
} from "@/lib/integrations/calendar-import";
import {
  ensureGoogleAccessToken,
  listGoogleCalendarEvents,
} from "@/lib/integrations/google-calendar/sync";
import { getRepositories } from "@/lib/repositories";

export async function importGoogleCalendarToHousehold(
  userId: string,
  householdId: string,
): Promise<CalendarImportResult> {
  const repos = getRepositories();
  const connection = await repos.calendarIntegrations.getConnection(
    userId,
    "google",
  );
  if (!connection) {
    throw new Error("Google Kalender ist nicht verbunden.");
  }

  const accessToken = await ensureGoogleAccessToken(
    connection,
    repos.calendarIntegrations.updateAccessToken.bind(repos.calendarIntegrations),
  );

  const window = defaultCalendarImportWindow();
  const candidates = [];
  let pageToken: string | undefined;

  do {
    const page = await listGoogleCalendarEvents(
      accessToken,
      connection.calendarId,
      {
        timeMin: window.timeMin,
        timeMax: window.timeMax,
        pageToken,
      },
    );
    for (const item of page.items) {
      const parsed = parseGoogleCalendarListItem(item);
      if (parsed) candidates.push(parsed);
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  return importCalendarCandidates(userId, householdId, "google", candidates);
}