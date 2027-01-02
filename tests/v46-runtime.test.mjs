// V46 Defiant in a real browser: the things lint, the static tests and axe alone cannot see.
// Run with `npm run test:v46` after a build, or set V46_URL to a served build.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openedList } from "../scripts/v44-status.mjs";

const url = process.env.V46_URL;
const status = JSON.parse(await readFile(new URL("../public/status.json", import.meta.url), "utf8"));
let browser;
before(async () => {
  assert.ok(url, "Set V46_URL to the built front door.");
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
});
after(async () => browser?.close());

// The page's calendar is moved, and time still runs: only what Date reports is shifted.
const calendar = (y, m, d, h = 9, min = 0, s = 0) => `{
    const Real = Date, shift = new Real(${y}, ${m}, ${d}, ${h}, ${min}, ${s}).getTime() - Real.now();
    class Moved extends Real {
      constructor(...args) { super(...(args.length ? args : [Real.now() + shift])); }
      static now() { return Real.now() + shift; }
    }
    window.Date = Moved;
  }`;
// V46_DAY=2027-01-20 runs the whole suite on another day, such as one after the New Year layer has gone.
const DAY = process.env.V46_DAY?.split("-").map(Number);

async function visit(
  t,
  { width = 1440, height = 900, mobile = false, motion = "no-preference", at = "", init = null } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: motion,
  });
  t.after(() => context.close());
  // Something to run in the page before any of its own scripts, such as taking WebGL away.
  if (init) await context.addInitScript(init);
  else if (DAY) await context.addInitScript(calendar(DAY[0], DAY[1] - 1, DAY[2]));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  t.after(() => assert.deepEqual(errors, [], "the front door runs without errors or policy refusals"));
  await page.goto(new URL(at, url).href, { waitUntil: "load" });
  return page;
}

test("the front door opens on its sky, with every station, Bit and E.V.E. in place", async (t) => {
  const page = await visit(t);
  // The sky goes live on WebGL, or the poster stands in; either way the stage says which.
  await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  for (const id of ["arrival", "cinema", "worlds", "workshop", "helm", "evidence", "doug"])
    await expect(page.locator(`#${id}[data-station="${id}"]`)).toBeAttached();
  await expect(page.locator("h1")).toContainText("You still");
  await expect(page.locator("[data-bit-open]")).toBeVisible();
  // The ring's chips are the record: one per container, the stopped ones dark.
  const chips = page.locator(".fleet-chip .bays i");
  await expect(chips).toHaveCount(status.containers.documented);
  await expect(page.locator(".fleet-chip .bays i.off")).toHaveCount(status.containers.stopped);
  // The cursor is the system's own.
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).cursor), "auto");
});

test("station links travel inside the page and old bookmarks still land", async (t) => {
  const page = await visit(t, { at: "#helm" });
  await expect
    .poll(() => page.evaluate(() => document.getElementById("helm").getBoundingClientRect().top))
    .toBeLessThan(200);
  // On a fresh load and on a page already open, an old alias lands on its station and stays on the front door.
  await page.goto(new URL("?fresh=1#rooms", url).href, { waitUntil: "load" });
  await expect.poll(() => new URL(page.url()).hash).toBe("#worlds");
  assert.equal(new URL(page.url()).pathname, "/");
  await page.goto(new URL("?fresh=1#operator", url).href);
  await expect.poll(() => new URL(page.url()).hash).toBe("#doug");
  assert.equal(new URL(page.url()).pathname, "/");
  // A deep link from an earlier edition opens that edition.
  await page.goto(new URL("?fresh=2#studies", url).href);
  await expect.poll(() => new URL(page.url()).pathname).toBe("/v43/");
  await page.goto(new URL("?keep=1#deck=eve", url).href);
  await expect.poll(() => new URL(page.url()).pathname).toBe("/command-deck.html");
});

test("a shared helm route reopens on its inputs, and a mistyped one opens the helm as it ships", async (t) => {
  const page = await visit(t, { at: "?route=research.private#helm" });
  await expect(page.locator('input[name="intent"][value="research"]')).toBeChecked();
  await expect(page.locator('input[name="privateData"]')).toBeChecked();
  await expect(page.locator("[data-helm-lane]")).toHaveText("Human review");
  await page.locator('input[name="privateData"]').uncheck({ force: true });
  await expect(page.locator("[data-helm-lane]")).toHaveText("Research");
  await page.evaluate(() => {
    window.__copied = null;
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => (window.__copied = text) } });
  });
  await page.locator("[data-share]").click();
  await expect.poll(() => page.evaluate(() => window.__copied)).toBe(new URL("?route=research#helm", url).href);
  await page.goto(new URL("?route=banana#helm", url).href, { waitUntil: "load" });
  await expect(page.locator('input[name="intent"][value="draft"]')).toBeChecked();
  await expect(page.locator("[data-helm-lane]")).toHaveText("Workhorse");
});

test("the screening room plays the new film with sound, dims the house, and ends on Bit's review and two doors", async (t) => {
  const page = await visit(t, { at: "#cinema" });
  const video = page.locator("video[data-trailer]");
  await page.locator("[data-trailer-play]").click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3);
  assert.equal(await video.evaluate((v) => v.muted), false, "the new film plays with its sound");
  assert.match(await video.evaluate((v) => v.currentSrc), /\/v45\/so-long\.mp4$/);
  assert.equal(await video.evaluate((v) => Math.round(v.duration)), 123);
  // House lights: the room steps back while the film runs.
  await expect(page.locator("html")).toHaveClass(/\bhouse\b/);
  await expect
    .poll(
      () => page.locator("#cinema .reel").evaluate((el) => +getComputedStyle(el).opacity < 0.6 || el.matches(":hover")),
      { message: "the list beside the screen dims", timeout: 8000 },
    )
    .toBe(true);

  await video.evaluate((v) => (v.currentTime = v.duration - 0.3));
  await expect(page.locator("[data-endcard]")).toBeVisible({ timeout: 15000 });
  await expect(page.locator("[data-end-line]")).not.toBeEmpty();
  await expect(page.locator("html")).not.toHaveClass(/\bhouse\b/);
  await expect(page.locator("[data-end-board]")).toBeVisible();
  await expect(page.locator("[data-end-record]")).toHaveAttribute("href", "#evidence");
  await page.locator("[data-end-again]").click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeLessThan(5);
  await expect(page.locator("[data-endcard]")).toBeHidden();
  await expect(page.locator("#cinema-title")).toHaveText("House Cashio: So Long, and Thanks for All the RAM");
  // The first door boards the starship: the flight through the far gate begins.
  await video.evaluate((v) => (v.currentTime = v.duration - 0.3));
  await expect(page.locator("[data-endcard]")).toBeVisible({ timeout: 15000 });
  await page.locator("[data-end-board]").click();
  await page.waitForFunction(() => /** @type {any} */ (window).__cashio.state.jump > 0.02, null, { timeout: 10000 });
});

