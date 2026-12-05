// Tests for the "Open now / Closed" badge: it follows New Zealand time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getStoreStatus, getTodayHours, storeClock } from "../src/lib/storeInfo.js";

test("the store clock is New Zealand's", () => {
  // 2026-12-04 20:00 UTC is Saturday 5 December, 9:00 AM in NZ.
  assert.deepEqual(storeClock(new Date("2026-12-04T20:00:00Z")), { day: 6, hour: 9 });
});

test("open on a NZ Saturday morning, even when it's Friday in the US", () => {
  const status = getStoreStatus(new Date("2026-12-04T20:00:00Z"));
  assert.equal(status.label, "Open now");
  assert.equal(status.next, "Closes 8 PM");
});

test("after Saturday closing, it shows Sunday's opening time", () => {
  // Saturday 9:00 PM NZ
  const status = getStoreStatus(new Date("2026-12-05T08:00:00Z"));
  assert.equal(status.label, "Closed");
  assert.equal(status.next, "Opens 8 AM");
});

test("before opening on a NZ Sunday, it shows today's opening time", () => {
  // Sunday 6:00 AM NZ
  const status = getStoreStatus(new Date("2026-12-05T17:00:00Z"));
  assert.equal(status.label, "Closed");
  assert.equal(status.next, "Opens 8 AM");
  assert.equal(getTodayHours(new Date("2026-12-05T17:00:00Z")).day, "Sunday");
});

test("a Monday evening after closing shows Tuesday's 7 AM opening", () => {
  // Monday 7 December, 8:30 PM NZ
  const status = getStoreStatus(new Date("2026-12-07T07:30:00Z"));
  assert.equal(status.label, "Closed");
  assert.equal(status.next, "Opens 7 AM");
  assert.equal(getTodayHours(new Date("2026-12-07T07:30:00Z")).day, "Monday – Friday");
});
