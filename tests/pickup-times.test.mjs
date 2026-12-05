// Tests for src/lib/pickupTimes.js: slots use New Zealand time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { availableTimes, isSlotAvailable, slotMinutes, storeNow } from "../src/lib/pickupTimes.js";

test("store date and time are New Zealand's, whatever the computer's zone", () => {
  // 2026-12-04 20:00 UTC is 2026-12-05 09:00 in NZ (summer time, UTC+13).
  assert.deepEqual(storeNow(new Date("2026-12-04T20:00:00Z")), { date: "2026-12-05", minutes: 540 });
});

test("slot labels convert to minutes", () => {
  assert.equal(slotMinutes("8:00 AM"), 480);
  assert.equal(slotMinutes("12:30 PM"), 750);
  assert.equal(slotMinutes("5:30 PM"), 1050);
});

test("today only offers times at least 30 minutes away", () => {
  const now = { date: "2026-12-05", minutes: 9 * 60 + 10 }; // 9:10 AM
  const times = availableTimes("2026-12-05", now);
  assert.equal(times[0], "10:00 AM");
  assert.ok(!times.includes("9:30 AM"));
  assert.equal(isSlotAvailable("2026-12-05", "8:00 AM", now), false);
});

test("past dates offer nothing, future dates offer everything", () => {
  const now = { date: "2026-12-05", minutes: 600 };
  assert.deepEqual(availableTimes("2026-12-04", now), []);
  assert.equal(availableTimes("2026-12-06", now).length, 20);
  assert.equal(isSlotAvailable("2026-12-06", "8:00 AM", now), true);
});

test("late in the day, no times are left today", () => {
  assert.deepEqual(availableTimes("2026-12-05", { date: "2026-12-05", minutes: 17 * 60 + 15 }), []);
});