test("the Atlas card calls for its film, the screen takes its shape, and the end card opens the Atlas", async (t) => {
  const page = await visit(t, { at: "#worlds" });
  const video = page.locator("video[data-trailer]");
  await page.locator('[data-film-watch="atlas"]').click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3);
  assert.match(await video.evaluate((v) => v.currentSrc), /\/v46\/atlas-tour\.mp4$/);
  await expect(page.locator("#cinema-title")).toHaveText("The Cashio Arms Atlas in one minute");
  const box = await video.boundingBox();
  assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.03, "the screen is 16 by 9");
  await expect(page.locator('[data-film-pick="atlas"]')).toBeHidden();
  await expect(page.locator('[data-film-pick="ram"]')).toBeVisible();
  await video.evaluate((v) => (v.currentTime = v.duration - 0.3));
  await expect(page.locator("[data-endcard]")).toBeVisible({ timeout: 15000 });
  await expect(page.locator('[data-endcard] a[href="/atlas/"]')).toBeVisible();
  await expect(page.locator("[data-end-board]")).toBeHidden();
  // The feature comes back in its own shape.
  await page.locator('[data-film-pick="ram"]').click();
  await expect.poll(() => video.evaluate((v) => v.currentSrc)).toMatch(/\/v45\/so-long\.mp4$/);
  await expect(page.locator("[data-screen]")).toHaveAttribute("data-shape", "scope");
});

test("a phone held upright gets the upright cut of the Atlas film", async (t) => {
  const page = await visit(t, { at: "#worlds", width: 390, height: 844 });
  await page.locator('[data-film-watch="atlas"]').click();
  const video = page.locator("video[data-trailer]");
  await expect.poll(() => video.evaluate((v) => v.currentSrc)).toMatch(/\/v46\/atlas-tour-tall\.mp4$/);
  const box = await video.boundingBox();
  assert.ok(box.height > box.width, "the screen stands up");
});

test("the improbability drive runs its course and leaves the record exactly as it was", async (t) => {
  const page = await visit(t, { at: "#doug" });
  const figures = () => page.locator(".tiles .tile b").allTextContents();
  const before = await figures();
  await page.locator(".drive [data-improb]").click();
  await expect(page.locator("html")).toHaveClass(/improbable/);
  await expect(page.locator("html")).not.toHaveClass(/improbable/, { timeout: 15000 });
  assert.deepEqual(await figures(), before);
});

test("E.V.E. answers from the published record", async (t) => {
  // With motion reduced E.V.E. prints at once instead of typing, so the answer is there to read.
  const page = await visit(t, { at: "#evidence", motion: "reduce" });
  const input = page.locator("#eve-in");
  await input.fill("status");
  await input.press("Enter");
  await expect(page.locator("[data-eve-log]")).toContainText(
    `${status.containers.running} of ${status.containers.documented} containers running`,
  );
  await input.fill("version");
  await input.press("Enter");
  await expect(page.locator("[data-eve-log]")).toContainText("V46 Defiant");
  // Both names for the limits print each withheld item with the reason the record gives for it.
  const firstReason = Object.values(status.withheldReasons)[0];
  for (const cmd of ["limits", "withheld"]) {
    const before = await page.locator("[data-eve-log]").textContent();
    await input.fill(cmd);
    await input.press("Enter");
    await expect
      .poll(async () => (await page.locator("[data-eve-log]").textContent()).slice(before.length))
      .toContain(`: ${firstReason}`);
  }
  // open prints every line the record opens, in the record's own words, and backups never contradicts one.
  const opened = openedList(status);
  for (const cmd of ["open", "opened"]) {
    const before = await page.locator("[data-eve-log]").textContent();
    await input.fill(cmd);
    await input.press("Enter");
    const said = () =>
      page
        .locator("[data-eve-log]")
        .textContent()
        .then((text) => text.slice(before.length));
    if (!opened.length) await expect.poll(said).toContain("Nothing is open on this record.");
    for (const { label, said: sentence } of opened) await expect.poll(said).toContain(`· ${label}: ${sentence}`);
  }
  const restore = opened.find(({ key }) => key === "backup.restoredFiles");
  const before = await page.locator("[data-eve-log]").textContent();
  await page.locator('[data-eve-cmd="backups"]').click();
  const answer = () =>
    page
      .locator("[data-eve-log]")
      .textContent()
      .then((text) => text.slice(before.length));
  await expect.poll(answer).toContain(restore ? restore.said : "No new restore rehearsal was run");
  if (restore) assert.doesNotMatch(await answer(), /No new restore rehearsal/);
});

test("an opened line shows its value at rest and opens on what it does not prove", async (t) => {
  const opened = openedList(status);
  if (!opened.length) return t.skip("this record opens no line");
  for (const [width, height, mobile] of [
    [1440, 900, false],
    [390, 844, true],
  ]) {
    const page = await visit(t, { width, height, mobile, at: "#evidence", motion: "reduce" });
    const lines = page.locator(".wall-open .seals.opened > li > details");
    await expect(lines).toHaveCount(opened.length);
    for (const [i, { label, short, said }] of opened.entries()) {
      const line = lines.nth(i);
      await line.scrollIntoViewIfNeeded();
      // The value is on the page before anything is pressed, and nothing in the row is cut off.
      await expect(line.locator("summary b")).toBeVisible();
      await expect(line.locator("summary b")).toHaveText(short);
      await expect(line.locator("summary strong")).toHaveText(label);
      assert.equal(
        await line.locator("summary").evaluate((row) => {
          const box = row.getBoundingClientRect();
          return [...row.children].every((part) => {
            const r = part.getBoundingClientRect();
            return r.width === 0 || (r.left >= box.left - 1 && r.right <= box.right + 1);
          });
        }),
        true,
        `${label} keeps every part of its row inside the row at ${width} wide`,
      );
      await expect(line.locator("p")).toBeHidden();
      await line.locator("summary").press("Enter");
      await expect(line.locator("p")).toBeVisible();
      await expect(line.locator("p")).toHaveText(said);
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      0,
      `nothing scrolls sideways at ${width} wide`,
    );
  }
});

