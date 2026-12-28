import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEMO_HOUSEHOLD_ID } from "@/lib/constants";
import {
  dueDateFromEventDateTime,
  importCalendarCandidates,
  parseGoogleCalendarListItem,
  parseMicrosoftCalendarListItem,
} from "@/lib/integrations/calendar-import";

describe("calendar import parsers", () => {
  it("parses google all-day events", () => {
    const parsed = parseGoogleCalendarListItem({
      id: "evt-1",
      summary: "Zahnarzt",
      start: { date: "2027-03-15" },
    });
    assert.equal(parsed?.dueDate, "2027-03-15");
    assert.equal(parsed?.title, "Zahnarzt");
  });

  it("parses google timed events to due date", () => {
    const parsed = parseGoogleCalendarListItem({
      id: "evt-2",
      summary: "Meeting",
      start: { dateTime: "2027-03-15T14:30:00+01:00" },
    });
    assert.equal(parsed?.dueDate, "2027-03-15");
  });

  it("keeps calendar-local date regardless of server TZ", () => {
    assert.equal(
      dueDateFromEventDateTime("2027-03-15T00:30:00+01:00"),
      "2027-03-15",
    );
    assert.equal(
      dueDateFromEventDateTime("2027-06-01T09:00:00.0000000", "Europe/Berlin"),
      "2027-06-01",
    );
  });

  it("parses microsoft calendarView rows", () => {
    const parsed = parseMicrosoftCalendarListItem({
      id: "ms-1",
      subject: "Team Sync",
      start: { dateTime: "2027-06-01T09:00:00.0000000" },
    });
    assert.equal(parsed?.title, "Team Sync");
    assert.ok(parsed?.dueDate);
  });

  it("skips cancelled events", () => {
    assert.equal(
      parseGoogleCalendarListItem({
        id: "x",
        summary: "X",
        status: "cancelled",
        start: { date: "2027-01-01" },
      }),
      null,
    );
  });
});

describe("calendar import persist", () => {
  it("dedupes duplicate external ids in one batch", async () => {
    const userId = `user-import-${Date.now()}`;
    const householdId = DEMO_HOUSEHOLD_ID;
    const extId = `ext-${Date.now()}`;

    const result = await importCalendarCandidates(userId, householdId, "google", [
      { externalEventId: extId, title: "Once", dueDate: "2027-02-01" },
      { externalEventId: extId, title: "Twice", dueDate: "2027-02-02" },
    ]);
    assert.equal(result.created, 1);
    assert.equal(result.skipped, 1);
  });
});