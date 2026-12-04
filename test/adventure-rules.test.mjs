import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { dayKey, rollTrip } from "../js/adventure-rules.mjs";

const catalog = JSON.parse(await readFile(new URL("../data/adventures.json", import.meta.url)));
const short = ["meadow", "snack", "stay", "home"];
const long = ["ridge", "lantern", "stones", "lookout"];

test("the Pacific noon reset follows daylight saving time", () => {
  assert.equal(dayKey(Date.parse("2026-12-04T19:59:59Z")), "2026-12-03");
  assert.equal(dayKey(Date.parse("2026-12-04T20:00:00Z")), "2026-12-04");
  assert.equal(dayKey(Date.parse("2026-07-01T18:59:59Z")), "2026-06-30");
  assert.equal(dayKey(Date.parse("2026-07-01T19:00:00Z")), "2026-07-01");
});

test("choices bias duration within the remaining hours", () => {
  const pet = { species: "sheep_valais" };
  assert.equal(rollTrip(catalog, pet, short, 8, () => 0.5).hours, 1);
  assert.ok(rollTrip(catalog, pet, long, 8, () => 0.5).hours >= 7);
  for (let remaining = 1; remaining <= 8; remaining++) {
    const trip = rollTrip(catalog, pet, long, remaining, () => 0.999);
    assert.ok(trip.hours >= 1 && trip.hours <= remaining);
    assert.ok(trip.coins >= 10 && trip.coins <= 79);
  }
  assert.throws(() => rollTrip(catalog, pet, short, 0), /no adventure time/);
  assert.throws(() => rollTrip(catalog, pet, short.slice(1), 8), /each/);
});

test("path choices open species encounters and a separate rare coin roll", () => {
  const outcomes = [0, 0, 0.999, 0, 0];
  const result = rollTrip(catalog, { species: "capybara" }, ["river", "snack", "stay", "home"], 1,
    () => outcomes.shift());
  assert.equal(result.title, "The Orange Ferry");
  assert.equal(result.coins, 100);
  const usual = rollTrip(catalog, { species: "capybara" }, ["river", "snack", "stay", "home"], 1, () => 0.7);
  assert.equal(usual.event_id, null);
  assert.ok(usual.coins < 80);
});