test("reduced motion holds the sky still and keeps every control working", async (t) => {
  const page = await visit(t, { motion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await page.locator(".drive [data-improb]").click();
  await expect(page.locator("html")).not.toHaveClass(/improbable/);
  await expect(page.locator("[data-toast]")).toContainText("motion paused");
  await page.locator('a[href="#helm"]').first().click();
  await expect.poll(() => new URL(page.url()).hash).toBe("#helm");
});

test("with motion off the sky stands at the still of the station on the screen", async (t) => {
  // There is no flight with motion off, but the page still scrolls. The sky used to hold the arrival's frame for the
  // whole page, with its gate behind every later station and its labels printed over their words.
  const page = await visit(t, { motion: "reduce" });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const stand = () =>
    page.evaluate(() => ({
      p: /** @type {any} */ (window).__cashio.state.p,
      labels: [...document.querySelectorAll("#anchors .anchor.on, .anchor.press.on")].map(
        (el) => /** @type {HTMLElement} */ (el).dataset.a,
      ),
    }));
  await expect.poll(async () => (await stand()).labels).toContain("heart");
  for (const [id, at] of [
    ["workshop", 3],
    ["doug", 6],
  ]) {
    await page.evaluate((id) => scrollTo({ top: document.getElementById(id).offsetTop, behavior: "instant" }), id);
    await expect.poll(async () => (await stand()).p, `the sky cuts to the still at ${id}`).toBe(at);
    // The arrival's labels belong to the arrival's still: the heart's label and the bays' are gone here.
    const { labels } = await stand();
    assert.ok(!labels.includes("heart") && !labels.includes("bays-hero"), `labels at ${id}: ${labels}`);
  }
  // The heart's button left with its label, so it is out of the tab order as well.
  await expect(page.locator('button.anchor.press[data-a="heart"]')).not.toHaveClass(/\bon\b/);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(async () => (await stand()).p).toBe(0);
  await expect.poll(async () => (await stand()).labels).toContain("heart");
});

test("no size scrolls sideways, and the page meets WCAG 2.2 AA at rest on a desk and a phone", async (t) => {
  for (const [width, height, mobile] of [
    [320, 568, true],
    [390, 844, true],
    [834, 1112, false],
    [1440, 900, false],
    [3822, 1600, false],
  ]) {
    const page = await visit(t, { width, height, mobile, motion: "reduce" });
    await page.waitForTimeout(400);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 0, `${width}px scrolls sideways by ${wide}px`);
    if (width === 390 || width === 1440) {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      assert.deepEqual(
        result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
        [],
        `${width}px`,
      );
    }
  }
});

test("the front door and the rooms use the same Cashio brand colors", async (t) => {
  const page = await visit(t, { width: 390, height: 844, mobile: true, motion: "reduce" });
  const readPalette = (room) => {
    const styles = getComputedStyle(document.documentElement);
    const prefix = room ? "--v45-" : "--";
    return ["platinum", "pearl", "blue", "red"].map((name) => styles.getPropertyValue(prefix + name).trim());
  };
  const palette = ["#e2e6ee", "#f5f5f7", "#3578ff", "#ff3d55"];
  assert.deepEqual(await page.evaluate(readPalette, false), palette);

  for (const room of ["starship", "principles", "studios", "heritage"]) {
    await page.goto(new URL(`/rooms/${room}/`, url).href, { waitUntil: "load" });
    assert.deepEqual(await page.evaluate(readPalette, true), palette, room);
  }
});

test("a scroll reads no layout inside its frames and leaves the root's style alone", async (t) => {
  const page = await visit(t);
  await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  const seen = await page.evaluate(async () => {
    const count = { rect: 0, bubble: 0, height: 0 };
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      // Bit looks where his line would stand on a timer of his own, outside the frames, so he is counted by the clock.
      if (this.classList.contains("bit-say")) count.bubble++;
      else count.rect++;
      return rect.call(this);
    };
    const height = Object.getOwnPropertyDescriptor(Element.prototype, "scrollHeight");
    Object.defineProperty(Element.prototype, "scrollHeight", {
      ...height,
      get() {
        // The page's own height is the read that used to happen every frame; E.V.E.'s log may still follow its last line.
        if (this === document.documentElement) count.height++;
        return height.get.call(this);
      },
    });
    const end = height.get.call(document.documentElement) - innerHeight;
    const from = performance.now();
    let frames = 0;
    await new Promise((done) => {
      const step = () => {
        frames++;
        scrollTo({ top: (end * frames) / 90, behavior: "instant" });
        if (frames < 90) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    await new Promise((r) => setTimeout(r, 400));
    const ms = performance.now() - from;
    const own = (selector, name) => document.querySelector(selector).style.getPropertyValue(name);
    return {
      frames,
      ms,
      ...count,
      root: ["--p", "--rail", "--veil"].map((name) => document.documentElement.style.getPropertyValue(name)).join(""),
      bar: Number(own(".progress", "--p")),
      ship: Number(own(".rail .ship", "--rail")),
    };
  });
  // Until 45.7 every frame read Bit's place and the page's height, one of each per frame: 90 of each in this scroll.
  // On a wide screen each read cost more than the frame. A few reads between frames, when the page is measured, are fine.
  assert.ok(seen.rect < seen.frames / 10, `${seen.rect} rectangle reads in ${seen.frames} frames`);
  assert.ok(seen.bubble <= seen.ms / 280 + 2, `${seen.bubble} looks at Bit's line in ${Math.round(seen.ms)} ms`);
  assert.ok(seen.height < seen.frames / 4, `${seen.height} page height reads in ${seen.frames} frames`);
  assert.equal(seen.root, "", "nothing that changes per frame is written on the root");
  assert.ok(seen.bar > 0.9, `the progress bar followed the scroll to ${seen.bar}`);
  assert.ok(seen.ship > 5, `the rail's ship followed the scroll to ${seen.ship}`);
});

test("the page is measured again when it grows outside main, on a desk and on a phone", async (t) => {
  for (const view of [{}, { width: 390, height: 844, mobile: true }]) {
    const page = await visit(t, view);
    await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
    const seen = await page.evaluate(async () => {
      const frames = (n) =>
        new Promise((done) => {
          const step = () => (--n > 0 ? requestAnimationFrame(step) : done(null));
          requestAnimationFrame(step);
        });
      // The footer sits outside main. Until 45.7 the page's height was read every frame, so growth here was always seen.
      const block = document.createElement("div");
      block.style.height = "4000px";
      document.querySelector("footer").append(block);
      await frames(4);
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollTo({ top: Math.round(max / 2), behavior: "instant" });
      await new Promise((r) => setTimeout(r, 400));
      return {
        bar: Number(document.querySelector(".progress").style.getPropertyValue("--p")),
        at: scrollY / max,
        fine: matchMedia("(pointer: fine)").matches,
      };
    });
    assert.equal(
      seen.fine,
      !view.mobile,
      "the phone view has a coarse pointer, so no fine pointer path can cover for it",
    );
    assert.ok(
      Math.abs(seen.bar - seen.at) < 0.01,
      `half way down the taller page the bar reads ${seen.bar}, the page is at ${seen.at} (${view.mobile ? "phone" : "desk"})`,
    );
  }
});
test("the sky keeps out from behind the words: no world shows behind a heading, a panel or the bridge", async (t) => {
  // At laptop width the worlds lie dead ahead of the screening room and used to show through its headline. On a wide
  // screen two of them used to sit half hidden behind the bridge at the last station.
  for (const [view, station, home] of [
    [{ width: 1440, height: 900 }, "cinema", 0],
    // The hangar takes the deck in V46, so one world stands in the open beside the heading and the rest step back.
    [{ width: 1440, height: 900 }, "worlds", 1],
    [{ width: 2600, height: 1090 }, "doug", 0],
  ]) {
    const page = await visit(t, view);
    await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
    await page.evaluate((id) => scrollTo({ top: document.getElementById(id).offsetTop, behavior: "instant" }), station);
    // The flight has to land before the sky is judged: on the way there the worlds are out of view.
    await page.waitForFunction(
      (id) => {
        const { state } = /** @type {any} */ (window).__cashio;
        return (
          Math.abs(state.p - [...document.querySelectorAll("main .station")].findIndex((el) => el.id === id)) < 0.01
        );
      },
      station,
      { timeout: 20000 },
    );
    const look = () =>
      page.evaluate(() => {
        const bridge = document.getElementById("bridge").getBoundingClientRect();
        const panels = [...document.querySelectorAll("main h2, main .st-lede, main .hull")]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 1 && r.bottom > 0 && r.top < innerHeight);
        return /** @type {any} */ (window).__cashio
          .sky()
          .cover()
          .map((c) => ({
            ...c,
            hidden:
              c.x !== null &&
              ((bridge.width > 0 && c.x > bridge.left) ||
                panels.some((r) => c.x > r.left && c.x < r.right && c.y > r.top && c.y < r.bottom)),
          }));
      });
    let seen = await look();
    for (let n = 0; n < 40 && seen.some((c) => c.hidden && c.show > 0.2); n++) {
      await page.waitForTimeout(300);
      seen = await look();
    }
    for (const c of seen)
      assert.ok(
        !c.hidden || c.show < 0.2,
        `at ${station}, ${view.width} wide, ${c.id} shows ${c.show} behind the page`,
      );
    if (home)
      assert.equal(
        seen.filter((c) => c.show > 0.9 && c.x !== null).length,
        home,
        `at ${station} the world beside the heading stands in the open`,
      );
  }
});
test("on a phone a station's model rides in its window of sky, and its labels stay inside that window", async (t) => {
  // The page is one column on a phone, and each station opens with a window of sky for its model. The model used to
  // wait at the top of the screen, behind the last cards of the station before, while its window came up empty.
  const page = await visit(t, { width: 390, height: 844, mobile: true });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const look = (f) =>
    page.evaluate(async (f) => {
      const el = /** @type {HTMLElement} */ (document.getElementById("workshop"));
      scrollTo({ top: el.offsetTop - f * innerHeight, behavior: "instant" });
      const read = () =>
        [...document.querySelectorAll(".anchor.on")].map((a) => Math.round(a.getBoundingClientRect().top)).join();
      let was = "";
      for (let n = 0; n < 40; n++) {
        await new Promise((r) => setTimeout(r, 250));
        const now = read();
        if (now === was && n > 3) break;
        was = now;
      }
      const top = el.getBoundingClientRect().top;
      return {
        top,
        tall: innerHeight,
        labels: [...document.querySelectorAll(".anchor.on")].map((a) => {
          const r = a.getBoundingClientRect();
          return { name: (a.textContent || "").trim().slice(0, 12), y: r.top + r.height / 2 };
        }),
      };
    }, f);
  const rest = await look(0);
  assert.ok(rest.labels.length >= 3, "at the Workshop the servers are labelled");
  const zeusAtRest = rest.labels.find((l) => l.name.startsWith("Zeus"));
  for (const f of [0.6, 0.45, 0.3, 0.15, -0.2, -0.45]) {
    const seen = await look(f);
    for (const l of seen.labels) {
      assert.ok(
        l.y >= seen.top && l.y <= seen.top + seen.tall * 0.4,
        `with the Workshop ${f} of a screen down, ${l.name} sits at ${Math.round(l.y)}, outside the window that starts at ${Math.round(seen.top)}`,
      );
    }
    if (f > 0 && f <= 0.45) {
      const zeus = seen.labels.find((l) => l.name.startsWith("Zeus"));
      assert.ok(zeus, `with the Workshop ${f} of a screen down its model is already in the window`);
      assert.ok(
        Math.abs(zeus.y - seen.top - (zeusAtRest.y - rest.top)) < 48,
        `the model rides with the window: Zeus is ${Math.round(zeus.y - seen.top)} below the edge, ${Math.round(zeusAtRest.y - rest.top)} at rest`,
      );
    }
  }
  // Four worlds and the far gate stand in the tall window at Worlds, clear of its heading, on a phone and a tablet. At
  // the screening room, where they are the view ahead, only the ones that clear the heading show.
  for (const view of [
    { width: 390, height: 844, mobile: true },
    { width: 834, height: 1112, mobile: true },
  ]) {
    const tab = view.width === 390 ? page : await visit(t, view);
    await expect(tab.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
    for (const [station, index, all] of [
      ["worlds", 2, 5],
      ["cinema", 1, 0],
    ]) {
      await tab.evaluate(
        (id) => scrollTo({ top: document.getElementById(id).offsetTop, behavior: "instant" }),
        station,
      );
      await tab.waitForFunction((i) => Math.abs(/** @type {any} */ (window).__cashio.state.p - i) < 0.01, index, {
        timeout: 20000,
      });
      await tab.waitForTimeout(1500);
      const seen = await tab.evaluate((id) => {
        const head = /** @type {HTMLElement} */ (document.querySelector(`#${id} .st-head`)).getBoundingClientRect();
        return {
          head: head.top,
          worlds: /** @type {any} */ (window).__cashio
            .sky()
            .cover()
            .filter((c) => c.x !== null && c.show > 0.5),
        };
      }, station);
      for (const c of seen.worlds)
        assert.ok(
          c.y + c.r * 0.7 < seen.head,
          `${view.width} wide at ${station}: ${c.id} reaches ${Math.round(c.y + c.r)}, the heading starts at ${Math.round(seen.head)}`,
        );
      if (all) assert.equal(seen.worlds.length, all, `${view.width} wide: every world and the far gate show at Worlds`);
    }
  }
  // On the way out of the first screen the gate's labels give way to the headline as it comes up.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  for (const y of [0, 120, 240, 360]) {
    const clash = await page.evaluate(async (y) => {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 1200));
      const hero = /** @type {HTMLElement} */ (document.querySelector(".hero")).getBoundingClientRect();
      return [...document.querySelectorAll(".anchor.on, [data-marks].on p")]
        .map((a) => a.getBoundingClientRect())
        .filter((r) => r.height > 0 && r.bottom > hero.top + 1 && r.top < hero.bottom)
        .map((r) => Math.round(r.top));
    }, y);
    assert.deepEqual(clash, [], `${y} pixels down the first screen no label lies over the headline`);
  }
});
test("Bit keeps his corner at laptop widths: the page's column ends before he begins", async (t) => {
  for (const view of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 1100, height: 800 },
  ]) {
    const page = await visit(t, view);
    await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
    const seen = await page.evaluate(() => {
      const bit = /** @type {HTMLElement} */ (document.querySelector(".bit")).getBoundingClientRect();
      const edges = [...document.querySelectorAll("main .frame, footer .frame")].map((el) =>
        el.getBoundingClientRect(),
      );
      return {
        bit: bit.left,
        right: Math.max(...edges.map((r) => r.right)),
        lefts: [...new Set(edges.map((r) => Math.round(r.left)))],
      };
    });
    assert.ok(
      seen.right <= seen.bit - 6,
      `${view.width} wide: the column ends at ${seen.right}, Bit begins at ${seen.bit}`,
    );
    assert.equal(seen.lefts.length, 1, `${view.width} wide: the stations and the footer share one left edge`);
  }
});
test("on a wide screen the flight plan is the one list of stations", async (t) => {
  const page = await visit(t, { width: 2600, height: 1090 });
  await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  await expect(page.locator("#bridge [data-plan] a")).toHaveCount(7);
  await expect(page.locator("#bridge")).toBeVisible();
  await expect(page.locator("nav.rail")).toBeHidden();
  const desk = await visit(t, { width: 1440, height: 900 });
  await expect(desk.locator("nav.rail")).toBeVisible();
});
test("in flight on a wide screen every world is all but gone before it reaches the bridge", async (t) => {
  // A world reaches the bridge faster than it can fade, so the sky looks a short way down the flight path, and a
  // world out of view waits unseen so it cannot appear over the bridge on the way back. Each flight is played here
  // by hand, a frame at a time at sixty frames a second, with the duration and the easing a station link uses, so a
  // slow machine and a fast one see the same flight.
  const page = await visit(t, { width: 2048, height: 900, motion: "reduce" });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  // Worlds to the workshop, the way back, and a long jump from Worlds to the last station.
  for (const [from, to] of [
    [2, 3],
    [3, 2],
    [2, 6],
  ]) {
    const flown = await page.evaluate(
      ([from, to]) => {
        const { state, sky: getSky } = /** @type {any} */ (window).__cashio;
        const sky = getSky();
        const bridge = document.getElementById("bridge").getBoundingClientRect().left;
        scrollTo({ top: document.querySelectorAll("main .station")[from].offsetTop, behavior: "instant" });
        state.y = scrollY;
        state.p = from;
        sky.dirty();
        sky.update(0, false);
        const frames = Math.round(1.5 * 60);
        /** @type {Record<string, number>} */
        const most = {};
        let crossed = 0;
        for (let i = 1; i <= frames; i++) {
          state.p = from + (to - from) * Math.min(1, 1.001 - Math.pow(2, (-10 * i) / frames));
          sky.dirty();
          sky.update(1 / 60, true);
          for (const world of sky.cover()) {
            if (world.id === "fargate" || world.x == null) continue;
            // 2.35 radii is how far the ringed world's rings run past its body.
            const reach = (world.id === "studios" ? 2.35 : 1) * world.r;
            const over =
              world.x + reach > bridge &&
              world.x - reach < innerWidth &&
              world.y + world.r > 0 &&
              world.y - world.r < innerHeight;
            if (!over) continue;
            crossed += 1;
            most[world.id] = Math.max(most[world.id] || 0, world.show);
          }
        }
        // Reading the picture back waits for every frame to be drawn, so none is left for the next test to wait on.
        /** @type {HTMLCanvasElement} */ (document.getElementById("gl")).toDataURL();
        return { crossed, most };
      },
      [from, to],
    );
    assert.ok(flown.crossed > 0, `the flight from ${from} to ${to} carries worlds across the bridge`);
    for (const [id, show] of Object.entries(flown.most))
      assert.ok(show < 0.1, `from ${from} to ${to} the ${id} world was ${show} visible over the bridge at most`);
  }
});

