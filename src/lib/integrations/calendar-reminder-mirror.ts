import { reminderCalendarEvent } from "@/lib/calendar/event-builders";
import { withDerivedReminderStatus } from "@/lib/domain/reminder-status";
import type { CalendarProvider, Reminder } from "@/lib/domain/types";
import {
  deleteGoogleCalendarEvent,
  ensureGoogleAccessToken,
  patchGoogleCalendarEvent,
} from "@/lib/integrations/google-calendar/sync";
import {
  deleteMicrosoftCalendarEvent,
  ensureMicrosoftAccessToken,
  patchMicrosoftCalendarEvent,
} from "@/lib/integrations/microsoft-calendar/sync";
import { getRepositories } from "@/lib/repositories";

const REMINDER_KIND = "reminder";

const PROVIDERS: CalendarProvider[] = ["google", "microsoft"];

/** Best-effort push of reminder edits to connected calendars (own user only). */
export async function mirrorReminderToCalendars(
  userId: string,
  reminder: Reminder,
): Promise<void> {
  const status = withDerivedReminderStatus(reminder).status;
  if (status === "completed") {
    await removeReminderFromCalendars(userId, reminder.id);
    return;
  }

  const event = reminderCalendarEvent(reminder);
  const repos = getRepositories();

  for (const provider of PROVIDERS) {
    const connection = await repos.calendarIntegrations.getConnection(
      userId,
      provider,
    );
    if (!connection) continue;

    const synced = await repos.calendarIntegrations.getSyncedEvent(
      userId,
      provider,
      REMINDER_KIND,
      reminder.id,
    );
    if (!synced) continue;

    try {
      if (provider === "google") {
        const accessToken = await ensureGoogleAccessToken(
          connection,
          repos.calendarIntegrations.updateAccessToken.bind(
            repos.calendarIntegrations,
          ),
        );
        await patchGoogleCalendarEvent(
          accessToken,
          connection.calendarId,
          synced.externalEventId,
          event,
        );
      } else {
        const accessToken = await ensureMicrosoftAccessToken(
          connection,
          repos.calendarIntegrations.updateAccessToken.bind(
            repos.calendarIntegrations,
          ),
        );
        await patchMicrosoftCalendarEvent(
          accessToken,
          synced.externalEventId,
          event,
        );
      }
    } catch (err) {
      console.warn(
        `[life-admin] calendar mirror patch (${provider}, reminder ${reminder.id})`,
        err,
      );
    }
  }
}

export async function removeReminderFromCalendars(
  userId: string,
  reminderId: string,
): Promise<void> {
  const repos = getRepositories();

  for (const provider of PROVIDERS) {
    const connection = await repos.calendarIntegrations.getConnection(
      userId,
      provider,
    );
    if (!connection) continue;

    const synced = await repos.calendarIntegrations.getSyncedEvent(
      userId,
      provider,
      REMINDER_KIND,
      reminderId,
    );
    if (!synced) continue;

    try {
      if (provider === "google") {
        const accessToken = await ensureGoogleAccessToken(
          connection,
          repos.calendarIntegrations.updateAccessToken.bind(
            repos.calendarIntegrations,
          ),
        );
        await deleteGoogleCalendarEvent(
          accessToken,
          connection.calendarId,
          synced.externalEventId,
        );
      } else {
        const accessToken = await ensureMicrosoftAccessToken(
          connection,
          repos.calendarIntegrations.updateAccessToken.bind(
            repos.calendarIntegrations,
          ),
        );
        await deleteMicrosoftCalendarEvent(
          accessToken,
          synced.externalEventId,
        );
      }
      await repos.calendarIntegrations.deleteSyncedEvent(
        userId,
        provider,
        REMINDER_KIND,
        reminderId,
      );
    } catch (err) {
      console.warn(
        `[life-admin] calendar mirror delete (${provider}, reminder ${reminderId})`,
        err,
      );
    }
  }
}