import {
  contractCalendarExports,
  type ContractCalendarExport,
} from "@/lib/calendar/event-builders";
import type { CalendarEventInput } from "@/lib/calendar/types";
import type { CalendarSyncedEvent, Contract } from "@/lib/domain/types";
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

function exportKind(item: ContractCalendarExport): string {
  return `contract_${item.id}`;
}

async function patchSynced(
  userId: string,
  synced: CalendarSyncedEvent,
  event: CalendarEventInput,
): Promise<void> {
  const repos = getRepositories();
  const connection = await repos.calendarIntegrations.getConnection(
    userId,
    synced.provider,
  );
  if (!connection) return;

  try {
    if (synced.provider === "google") {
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
      `[life-admin] calendar mirror patch (${synced.provider}, ${synced.sourceKind})`,
      err,
    );
  }
}

async function deleteSynced(userId: string, synced: CalendarSyncedEvent): Promise<void> {
  const repos = getRepositories();
  const connection = await repos.calendarIntegrations.getConnection(
    userId,
    synced.provider,
  );
  if (!connection) return;

  try {
    if (synced.provider === "google") {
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
      await deleteMicrosoftCalendarEvent(accessToken, synced.externalEventId);
    }
    await repos.calendarIntegrations.deleteSyncedEvent(
      userId,
      synced.provider,
      synced.sourceKind,
      synced.sourceId,
    );
  } catch (err) {
    console.warn(
      `[life-admin] calendar mirror delete (${synced.provider}, ${synced.sourceKind})`,
      err,
    );
  }
}

export async function mirrorContractToCalendars(
  userId: string,
  contract: Contract,
): Promise<void> {
  const exports = contractCalendarExports(contract);
  const exportByKind = new Map(
    exports.map((item) => [exportKind(item), item.event] as const),
  );
  const repos = getRepositories();
  const syncedRows = await repos.calendarIntegrations.listSyncedEventsForContract(
    userId,
    contract.id,
  );

  for (const synced of syncedRows) {
    const event = exportByKind.get(synced.sourceKind);
    if (event) {
      await patchSynced(userId, synced, event);
    } else {
      await deleteSynced(userId, synced);
    }
  }
}

export async function removeContractFromCalendars(
  userId: string,
  contractId: string,
): Promise<void> {
  const repos = getRepositories();
  const syncedRows = await repos.calendarIntegrations.listSyncedEventsForContract(
    userId,
    contractId,
  );
  for (const synced of syncedRows) {
    await deleteSynced(userId, synced);
  }
}