test("the ring answers the keyboard: the heart can be pressed, and every light can be read in turn", async (t) => {
  const page = await visit(t);
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const heart = page.locator('button[data-a="heart"]');
  await expect(heart).toBeVisible({ timeout: 15000 });
  await heart.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveClass(/improbable/);
  await expect(page.locator("html")).not.toHaveClass(/improbable/, { timeout: 15000 });
  // Away from the gate the label is gone, and so is its place in the tab order.
  await page.evaluate(() =>
    scrollTo({ top: /** @type {HTMLElement} */ (document.getElementById("evidence")).offsetTop, behavior: "instant" }),
  );
  await expect(heart).toBeHidden({ timeout: 15000 });
  // The flight has to land at the ring before a light can flare where it is named.
  await page.waitForFunction(() => Math.abs(/** @type {any} */ (window).__cashio.state.p - 5) < 0.01, null, {
    timeout: 20000,
  });
  const name = page.locator("[data-light-name]");
  await expect(page.locator("[data-light-card]")).toBeVisible();
  await page.locator('[data-light-step="1"]').focus();
  await page.keyboard.press("ArrowRight");
  await expect(name).toHaveText(`Bay 01 of ${status.containers.documented} · container running`);
  await page.keyboard.press("ArrowRight");
  await expect(name).toHaveText(
    new RegExp(`^Bay 02 of ${status.containers.documented} · container (running|stopped)$`),
  );
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(name).toHaveText(
    new RegExp(`^Bay ${status.containers.documented} of ${status.containers.documented} · `),
  );
  // The light it names flares on the ring and carries the same words.
  await expect(page.locator("[data-light-tag]")).toHaveClass(/\bon\b/);
  await expect(page.locator("[data-light-tag]")).toHaveText(await name.innerText(), { ignoreCase: true });
  const dark = page.locator("[data-light-dark]");
  if (status.containers.running < status.containers.documented) {
    await dark.click();
    await expect(name).toHaveText(new RegExp(`^Bay \\d\\d of ${status.containers.documented} · container stopped$`));
    // The story belongs to one dated record. While it is on the page it is shown and said in its own words; without
    // one the card says the plain state.
    const story = page.locator("[data-light-story]");
    if (await story.count()) {
      await expect(story).toBeVisible();
      await expect(page.locator("[data-light-say]")).toHaveText(
        ((await story.textContent()) || "").replace(/\s+/g, " ").trim(),
      );
    } else await expect(page.locator("[data-light-about]")).toHaveText("Stopped when the record was taken.");
    // The card reads the record and the ring draws it: they name the same dark slot.
    const slot = Number((await name.innerText()).slice(4, 6)) - 1;
    const onRing = await page.evaluate(() => /** @type {any} */ (window).__cashio.sky().darkLights("bays"));
    assert.ok(onRing.includes(slot), "the card and the ring agree on which bay is dark");
  } else await expect(dark).toBeHidden();
  // Choosing another count turns the card to that set.
  await page.locator('.tile[data-find="hatches"]').click();
  await expect(name).toHaveText(new RegExp(`^Hatch 01 of ${status.virtualMachines.documented} · virtual machine `));
  await expect(page.locator("[data-light-story]")).toBeHidden();
});
test("a record with no story for its dark bay still lets every light be read", async (t) => {
  // The story belongs to one dated record, and the record refresh takes it off the page when the record changes. The
  // card used to assume it was there. Here it is taken out before the page's own scripts run, as a refresh leaves it.
  const page = await visit(t, {
    motion: "reduce",
    init: () =>
      document.addEventListener("readystatechange", () => {
        if (document.readyState === "interactive") document.querySelector("[data-light-story]")?.remove();
      }),
  });
  await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  await expect(page.locator("[data-light-story]")).toHaveCount(0);
  const name = page.locator("[data-light-name]");
  await page.locator('[data-light-step="1"]').focus();
  for (let i = 1; i <= status.containers.documented; i++) {
    await page.keyboard.press("ArrowRight");
    await expect(name).toHaveText(
      new RegExp(
        `^Bay ${String(i).padStart(2, "0")} of ${status.containers.documented} · container (running|stopped)$`,
      ),
    );
  }
  if (status.containers.stopped > 0) {
    await page.locator("[data-light-dark]").click();
    await expect(name).toHaveText(/· container stopped$/);
    // With no story to tell, the card says the plain state, and says nothing more aloud.
    await expect(page.locator("[data-light-about]")).toHaveText("Stopped when the record was taken.");
    await expect(page.locator("[data-light-say]")).toHaveText("");
  }
});

