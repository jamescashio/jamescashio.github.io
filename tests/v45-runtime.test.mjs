// V45 Heart of Gold in a real browser: the things lint, the static tests and axe alone cannot see.
// Run with `npm run test:v45` after a build, or set V45_URL to a served build.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const url = process.env.V45_URL;
const status = JSON.parse(await readFile(new URL("../public/status.json", import.meta.url), "utf8"));
let browser;
before(async () => {
  assert.ok(url, "Set V45_URL to the built front door.");
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
});
after(async () => browser?.close());

async function visit(t, { width = 1440, height = 900, mobile = false, motion = "no-preference", at = "" } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: motion,
  });
  t.after(() => context.close());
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

test("the screening room plays the new film with sound, then Heart of Gold and the first trailer, and ends on Bit's review", async (t) => {
  const page = await visit(t, { at: "#cinema" });
  const video = page.locator("video[data-trailer]");
  await page.locator("[data-trailer-play]").click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3);
  assert.equal(await video.evaluate((v) => v.muted), false, "the new film plays with its sound");
  assert.match(await video.evaluate((v) => v.currentSrc), /\/v45\/so-long\.mp4$/);
  assert.equal(await video.evaluate((v) => Math.round(v.duration)), 123);
  await video.evaluate((v) => (v.currentTime = v.duration - 0.3));
  await expect(page.locator("[data-endcard]")).toBeVisible({ timeout: 15000 });
  await expect(page.locator("[data-end-line]")).not.toBeEmpty();
  await expect(page.locator("[data-end-press]")).toBeHidden();
  await page.locator("[data-end-other]").click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3);
  // The Heart of Gold recut keeps the address and adds a version, the same way the first trailer did.
  assert.match(await video.evaluate((v) => v.currentSrc), /\/v45\/heart-of-gold\.mp4\?v=recut-20261203$/);
  assert.equal(await video.evaluate((v) => Math.round(v.duration)), 72);
  await expect(page.locator("#cinema-title")).toHaveText("House Cashio: Heart of Gold");
  await video.evaluate((v) => (v.currentTime = v.duration - 0.3));
  await expect(page.locator("[data-endcard]")).toBeVisible({ timeout: 15000 });
  await expect(page.locator("[data-end-press]")).toBeVisible();
  await page.locator("[data-end-other]").click();
  await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3);
  assert.match(
    await video.evaluate((v) => v.currentSrc),
    /\/assets\/hero\/cashio-trailer-(720|1080)p\.mp4\?v=recut-20261109$/,
  );
  assert.equal(await video.evaluate((v) => v.muted), true, "the first trailer starts muted, captions on");
  assert.equal(await video.evaluate((v) => v.textTracks[0].mode), "showing");
  await expect(page.locator("#cinema-title")).toHaveText("House Cashio: The Trailer");
  await page.locator('[data-film-pick="ram"]').click();
  await expect(page.locator("#cinema-title")).toHaveText("House Cashio: So Long, and Thanks for All the RAM");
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
  await expect(page.locator("[data-eve-log]")).toContainText("V45 Heart of Gold");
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
