// Happy New Year, the fireworks layer of V46 Defiant: the rules that must hold without a browser.
// The layer is temporary. docs/v46/new-year.md says how it comes down, and this file goes with it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { inSeason, untilMidnight, SEASON_FROM, SEASON_OVER, MIDNIGHT } from "../src/v46/newyear-season.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the fireworks open on Thu Dec 31, 2026 and are over on Thu Jan 7, 2027, on the visitor's own calendar", () => {
  assert.deepEqual([...SEASON_FROM], [2026, 11, 31]);
  assert.deepEqual([...MIDNIGHT], [2027, 0, 1]);
  assert.deepEqual([...SEASON_OVER], [2027, 0, 7]);
  assert.equal(inSeason(new Date(2026, 11, 30, 23, 59, 59)), false);
  assert.equal(inSeason(new Date(2026, 11, 31, 0, 0, 0)), true);
  assert.equal(inSeason(new Date(2027, 0, 1, 9, 30)), true);
  assert.equal(inSeason(new Date(2027, 0, 6, 23, 59, 59)), true, "Twelfth Night is in season to its last second");
  assert.equal(inSeason(new Date(2027, 0, 7, 0, 0, 0)), false, "midnight on Thu Jan 7, 2027 ends it");
  assert.equal(inSeason(new Date(2027, 11, 31, 23)), false, "it does not come back by itself a year later");
});

test("the countdown runs to midnight where the visitor is, and stays at zero", () => {
  assert.equal(untilMidnight(new Date(2026, 11, 31, 23, 59, 50)), 10);
  assert.equal(untilMidnight(new Date(2026, 11, 31, 19, 0, 0)), 5 * 3600);
  assert.equal(untilMidnight(new Date(2027, 0, 1, 0, 0, 0)), 0);
  assert.equal(untilMidnight(new Date(2027, 0, 3)), 0);
});

test("the page asks the calendar first and fetches the layer only in season", async () => {
  const main = await read("src/v46/main.js");
  assert.match(main, /^import \{ inSeason \} from "\.\/newyear-season\.js";$/m);
  assert.match(main, /if \(inSeason\(\) && [^\n]+\)\s+import\("\.\/newyear\.js"\)\s*\.then\(/);
  assert.equal([...main.matchAll(/"\.\/newyear\.js"/g)].length, 1, "one fetch, and no static import of the layer");
  assert.doesNotMatch(await read("src/v46/newyear-season.js"), /\bimport\b/, "the dates bring nothing with them");
  for (const part of ["sky", "bit", "bit-draw", "eve", "palette", "shell", "util", "nav", "gate", "sound"])
    assert.doesNotMatch(await read(`src/v46/${part}.js`), /newyear/i, `${part}.js knows nothing of the fireworks`);
  assert.doesNotMatch(await read("index.html"), /newyear|ny-go/i, "and neither does the page's markup");
});

test("the layer keeps the house rules: motion is asked, sound is by invitation, the record is left alone", async () => {
  const layer = await read("src/v46/newyear.js"),
    sky = await read("src/v46/newyear-sky.js");
  assert.match(layer, /export function startNewYear\(\) \{\s+if \(!inSeason\(\)\) return;/);
  assert.match(layer, /store\.get\(KEY\) !== "off"/, "a visitor who switched it off keeps it off");
  assert.match(layer, /if \(!sky \|\| !motionOn\(\)\)/, "the show asks about motion");
  assert.match(sky, /const show = lit && live;/, "and the sky draws no spark while motion is off");
  assert.match(layer, /if \(!audio\.on \|\| !ctx\) return;/, "noise is silent unless sound is on");
  assert.doesNotMatch(layer + sky, /setInterval|loop\s*=\s*true/, "effects only: nothing loops a sound");
  assert.doesNotMatch(layer + sky, /record\.js|fetch\(|https?:/, "no record is read and nothing is fetched");
});

test("the layer's words follow the site's copy rule: no hyphen and no dash", async () => {
  const layer = await read("src/v46/newyear.js");
  const spoken = [...layer.matchAll(/(["`])((?:(?!\1)[^\\]|\\.)*)\1/g)]
    .map((m) => m[2])
    .filter((s) => /[a-z] [a-z]/i.test(s) && !/^[\w./-]+$/.test(s));
  assert.ok(spoken.length >= 20, `the layer has its lines (${spoken.length} found)`);
  for (const line of spoken) {
    assert.doesNotMatch(line, /[\u2010-\u2015]/, `no dash in: ${line}`);
    assert.doesNotMatch(line.replace(/\$\{[^}]*\}/g, ""), /[a-z]-[a-z]/i, `no hyphen in: ${line}`);
  }
});