test("the lights can be read with no sky at all: the card is the record's, not the picture's", async (t) => {
  // Without WebGL the still picture stands in for the sky. What each light is must still be there to read.
  const page = await visit(t, {
    init: () => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = /** @type {any} */ (
        function (kind, ...rest) {
          return /^webgl/.test(kind) ? null : get.call(this, kind, ...rest);
        }
      );
    },
  });
  await expect(page.locator("#stage")).toHaveClass(/is-static/, { timeout: 30000 });
  assert.equal(await page.evaluate(() => /** @type {any} */ (window).__cashio.sky()), null);
  const name = page.locator("[data-light-name]");
  await expect(page.locator("[data-light-card]")).toBeVisible();
  await page.locator('[data-light-step="1"]').focus();
  // Every bay in turn: the card says as many stopped as the record does.
  let stopped = 0;
  for (let i = 1; i <= status.containers.documented; i++) {
    await page.keyboard.press("ArrowRight");
    await expect(name).toHaveText(
      new RegExp(
        `^Bay ${String(i).padStart(2, "0")} of ${status.containers.documented} · container (running|stopped)$`,
      ),
    );
    // textContent, not innerText: the card is set in capitals by its style, and innerText would follow the style.
    if (((await name.textContent()) || "").trim().endsWith("stopped")) stopped += 1;
  }
  assert.equal(stopped, status.containers.stopped);
  // There is no ring to point at, so no tag points.
  await expect(page.locator("[data-light-tag]")).not.toHaveClass(/\bon\b/);
  const dark = page.locator("[data-light-dark]");
  if (status.containers.stopped) {
    await dark.click();
    await expect(name).toHaveText(/container stopped$/);
    // The story belongs to one dated record. While it is on the page it is shown and said in its own words; without
    // one the card says the plain state.
    const story = page.locator("[data-light-story]");
    if (await story.count()) {
      await expect(story).toBeVisible();
      await expect(page.locator("[data-light-say]")).toHaveText(
        ((await story.textContent()) || "").replace(/\s+/g, " ").trim(),
      );
    } else await expect(page.locator("[data-light-about]")).toHaveText("Stopped when the record was taken.");
  } else await expect(dark).toBeHidden();
  await page.locator('.tile[data-find="beacons"]').click();
  await expect(name).toHaveText(new RegExp(`^Beacon 01 of ${status.backup.latestChecked} · snapshot `));
});

