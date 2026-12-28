import { addDays, subDays } from "date-fns";

import type { CalendarProvider } from "@/lib/domain/types";
import { getRepositories } from "@/lib/repositories";

export const CALENDAR_IMPORT_SOURCE_KIND = "import";

export interface CalendarImportCandidate {
  externalEventId: string;
  title: string;
  dueDate: string;
  notes?: string;
}

export interface CalendarImportResult {
  created: number;
  skipped: number;
}

export function defaultCalendarImportWindow(): { timeMin: string; timeMax: string } {
  const now = new Date();
  return {
    timeMin: subDays(now, 30).toISOString(),
    timeMax: addDays(now, 365).toISOString(),
  };
}

export function parseGoogleCalendarListItem(
  item: {
    id?: string;
    summary?: string;
    description?: string;
    status?: string;
    start?: { date?: string; dateTime?: string };
  },
): CalendarImportCandidate | null {
  if (!item.id || item.status === "cancelled") return null;
  const title = item.summary?.trim();
  if (!title) return null;
  const dueDate = calendarStartToDueDate(item.start);
  if (!dueDate) return null;
  return {
    externalEventId: item.id,
    title,
    dueDate,
    notes: item.description?.trim() || undefined,
  };
}

export function parseMicrosoftCalendarListItem(
  item: {
    id?: string;
    subject?: string;
    bodyPreview?: string;
    isCancelled?: boolean;
    start?: { dateTime?: string; timeZone?: string };
  },
): CalendarImportCandidate | null {
  if (!item.id || item.isCancelled) return null;
  const title = item.subject?.trim();
  if (!title) return null;
  const dueDate = calendarStartToDueDate({
    dateTime: item.start?.dateTime,
    timeZone: item.start?.timeZone,
  });
  if (!dueDate) return null;
  return {
    externalEventId: item.id,
    title,
    dueDate,
    notes: item.bodyPreview?.trim() || undefined,
  };
}

function calendarStartToDueDate(start?: {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}): string | null {
  if (!start) return null;
  if (start.date) {
    return /^\d{4}-\d{2}-\d{2}$/.test(start.date) ? start.date : null;
  }
  if (start.dateTime) {
    return dueDateFromEventDateTime(start.dateTime, start.timeZone);
  }
  return null;
}

/** Calendar-local YYYY-MM-DD without using the server timezone. */
export function dueDateFromEventDateTime(
  dateTime: string,
  timeZone?: string,
): string | null {
  const trimmed = dateTime.trim();
  const datePrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!datePrefix) return null;

  const hasExplicitOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  if (hasExplicitOffset) {
    return datePrefix[1];
  }

  if (timeZone) {
    return datePrefix[1];
  }

  return datePrefix[1];
}

export async function importCalendarCandidates(
  userId: string,
  householdId: string,
  provider: CalendarProvider,
  candidates: CalendarImportCandidate[],
): Promise<CalendarImportResult> {
  const repos = getRepositories();
  let created = 0;
  let skipped = 0;

  for (const candidate of candidates) {
    const already =
      await repos.calendarIntegrations.getSyncedEventByExternalId(
        userId,
        provider,
        candidate.externalEventId,
      );
    if (already) {
      skipped += 1;
      continue;
    }

    const reminder = await repos.reminders.create({
      householdId,
      title: candidate.title,
      dueDate: candidate.dueDate,
      status: "upcoming",
      priority: "medium",
      link: { type: "standalone" },
      notes: candidate.notes,
    });

    await repos.calendarIntegrations.recordSyncedEvent({
      userId,
      provider,
      sourceKind: CALENDAR_IMPORT_SOURCE_KIND,
      sourceId: reminder.id,
      externalEventId: candidate.externalEventId,
    });
    created += 1;
  }

  return { created, skipped };
}