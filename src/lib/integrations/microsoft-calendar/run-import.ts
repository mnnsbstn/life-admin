import {
  defaultCalendarImportWindow,
  importCalendarCandidates,
  parseMicrosoftCalendarListItem,
  type CalendarImportResult,
} from "@/lib/integrations/calendar-import";
import {
  ensureMicrosoftAccessToken,
  listMicrosoftCalendarEvents,
} from "@/lib/integrations/microsoft-calendar/sync";
import { getRepositories } from "@/lib/repositories";

export async function importMicrosoftCalendarToHousehold(
  userId: string,
  householdId: string,
): Promise<CalendarImportResult> {
  const repos = getRepositories();
  const connection = await repos.calendarIntegrations.getConnection(
    userId,
    "microsoft",
  );
  if (!connection) {
    throw new Error("Microsoft Kalender ist nicht verbunden.");
  }

  const accessToken = await ensureMicrosoftAccessToken(
    connection,
    repos.calendarIntegrations.updateAccessToken.bind(repos.calendarIntegrations),
  );

  const window = defaultCalendarImportWindow();
  const candidates = [];
  let nextLink: string | undefined;

  do {
    const page = await listMicrosoftCalendarEvents(accessToken, {
      timeMin: window.timeMin,
      timeMax: window.timeMax,
      nextLink,
    });
    for (const item of page.items) {
      const parsed = parseMicrosoftCalendarListItem(item);
      if (parsed) candidates.push(parsed);
    }
    nextLink = page.nextLink;
  } while (nextLink);

  return importCalendarCandidates(
    userId,
    householdId,
    "microsoft",
    candidates,
  );
}