test("Skip to content moves the keyboard into the page, and a switch answers a tap anywhere on its row", async (t) => {
  const page = await visit(t);
  await page.keyboard.press("Tab");
  await expect(page.locator("a.skip")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
  await page.keyboard.press("Tab");
  assert.ok(
    await page.evaluate(() => !!document.activeElement?.closest("main")),
    "the next Tab is inside the page's content, not back in the header",
  );
  // A station link is a link within the page too: the keyboard goes where the page goes.
  await page.locator('.hud nav a[href="#helm"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#helm")).toBeFocused();
  await page.keyboard.press("Tab");
  assert.ok(
    await page.evaluate(() => !!document.activeElement?.closest("#helm")),
    "after a station link the next Tab is inside that station",
  );
  // The switches at the Helm are small pills inside a tall row. The row is the target.
  const phone = await visit(t, { width: 390, height: 844, mobile: true });
  // On a phone the stations are a sheet. Choosing one closes the sheet and takes the keyboard to the station.
  await phone.locator("[data-open-stations]").click();
  await phone.locator('#stations a[href="#evidence"]').click();
  await expect(phone.locator("#stations")).toBeHidden();
  await expect(phone.locator("#evidence")).toBeFocused();
  for (const [switchRow, input] of [
    ["#helm label.sw", "#in-private"],
    [".show-ship label.sw", "[data-bay-private]"],
  ]) {
    const row = phone.locator(switchRow).first();
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    assert.ok(box && box.height >= 44 && box.width >= 44, `${switchRow} is at least 44 px each way`);
    await phone.touchscreen.tap(box.x + box.width - 10, box.y + box.height / 2);
    await expect(phone.locator(input)).toBeChecked();
  }
});

test("sound is offered once, at the first touch of the gate, and the answer is kept", async (t) => {
  // A point on the hoop that is not a light and not the heart: a click there is a knock.
  const hoop = (page) =>
    page.evaluate(() => {
      const sky = /** @type {any} */ (window).__cashio.sky();
      for (let y = 120; y < innerHeight - 120; y += 14)
        for (let x = innerWidth - 40; x > innerWidth * 0.5; x -= 14) {
          const el = document.elementFromPoint(x, y);
          if (el && el.closest("a,button,input,label,summary,video,dialog,.hull,.hud,#bridge")) continue;
          if (sky.pick(x, y) === null || sky.pickHeart(x, y) || sky.pickLight(x, y)) continue;
          sky.clearLight();
          return [x, y];
        }
      return null;
    });
  const page = await visit(t);
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  await expect(page.locator('button[data-a="heart"]')).toBeVisible({ timeout: 15000 });
  const ask = page.locator("[data-sound-ask]");
  await expect(ask).toBeHidden();
  const at = await hoop(page);
  assert.ok(at, "the hoop is on the screen");
  await page.mouse.click(at[0], at[1]);
  await expect(ask).toBeVisible();
  await expect(page.locator("[data-sound-q]")).toContainText("Want to hear it?");
  await page.locator("[data-sound-no]").click();
  await expect(ask).toBeHidden();
  assert.equal(await page.locator("[data-sound]").first().getAttribute("aria-pressed"), "false");
  // Asked once: another knock, and another visit, do not ask again.
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(400);
  await expect(ask).toBeHidden();
  await page.reload({ waitUntil: "load" });
  await expect(page.locator('button[data-a="heart"]')).toBeVisible({ timeout: 30000 });
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(400);
  await expect(ask).toBeHidden();
  // A yes turns the sound on, and the header switch says so.
  const fresh = await visit(t);
  await expect(fresh.locator('button[data-a="heart"]')).toBeVisible({ timeout: 30000 });
  const there = await hoop(fresh);
  await fresh.mouse.click(there[0], there[1]);
  await fresh.locator("[data-sound-yes]").click();
  await expect(fresh.locator("[data-sound]").first()).toHaveAttribute("aria-pressed", "true", { timeout: 15000 });
  await expect(fresh.locator("[data-sound-ask]")).toBeHidden();
});
test("Bit's question at the gate never stands on Bit or on the bridge", async (t) => {
  for (const [width, height] of [
    [1440, 900],
    [2560, 1440],
    [3440, 1440],
  ]) {
    const page = await visit(t, { width, height, motion: "reduce" });
    await expect(page.locator("body")).toHaveAttribute("data-here", "arrival");
    const met = await page.evaluate(() => {
      const ask = document.querySelector("[data-sound-ask]");
      document.querySelector("[data-sound-q]").textContent = "Fireworks are better with the bang. Want to hear them?";
      ask.hidden = false;
      const a = ask.getBoundingClientRect();
      const over = (sel) => {
        const b = document.querySelector(sel).getBoundingClientRect();
        return b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      };
      return { bit: over(".bit"), bridge: over("#bridge"), inside: a.top >= 0 && a.bottom <= innerHeight };
    });
    assert.deepEqual(met, { bit: false, bridge: false, inside: true }, `at ${width} wide`);
  }
});

test("a request can be sent on its round trip through the workshop, shown with motion and told without", async (t) => {
  const page = await visit(t, { at: "#workshop" });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const says = page.locator("[data-send-says]"),
    status = page.locator("[data-send-status]"),
    send = page.locator("[data-send]");
  await expect(says).toHaveText("An illustration of the design. Nothing leaves your browser.");
  // The trip's stages last about a second each, the host's turn half a second and the choosing a quarter. They are
  // written down as they happen, not polled for: a poll can fall either side of a stage, and on the release runner one
  // did. One long frame can also pass two stages at once, so every change is read, not only the last of the frame.
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    const trip = (w.__trip = { said: [], busy: false, shown: false, inSky: false });
    const says = document.querySelector("[data-send-says]"),
      host = document.querySelector('.diagram [data-host="zeus"]'),
      packet = document.querySelector("[data-send-pk]");
    new MutationObserver((changes) => {
      for (const change of changes) for (const line of change.addedNodes) trip.said.push(line.textContent);
      if (w.__cashio.state.send > 0) trip.inSky = true;
    }).observe(says, { childList: true, characterData: true, subtree: true });
    new MutationObserver((changes) => {
      const was = changes.some((change) => /\bbusy\b/.test(change.oldValue || ""));
      if (was || host.classList.contains("busy")) trip.busy = true;
    }).observe(host, { attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    new MutationObserver(() => {
      if (packet.classList.contains("on")) trip.shown = true;
    }).observe(packet, { attributes: true, attributeFilter: ["class"] });
  });
  await send.click();
  await expect(status).toHaveText("Request sent to Hermes, placed on Zeus, and back with you for review.", {
    timeout: 30000,
  });
  const trip = await page.evaluate(() => /** @type {any} */ (window).__trip);
  assert.deepEqual(trip.said, [
    "Request sent. It is on its way to Hermes.",
    "Hermes is choosing a host.",
    "Hermes placed it on Zeus.",
    "Zeus is doing the work.",
    "Done. The result is on its way back to you.",
    "Back with you for review. A person decides what happens next.",
  ]);
  assert.ok(trip.shown, "the packet showed on the wires");
  assert.ok(trip.busy, "the host lit up while it did the work");
  assert.ok(trip.inSky, "the sky carried the same request");
  await expect(page.locator("[data-send-pk]")).not.toHaveClass(/\bon\b/);
  assert.equal(await page.evaluate(() => /** @type {any} */ (window).__cashio.state.send), 0);
  // The next one lands on the other host, on a page that stalls for over half a second at a time: no stage goes untold.
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__trip.said.length = 0;
    w.__stall = setInterval(() => {
      const until = performance.now() + 600;
      while (performance.now() < until);
    }, 650);
  });
  await send.click();
  await expect(status).toHaveText("Request sent to Hermes, placed on Apollo, and back with you for review.", {
    timeout: 30000,
  });
  const slow = await page.evaluate(() => {
    clearInterval(/** @type {any} */ (window).__stall);
    return /** @type {any} */ (window).__trip.said;
  });
  assert.deepEqual(
    slow,
    trip.said.map((line) => line.replace("Zeus", "Apollo")),
    "a slow page tells the same story",
  );
  // With motion off the trip is told at once, and nothing moves.
  const still = await visit(t, { at: "#workshop", motion: "reduce" });
  await still.locator("[data-send]").click();
  await expect(still.locator("[data-send-status]")).toHaveText(
    "Request sent to Hermes, placed on Zeus, and back with you for review.",
  );
  await expect(still.locator("[data-send-says]")).toContainText("told, not shown");
  await expect(still.locator("[data-send-pk]")).not.toHaveClass(/\bon\b/);
});
test("the sky reports its sharpness, and on a phone it rests between windows", async (t) => {
  // The step down itself keeps time in pace.js and is tested there, without a browser. Here: the sky is wired to it.
  const page = await visit(t);
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const sharp = await page.evaluate(() => /** @type {any} */ (window).__cashio.sky().sharpness());
  assert.ok(sharp > 0 && sharp <= 2, `the sky is drawn at ${sharp}`);

  // On a phone the sky is drawn while a station's window is on the screen and rests when none is.
  const phone = await visit(t, { width: 390, height: 844, mobile: true });
  await expect(phone.locator("#stage")).toHaveClass(/is-live/, { timeout: 30000 });
  const resting = () => phone.evaluate(() => /** @type {any} */ (window).__cashio.sky().resting());
  assert.equal(await resting(), false, "the first screen is all window");
  await phone.evaluate(() => {
    const el = /** @type {HTMLElement} */ (document.getElementById("workshop"));
    scrollTo({ top: el.offsetTop + innerHeight * 0.9, behavior: "instant" });
  });
  await expect.poll(resting, { timeout: 8000 }).toBe(true);
  assert.equal(await phone.locator(".anchor.on").count(), 0, "no label is left behind");
  await phone.evaluate(() =>
    scrollTo({ top: /** @type {HTMLElement} */ (document.getElementById("helm")).offsetTop, behavior: "instant" }),
  );
  await expect.poll(resting, { timeout: 8000 }).toBe(false);
});

