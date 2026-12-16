"use server";

import { redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { assertEntityInHousehold } from "@/lib/actions/entity-guard";
import { revalidateLifeAdminCore } from "@/lib/actions/revalidate";
import {
  mirrorReminderToCalendars,
  removeReminderFromCalendars,
} from "@/lib/integrations/calendar-reminder-mirror";
import { getRepositories } from "@/lib/repositories";

export async function completeReminder(reminderId: string) {
  const { userId } = await getAppSession();
  const repos = getRepositories();
  const reminder = await repos.reminders.getById(reminderId);
  if (!reminder) {
    throw new Error("Reminder not found");
  }

  await repos.reminders.update(reminderId, {
    completedAt: new Date().toISOString(),
    status: "completed",
  });
  await removeReminderFromCalendars(userId, reminderId);

  revalidateLifeAdminCore();
  redirect(`/reminders/${reminderId}`);
}

export async function reopenReminder(reminderId: string) {
  const { userId } = await getAppSession();
  const repos = getRepositories();
  await repos.reminders.update(reminderId, {
    completedAt: undefined,
    status: "upcoming",
  });
  const reminder = await repos.reminders.getById(reminderId);
  if (reminder) {
    await mirrorReminderToCalendars(userId, reminder);
  }
  revalidateLifeAdminCore();
  redirect(`/reminders/${reminderId}`);
}

export async function deleteReminderAction(id: string) {
  const { householdId, userId } = await getAppSession();
  const repos = getRepositories();
  await assertEntityInHousehold(
    (entityId) => repos.reminders.getById(entityId),
    id,
    householdId,
  );
  await removeReminderFromCalendars(userId, id);
  await repos.reminders.delete(id);
  revalidateLifeAdminCore();
  redirect("/reminders");
}
