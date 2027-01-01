// Deck the Hulls, the holiday layer of V45 Heart of Gold: the rules that must hold without a browser.
// The layer is temporary. docs/v45/deck-the-hulls.md says how it comes down, and this file goes with it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { inSeason, SEASON_FROM, SEASON_OVER } from "../src/v45/holiday-season.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the season opens on Tue Dec 1, 2026 and is over on Sat Dec 26, 2026, on the visitor's own calendar", () => {
  assert.deepEqual([...SEASON_FROM], [2026, 11, 1]);
  assert.deepEqual([...SEASON_OVER], [2026, 11, 26]);
  assert.equal(inSeason(new Date(2026, 10, 30, 23, 59, 59)), false, "the last second of November is too early");
  assert.equal(inSeason(new Date(2026, 11, 1, 0, 0, 0)), true, "the season opens at midnight");
  assert.equal(inSeason(new Date(2026, 11, 17, 8, 38)), true);
  assert.equal(inSeason(new Date(2026, 11, 25, 23, 59, 59)), true, "the last second of Fri Dec 25, 2026 is in season");
  assert.equal(inSeason(new Date(2026, 11, 26, 0, 0, 0)), false, "midnight on Sat Dec 26, 2026 ends it");
  assert.equal(inSeason(new Date(2027, 0, 1)), false);
  assert.equal(inSeason(new Date(2027, 11, 10)), false, "it does not come back by itself a year later");
  assert.equal(inSeason(new Date(2025, 11, 10)), false);
});

test("the page asks the calendar first and fetches the layer only in season", async () => {
  const main = await read("src/v45/main.js");
  assert.match(main, /^import \{ inSeason \} from "\.\/holiday-season\.js";$/m);
  assert.match(main, /if \(inSeason\(\)\)\s+import\("\.\/holiday\.js"\)\.then\(/);
  assert.equal([...main.matchAll(/holiday\.js/g)].length, 1, "one fetch, and no static import of the layer");
  const season = await read("src/v45/holiday-season.js");
  assert.doesNotMatch(season, /\bimport\b/, "the dates load with the page, so they bring nothing with them");
  // No other part of the page reaches for the layer: it is a guest, and the page runs without it.
  for (const part of ["sky", "sky-fleet", "bit", "bit-draw", "eve", "palette", "shell", "util", "nav", "gate"])
    assert.doesNotMatch(await read(`src/v45/${part}.js`), /holiday/i, `${part}.js knows nothing of the holiday`);
});

test("the record is never dressed up: a dark bay stays dark, and the layer checks the season itself", async () => {
  const fleet = await read("src/v45/sky-fleet.js");
  assert.match(fleet, /const lamp = lit && dress\.bay \? dress\.bay\(colC, i, t\) : WARM;/);
  assert.match(fleet, /colA\.copy\(lit \? lamp : DARK\)/, "only a lit bay takes the dressing");
  const css = await read("src/v45/holiday.css");
  for (const rule of css.matchAll(/^html\.holiday[^{]*\.bays i[^{]*\{/gm))
    assert.match(rule[0], /:not\(\.off\)/, "a dark chip on the page keeps the record's own drawing");
  const layer = await read("src/v45/holiday.js");
  assert.match(layer, /export function startHoliday\(\) \{\s+if \(!inSeason\(\)\) return;/);
  assert.match(layer, /store\.get\(KEY\) !== "off"/, "a visitor who switched the lights off keeps them off");
  assert.match(layer, /if \(on\) bell\(\);/, "the bell rings only while the lights are up");
  assert.doesNotMatch(layer, /setInterval|loop\s*=\s*true/, "effects only: nothing in the layer loops a sound");
});

test("the layer's words follow the site's copy rule: no hyphen and no dash", async () => {
  const layer = await read("src/v45/holiday.js");
  // Every string a visitor can read: anything quoted that holds a space and a letter.
  const spoken = [...layer.matchAll(/(["`])((?:(?!\1)[^\\]|\\.)*)\1/g)]
    .map((m) => m[2])
    .filter((s) => /[a-z] [a-z]/i.test(s) && !/^[\w./-]+$/.test(s) && !s.includes("vec"));
  assert.ok(spoken.length >= 15, `the layer has its lines (${spoken.length} found)`);
  for (const line of spoken) {
    assert.doesNotMatch(line, /[\u2010-\u2015]/, `no dash in: ${line}`);
    assert.doesNotMatch(line.replace(/\$\{[^}]*\}/g, ""), /[a-z]-[a-z]/i, `no hyphen in: ${line}`);
  }
  const html = await read("v45/index.html");
  assert.equal(
    [...html.matchAll(/data-holiday-toggle/g)].length,
    2,
    "one switch with Bit and one in the stations sheet",
  );
  for (const button of html.matchAll(/<button[^>]*data-holiday-toggle[^>]*>/g))
    assert.match(button[0], /\bhidden\b/, "the switch is hidden until the layer starts");
});
