"use server";

import { redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { assertEntityInHousehold } from "@/lib/actions/entity-guard";
import { revalidateLifeAdminCore } from "@/lib/actions/revalidate";
import {
  contractSchema,
  type ContractFormValues,
} from "@/features/contracts/schemas/contract.schema";
import { resolveNextCancellationDate } from "@/lib/domain/contract-dates";
import type { PaymentInterval } from "@/lib/domain/types";
import {
  emptyToUndefined,
  parseEuroToCents,
  parseOptionalInt,
} from "@/lib/forms/parse";
import {
  mirrorContractToCalendars,
  removeContractFromCalendars,
} from "@/lib/integrations/calendar-contract-mirror";
import { getRepositories } from "@/lib/repositories";

function toEntity(values: ContractFormValues, householdId: string) {
  const costCents = parseEuroToCents(values.costEuro);
  const paymentInterval = values.paymentInterval
    ? (values.paymentInterval as PaymentInterval)
    : undefined;

  const startDate = emptyToUndefined(values.startDate);
  const minimumTermMonths = parseOptionalInt(values.minimumTermMonths);
  const noticePeriodDays = parseOptionalInt(values.noticePeriodDays);
  const nextCancellationDate =
    emptyToUndefined(values.nextCancellationDate) ??
    resolveNextCancellationDate({
      startDate,
      minimumTermMonths,
      noticePeriodDays,
    });

  return {
    householdId,
    name: values.name,
    provider: values.provider,
    category: values.category,
    costCents,
    currency: costCents ? ("EUR" as const) : undefined,
    paymentInterval,
    startDate,
    minimumTermMonths,
    noticePeriodDays,
    nextCancellationDate,
    contractEndDate: emptyToUndefined(values.contractEndDate),
    autoRenewal: values.autoRenewal,
    notes: emptyToUndefined(values.notes),
  };
}

export async function createContractAction(values: ContractFormValues) {
  const parsed = contractSchema.parse(values);
  const { householdId } = await getAppSession();
  const created = await getRepositories().contracts.create(
    toEntity(parsed, householdId),
  );
  revalidateLifeAdminCore();
  redirect(`/contracts/${created.id}`);
}

export async function updateContractAction(
  id: string,
  values: ContractFormValues,
) {
  const parsed = contractSchema.parse(values);
  const { userId, householdId } = await getAppSession();
  const repos = getRepositories();
  await repos.contracts.update(id, toEntity(parsed, householdId));
  const contract = await repos.contracts.getById(id);
  if (contract) {
    await mirrorContractToCalendars(userId, contract);
  }
  revalidateLifeAdminCore();
  redirect(`/contracts/${id}`);
}

export async function deleteContractAction(id: string) {
  const { householdId, userId } = await getAppSession();
  const repos = getRepositories();
  await assertEntityInHousehold(
    (entityId) => repos.contracts.getById(entityId),
    id,
    householdId,
  );
  await removeContractFromCalendars(userId, id);
  await repos.contracts.delete(id);
  revalidateLifeAdminCore();
  redirect("/contracts");
}