// Deck the Hulls is temporary: docs/v45/deck-the-hulls.md says how it comes down, and these two tests and the calendar
// they share go with it.

test("the cloak hides the page and gives it back, and the way out has the keyboard", async (t) => {
  const page = await visit(t);
  await expect(page.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  await page.locator("[data-cloak]").first().click();
  await expect(page.locator("html")).toHaveClass(/\bcloaked\b/);
  await expect(page.locator("#decloak")).toBeFocused();
  assert.equal(
    await page.evaluate(() => document.querySelector("main").inert),
    true,
    "nothing hidden takes the keyboard",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/\bcloaked\b/);
  await expect(page.locator("#decloak")).toBeHidden();
  await expect(page.locator("[data-cloak]").first()).toBeFocused();
});

test("the starship keeps the full room's rules, and its tally adds up to twelve", async (t) => {
  const page = await visit(t);
  const card = page.locator(".show-ship");
  await card.scrollIntoViewIfNeeded();
  const count = async () => {
    const n = await card.locator("[data-n]").allTextContents();
    return Object.fromEntries(["local", "cloud", "held"].map((k, i) => [k, Number(n[i])]));
  };
  assert.deepEqual(await count(), { local: 6, cloud: 6, held: 0 });
  await card.locator("[data-bay-link]").click();
  const cut = await count();
  assert.equal(cut.cloud, 0, "nothing leaves on a cut line");
  assert.equal(cut.local + cut.cloud + cut.held, 12);
  await card.locator('input[value="cloud"]').check({ force: true });
  assert.deepEqual(
    await count(),
    { local: 0, cloud: 0, held: 12 },
    "cloud only with no cloud leaves everything waiting",
  );
});

test("the starship stops with the motion switch and starts again with it", async (t) => {
  const page = await visit(t);
  const card = page.locator(".show-ship");
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/\blive\b/, { timeout: 20000 });
  const canvas = card.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  // Count the frames the ship draws: every one of them clears or draws through this canvas's own context.
  await canvas.evaluate((c) => {
    const gl = c.getContext("webgl2");
    const draw = gl.drawElements;
    window.__drawn = 0;
    gl.drawElements = function (...args) {
      window.__drawn++;
      return draw.apply(this, args);
    };
  });
  const drawnIn = async (ms) => {
    const before = await page.evaluate(() => window.__drawn);
    await page.waitForTimeout(ms);
    return (await page.evaluate(() => window.__drawn)) - before;
  };
  const press = () => page.evaluate(() => document.querySelector("[data-motion-toggle]").click());
  await press();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await page.waitForTimeout(2500);
  assert.equal(await drawnIn(1500), 0, "paused, the ship holds still");
  await press();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  await expect.poll(() => drawnIn(1000), { timeout: 15000 }).toBeGreaterThan(0);
});

test("the Roadster turns from the keyboard, and E.V.E. knows whose ship the release is named for", async (t) => {
  const page = await visit(t);
  const view = page.locator("[data-spin-view]");
  await view.scrollIntoViewIfNeeded();
  await view.focus();
  const shot = () => view.evaluate((c) => c.getContext("2d").getImageData(0, 0, c.width, c.height).data.join().length);
  await page.waitForTimeout(1500);
  const before = await view.screenshot();
  for (let n = 0; n < 6; n++) await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(900);
  assert.ok(!before.equals(await view.screenshot()), "the car has turned");
  assert.ok((await shot()) > 0);
  const input = page.locator("#eve-in");
  await input.scrollIntoViewIfNeeded();
  await input.fill("defiant");
  await input.press("Enter");
  await expect(page.locator("[data-eve-log]")).toContainText("Deep Space Nine", { timeout: 40000 });
});

