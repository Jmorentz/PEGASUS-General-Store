// Tests for the social media buttons: set in Admin, hidden when empty.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyStoreSettings, cleanLink, socialLinks } from "../src/lib/storeInfo.js";

test("no links set means no buttons", () => {
  assert.deepEqual(socialLinks(), []);
});

test("only full https links are kept", () => {
  assert.equal(cleanLink(" https://www.facebook.com/store "), "https://www.facebook.com/store");
  assert.equal(cleanLink("www.facebook.com/store"), "");
  assert.equal(cleanLink("javascript:alert(1)"), "");
  assert.equal(cleanLink("http://example.com"), "");
  assert.equal(cleanLink(""), "");
});

test("saved links show their buttons, empty ones stay hidden", () => {
  applyStoreSettings({ social: { facebook: "https://www.facebook.com/store", instagram: "", tiktok: "not a link" } });
  assert.deepEqual(socialLinks().map((s) => s.label), ["Facebook"]);
  applyStoreSettings({ social: { facebook: "", instagram: "", tiktok: "" } });
  assert.deepEqual(socialLinks(), []);
});
