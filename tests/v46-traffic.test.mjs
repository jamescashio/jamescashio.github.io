// Passing traffic, the layer that follows the fireworks: the rules that must hold without a browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { VISITORS, buildVisitor } from "../src/v46/flyby-ships.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("twelve visitors, each with a name, a line and a size, and no name twice", () => {
  assert.equal(VISITORS.length, 12);
  assert.equal(new Set(VISITORS.map((v) => v.id)).size, 12);
  assert.equal(new Set(VISITORS.map((v) => v.name)).size, 12);
  for (const v of VISITORS) {
    assert.ok(v.line.length > 20 && v.line.length < 96, `${v.id} has a line that fits its tag`);
    assert.ok(v.size >= 0.18 && v.size <= 0.42, `${v.id} is seen, and leaves room around it`);
    assert.equal(!!v.pose, !!v.drift, `${v.id} either flies nose first or drifts in a pose`);
  }
});

test("every visitor is built whole: one unit long, centered, colored, and light enough for a phone", () => {
  for (const { id } of VISITORS) {
    const { solid, lit } = buildVisitor(THREE, id);
    for (const g of [solid, lit]) {
      const n = g.attributes.position.count;
      assert.equal(n % 3, 0, `${id} is made of whole triangles`);
      assert.equal(g.attributes.normal.count, n);
      assert.equal(g.attributes.color.count, n);
      for (const name of ["position", "normal", "color"])
        assert.ok(g.attributes[name].array.every(Number.isFinite), `${id} has no broken ${name}`);
    }
    solid.computeBoundingBox();
    const size = solid.boundingBox.getSize(new THREE.Vector3()),
      mid = solid.boundingBox.getCenter(new THREE.Vector3());
    assert.ok(Math.abs(Math.max(size.x, size.y, size.z) - 1) < 1e-3, `${id} is one unit long`);
    assert.ok(mid.length() < 1e-3, `${id} turns about its middle`);
    const triangles = (solid.attributes.position.count + lit.attributes.position.count) / 3;
    assert.ok(triangles < 12000, `${id} has ${triangles} triangles`);
  }
});

test("the traffic takes over when the fireworks end, and is fetched only on its own days", async () => {
  const main = await read("src/v46/main.js");
  assert.match(main, /else import\("\.\/flyby\.js"\)\.then\(\(layer\) => layer\.startTraffic\(\)\)/);
  assert.equal([...main.matchAll(/"\.\/flyby\.js"/g)].length, 1, "one fetch, and no static import of the layer");
  assert.doesNotMatch(await read("index.html"), /hail-go|contact-tag/, "the page's markup knows nothing of it");
});

test("the layer keeps the house rules: motion is asked, sound is by invitation, nothing is fetched", async () => {
  const layer = await read("src/v46/flyby.js"),
    sky = await read("src/v46/flyby-sky.js"),
    ships = await read("src/v46/flyby-ships.js");
  assert.match(layer, /store\.get\(KEY\) !== "off"/, "a visitor who switched it off keeps it off");
  assert.match(layer, /if \(!sky \|\| !motionOn\(\)\)/, "a hail asks about motion");
  assert.match(sky, /if \(!open \|\| !live \|\| state\.jump > 0\)/, "and the sky flies nothing while motion is off");
  assert.match(layer, /if \(!audio\.on \|\| !ctx\) return;/, "noise is silent unless sound is on");
  assert.doesNotMatch(layer + sky, /setInterval|loop\s*=\s*true/, "effects only: nothing loops a sound");
  assert.doesNotMatch(layer + sky + ships, /record\.js|fetch\(|https?:/, "no record is read and nothing is fetched");
});

test("the layer's words follow the site's copy rule: no hyphen and no dash outside an aircraft's own number", async () => {
  const layer = await read("src/v46/flyby.js");
  const spoken = [
    ...VISITORS.flatMap((v) => [v.name, v.line]),
    ...[...layer.matchAll(/(["`])((?:(?!\1)[^\\]|\\.)*)\1/g)]
      .map((m) => m[2])
      .filter((s) => /[a-z] [a-z]/i.test(s) && !/[<=]/.test(s)),
  ];
  assert.ok(spoken.length >= 36, `the layer has its lines (${spoken.length} found)`);
  for (const line of spoken) {
    assert.doesNotMatch(line, /[\u2010-\u2015]/, `no dash in: ${line}`);
    assert.doesNotMatch(
      line.replace(/\$\{[^}]*\}/g, "").replace(/\b(SR|X)-\d+\b/g, ""),
      /[a-z]-[a-z]/i,
      `no hyphen in: ${line}`,
    );
  }
});