test("Bit does not talk over somebody who is reading, and speaks when there is open sky", async (t) => {
  const page = await visit(t, { at: "#worlds" });
  const bubble = page.locator("[data-bit-say]");
  // The station opens on its heading with open sky beside it, and he says his line there.
  await expect(bubble).toHaveClass(/\bon\b/, { timeout: 15000 });
  // A card comes under the line: he stops, and a new line waits for open sky.
  // The flight to the station may still be easing in, so the card is brought up until it stays.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const card = document.querySelector(".show-atlas");
          scrollTo({ top: card.getBoundingClientRect().top + scrollY - 40, behavior: "instant" });
          return document.querySelector("[data-bit-say]").classList.contains("on");
        }),
      { timeout: 4000, intervals: [200] },
    )
    .toBe(false);
  await page.locator("[data-doors]").evaluate((b) => b.click());
  await page.waitForTimeout(5000);
  assert.equal(await bubble.evaluate((b) => b.classList.contains("on")), false, "no line over a card");
});

test("the New Year: a greeting and a show in season, a switch that is kept, and nothing at all from Thu Jan 7, 2027", async (t) => {
  const page = await visit(t, { init: calendar(2027, 0, 1, 10) });
  await expect(page.locator("html")).toHaveClass(/\bnewyear\b/, { timeout: 30000 });
  const greeting = page.locator("#arrival .ny-go");
  await expect(greeting).toContainText("Happy New Year");
  // The first show runs by itself once the gate has arrived, and ends with the year written around the heart.
  await expect(page.locator("html")).toHaveClass(/\byear-up\b/, { timeout: 60000 });
  await expect(page.locator("[data-toast]")).toContainText("Happy New Year");
  await expect(page.locator("html")).not.toHaveClass(/\byear-up\b/, { timeout: 60000 });
  await page.locator("[data-bit-open]").click();
  const change = page.locator("[data-bit-panel] [data-newyear-toggle]");
  await expect(change).toHaveAttribute("aria-pressed", "true");
  await change.click();
  await expect(change).toHaveText("New Year: off");
  await expect(page.locator("html")).not.toHaveClass(/\bnewyear\b/);
  await expect(greeting).toBeHidden();
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("[data-newyear-toggle]").first()).toBeAttached({ timeout: 30000 });
  await expect(page.locator("html")).not.toHaveClass(/\bnewyear\b/);

  const later = await visit(t, { init: calendar(2027, 0, 7, 0, 1) });
  await expect(later.locator("#stage")).toHaveClass(/is-(live|static)/, { timeout: 30000 });
  await later.waitForTimeout(2500);
  assert.equal(await later.locator(".ny-go, [data-newyear-toggle]").count(), 0);
  assert.equal(
    await later.evaluate(() => performance.getEntriesByType("resource").filter((r) => /newyear-/.test(r.name)).length),
    0,
    "out of season the layer is never fetched",
  );
});

test("the New Year: the clock counts down to midnight and turns, and with motion reduced the greeting stays calm", async (t) => {
  const page = await visit(t, { init: calendar(2026, 11, 31, 23, 59, 35) });
  const greeting = page.locator("#arrival .ny-go");
  await expect(greeting).toContainText(/2027 in 0:00:\d\d/, { timeout: 25000 });
  await expect(greeting).toContainText("Happy New Year", { timeout: 60000 });
  const calm = await visit(t, { init: calendar(2027, 0, 1, 10), motion: "reduce" });
  const still = calm.locator("#arrival .ny-go");
  await expect(still).toContainText("Happy New Year", { timeout: 30000 });
  await still.click();
  await expect(calm.locator("[data-toast]")).toContainText("Motion is paused");
  await expect(calm.locator("html")).not.toHaveClass(/\byear-up\b/);
});

test("passing traffic: from Thu Jan 7, 2027 a ship can be hailed, recognized and counted, and the count is kept", async (t) => {
  const page = await visit(t, { init: calendar(2027, 0, 7, 9) });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 60000 });
  const hail = page.locator("#arrival .hail-go");
  await expect(hail).toContainText("Passing traffic", { timeout: 30000 });
  await hail.click();
  const mark = page.locator(".contact");
  await expect(mark).toHaveClass(/\bon\b/, { timeout: 60000 });
  await expect(mark.locator(".contact-who")).toBeHidden();
  // The button moves with the ship, so it is pressed from the keyboard, which is also how the focus is checked.
  await mark.locator(".contact-go").focus();
  await page.keyboard.press("Enter");
  await expect(mark.locator(".contact-who b")).toHaveText("Space Shuttle");
  await expect(hail).toContainText("1 of 12 spotted");
  await expect(hail).toBeFocused();
  assert.equal(await page.evaluate(() => localStorage.getItem("cashio-contacts")), "shuttle");
  await expect(mark).not.toHaveClass(/\bon\b/, { timeout: 90000 });
  await page.reload({ waitUntil: "load" });
  await expect(hail).toContainText("1 of 12 spotted", { timeout: 30000 });
  await page.locator("[data-bit-open]").click();
  await page.locator("[data-bit-panel] [data-traffic-toggle]").click();
  await expect(hail).toBeHidden();

  const calm = await visit(t, { init: calendar(2027, 0, 7, 9), motion: "reduce" });
  await calm.locator("#arrival .hail-go").click({ timeout: 30000 });
  await expect(calm.locator("[data-toast]")).toContainText("Motion is paused");
  await expect(calm.locator(".contact")).not.toHaveClass(/\bon\b/);
});

test("a first visit prepares the sky's programs before drawing with them, and no light is ever switched", async (t) => {
  // Programs take their time here, as they do on a graphics card that has never seen them. Drawing with one that is not
  // ready would make the browser stop and wait.
  const page = await visit(t, {
    init: `{
      const P = WebGL2RenderingContext.prototype, early = (window.__early = []), SLOW = 900;
      const ask = P.getExtension, link = P.linkProgram, get = P.getProgramParameter, use = P.useProgram;
      P.getExtension = function (n) { return n === "KHR_parallel_shader_compile" ? { COMPLETION_STATUS_KHR: 0x91b1 } : ask.call(this, n); };
      P.linkProgram = function (p) { p.at = performance.now(); return link.call(this, p); };
      P.getProgramParameter = function (p, e) { return e === 0x91b1 ? performance.now() - p.at > SLOW : get.call(this, p, e); };
      P.useProgram = function (p) { if (p && !p.seen) { p.seen = true; if (performance.now() - p.at < SLOW) early.push(Math.round(performance.now())); } return use.call(this, p); };
    }`,
  });
  await expect(page.locator("#stage")).toHaveClass(/is-live/, { timeout: 60000 });
  await page.waitForTimeout(6000);
  // The nebula is painted once at the start with a small program of its own, and the cloak's redraw has one variant.
  const early = await page.evaluate(() => /** @type {any} */ (window).__early.length);
  assert.ok(early <= 3, `${early} programs were drawn with before they were ready`);
});
