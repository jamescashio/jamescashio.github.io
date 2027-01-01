// The V44 front door in a real browser: the things lint, axe and Lighthouse cannot see.
// Run with `npm run test:v44` after a build, or set V44_URL to a served build.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { transcript } from "../scripts/v44-status.mjs";

const url = process.env.V44_URL;
let browser;
before(async () => {
  assert.ok(url, "Set V44_URL to the built front door.");
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
    headless: true,
  });
});
after(async () => browser?.close());

async function visit(t, { width = 1440, height = 900, mobile = false, motion = "reduce", hash = "" } = {}) {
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
  t.after(() => assert.deepEqual(errors, [], "the front door runs without errors"));
  // A station hash or query stays on the V44 edition at /v44/; a path such as "rooms/studios/" is a page of the site.
  const target = !hash || /^[#?]/.test(hash) ? hash : `/${hash}`;
  await page.goto(new URL(target, url).href, { waitUntil: "networkidle" });
  return page;
}

const SIZES = [
  [320, 568, true],
  [375, 667, true],
  [390, 844, true],
  [844, 390, true],
  [834, 1194, true],
  [1024, 600, false],
  [1366, 768, false],
  [1440, 900, false],
  [3822, 1600, false],
];

test("every arrival fits its first screen, clear of the header and of Bit, without sideways scroll", async (t) => {
  for (const [width, height, mobile] of SIZES) {
    const page = await visit(t, { width, height, mobile });
    const m = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const bit = document.querySelector(".bit");
      const b = bit.getBoundingClientRect();
      const cta = box(".cta[data-transit-go]");
      const shown = getComputedStyle(bit).visibility !== "hidden";
      return {
        kicker: box(".arrival .kicker").top,
        header: box(".hud-bar").bottom,
        cta: cta.bottom,
        bitOnCta: shown && b.left < cta.right && cta.left < b.right && b.top < cta.bottom && cta.top < b.bottom,
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    const size = `${width}×${height}`;
    assert.ok(m.kicker >= m.header + 8, `${size}: the kicker starts below the header`);
    assert.ok(m.cta <= height, `${size}: the call to action is inside the first screen`);
    assert.equal(m.bitOnCta, false, `${size}: Bit does not cover the call to action`);
    assert.equal(m.wide, false, `${size}: no horizontal scroll`);
  }
});

test("the header turns solid once the page scrolls, so text never runs behind it", async (t) => {
  for (const [width, height, mobile] of [
    [390, 844, true],
    [1440, 900, false],
  ]) {
    const page = await visit(t, { width, height, mobile });
    const hud = page.locator("[data-hud]");
    await expect(hud).not.toHaveAttribute("data-scrolled", "");
    await page.evaluate(() => scrollTo(0, document.querySelector("#workshop").offsetTop));
    await expect(hud).toHaveAttribute("data-scrolled", "");
    // The header fades to solid; wait for the fade, then read the alpha of its background color.
    await expect
      .poll(() =>
        hud.evaluate((node) => Number(getComputedStyle(node).backgroundColor.match(/,\s*([\d.]+)\)$/)?.[1] ?? 1)),
      )
      .toBeGreaterThanOrEqual(0.85);
  }
});

test("keyboard focus is visible on every cut corner control", async (t) => {
  const page = await visit(t);
  for (const selector of [
    "[data-motion-toggle]",
    ".chip-solid",
    ".cta[data-transit-go]",
    "[data-screen-play]",
    "a.sovereign",
    "a.hangar",
    ".eve-quick .chip",
    ".profile-links .chip",
  ]) {
    const control = page.locator(selector).first();
    await control.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.activeElement?.blur());
    const before = await control.screenshot();
    await page.keyboard.press("Shift+Tab");
    await control.focus();
    await expect(control).toBeFocused();
    const ring = await control.evaluate((node) => {
      const s = getComputedStyle(node);
      return {
        visible: node.matches(":focus-visible"),
        width: parseFloat(s.outlineWidth),
        offset: parseFloat(s.outlineOffset),
      };
    });
    assert.ok(ring.visible && ring.width >= 2, `${selector} shows a focus ring`);
    assert.ok(ring.offset < 0, `${selector} draws its ring inside the clipped shape`);
    assert.notDeepEqual(await control.screenshot(), before, `${selector} looks different when focused`);
  }
});

test("the station sheet marks the current station, moves focus to the chosen one and keeps Back", async (t) => {
  const page = await visit(t, { width: 390, height: 844, mobile: true });
  const menu = page.locator("[data-menu-toggle]");
  const sheet = page.locator("#station-sheet");
  await expect(sheet.locator("a")).toHaveCount(7);
  await menu.click();
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('a[aria-current="true"]')).toHaveAttribute("href", "#arrival");
  await sheet.locator('a[href="#helm"]').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator("#helm-title")).toBeFocused();
  assert.equal(new URL(page.url()).hash, "#helm");
  await menu.click();
  await page.mouse.click(20, 600);
  await expect(sheet).toBeHidden();
  await page.goBack();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
});

test("Pause stills the page: typing finishes and nothing keeps animating", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  await page.locator("#evidence").scrollIntoViewIfNeeded();
  await page.locator("#eve-cmd").fill("backups");
  await page.keyboard.press("Enter");
  await page.locator("[data-motion-toggle]").click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.locator("[data-motion-toggle]")).toHaveAccessibleName("Resume motion");
  const line = page.locator("[data-eve-log] p").last();
  assert.equal(
    await line.locator('[aria-hidden="true"]').textContent(),
    await line.locator(".sr").textContent(),
    "the typed line is complete the moment motion pauses",
  );
  await expect(page.locator("[data-eve-log]")).not.toHaveAttribute("data-typing", "");
  await expect(page.locator("[data-bit-open]")).not.toHaveAttribute("data-spinning", "");
  await page.waitForTimeout(200);
  const running = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running" && Number.isFinite(a.effect?.getTiming().iterations ?? 1) === false)
        .length,
  );
  assert.equal(running, 0, "no endless animation runs while paused");
});

test("E.V.E. counts the same withheld list the page prints and ignores inherited words", async (t) => {
  const page = await visit(t);
  const printed = await page.locator("details.withheld").first().locator("li").count();
  await page.locator("#eve-cmd").fill("limits");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-eve-log]")).toContainText(`Withheld or unmeasured: ${printed} items`);
  await page.locator("#eve-cmd").fill("constructor");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-eve-log] p").last()).toContainText("Unknown command");
  await expect(page.locator("#eve-cmd")).toHaveAccessibleName("E.V.E. command");
});

test("E.V.E.'s opening readout never arrives after a visitor has already spoken", async (t) => {
  const page = await visit(t);
  // The visitor speaks while E.V.E. is still off screen, then she comes into view.
  await page.evaluate(() => {
    const input = document.querySelector("#eve-cmd");
    input.value = "constructor";
    input.form.requestSubmit();
  });
  await page.locator("[data-eve]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(page.locator("[data-eve-log] p").last()).toContainText("Unknown command");
  await expect(page.locator("[data-eve-log]")).not.toContainText("loaded.");
});

test("the helm map draws the route the rule chose", async (t) => {
  const page = await visit(t);
  const map = page.locator("[data-route-map]");
  await expect(map).toHaveAttribute("data-route", "workhorse");
  await page.locator('input[value="analyze"]').check({ force: true });
  await expect(map).toHaveAttribute("data-route", "synthesis");
  await page.locator('input[name="sources"]').check({ force: true });
  await expect(map).toHaveAttribute("data-route", "research");
  await page.locator('input[name="privateData"]').check({ force: true });
  await expect(map).toHaveAttribute("data-route", "hold");
  await expect(page.locator("[data-helm-lane]")).toHaveText("Human review");
});

test("the trailer's words come from its captions and step aside for the silent shorts", async (t) => {
  const page = await visit(t, { width: 390, height: 844, mobile: true });
  const cues = transcript(
    await readFile(new URL("../public/assets/hero/cashio-trailer-text.vtt", import.meta.url), "utf8"),
  );
  const words = page.locator("[data-transcript]");
  await expect(words.locator("li")).toHaveCount(cues.length);
  await page.locator('[data-film="shorts"]').click();
  await expect(words).toBeHidden();
  // The silent shorts bring their own text alternative: what happens on screen.
  await expect(page.locator('[data-film-words="shorts"]')).toBeVisible();
  await expect(page.locator('[data-film-words="shorts"] li')).toHaveCount(3);
  await expect(page.locator("[data-screen-video]")).toHaveAttribute("aria-label", "Studio shorts");
  await page.locator('[data-film="trailer"]').click();
  await expect(words).toBeVisible();
});

test("Bit stays out of the arrival on phones and answers for what the visitor did", async (t) => {
  const page = await visit(t, { width: 390, height: 844, mobile: true });
  const bit = page.locator("[data-bit-open]");
  await expect(bit).toBeHidden();
  await page.locator("#helm").scrollIntoViewIfNeeded();
  await page.locator('input[name="privateData"]').check({ force: true });
  await expect(bit).toBeVisible();
  await bit.click();
  await expect(page.locator("[data-bit-line]")).toContainText("held it for a person");
  await expect(page.locator('[data-bit-go="helm"]')).toBeHidden();
  await page.locator('[data-bit-go="eve"]').click();
  // On a touch screen Bit lands on E.V.E.'s console, so arriving does not raise the keyboard.
  await expect(page.locator("[data-eve-log]")).toBeFocused();
});

test("V43 deep links open the preserved edition and V44 stations stay home", async (t) => {
  const page = await visit(t, { hash: "#studies" });
  await expect.poll(() => new URL(page.url()).pathname).toBe("/v43/");
  await page.goto(new URL("#rooms", url).href);
  await expect.poll(() => new URL(page.url()).hash).toBe("#worlds");
  assert.equal(new URL(page.url()).pathname, "/v44/");
  // A link to a heading or a field on this page is this page's own, never the old edition's.
  for (const id of ["helm-title", "evidence-title", "eve-cmd", "map-title"]) {
    await page.goto(new URL(`#${id}`, url).href, { waitUntil: "networkidle" });
    assert.equal(new URL(page.url()).pathname, "/v44/", id);
    assert.equal(new URL(page.url()).hash, `#${id}`, id);
  }
});

test("an old alias on a loaded page travels to its station and moves focus there", async (t) => {
  const page = await visit(t);
  await page.evaluate(() => (location.hash = "#rooms"));
  await expect.poll(() => new URL(page.url()).hash).toBe("#worlds");
  await expect(page.locator("#worlds-title")).toBeFocused();
  await expect(page.locator("#worlds-title")).toBeInViewport();
});

test("a film that ends returns to its poster without taking focus from elsewhere", async (t) => {
  const page = await visit(t);
  const video = page.locator("[data-screen-video]");
  await page.locator('[data-film="shorts"]').click();
  await expect(video).toBeVisible();
  // Skip to the end of each clip in the shorts reel, so the whole playlist finishes quickly.
  await page.evaluate(() => {
    const v = document.querySelector("[data-screen-video]");
    const skip = () => (v.currentTime = Math.max(0, v.duration - 0.3));
    v.addEventListener("loadedmetadata", skip);
    if (v.duration) skip();
  });
  await page.locator("#eve-cmd").focus();
  await expect(video).toBeHidden({ timeout: 20000 });
  await expect(page.locator("[data-screen-play]")).toBeVisible();
  await expect(page.locator("#eve-cmd")).toBeFocused();
});

test("the trailer poster shows its art without letterbox bars, with Play underneath", async (t) => {
  const page = await visit(t);
  const poster = await page.locator("[data-screen-poster]").boundingBox();
  const play = await page.locator("[data-screen-play]").boundingBox();
  assert.ok(Math.abs(poster.width / poster.height - 2.39) < 0.02, "the poster is framed at 2.39 to 1");
  assert.ok(play.y >= poster.y + poster.height - 1, "the play row sits below the poster, not over it");
});

test("Back after the first jump returns to the top of the arrival", async (t) => {
  const page = await visit(t);
  await page.locator(".cta[data-transit-go]").click();
  await expect.poll(() => new URL(page.url()).hash).toBe("#cinema");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("on phones Bit steps aside while reading down, returns, and its card closes on an outside tap", async (t) => {
  const page = await visit(t, { width: 390, height: 844, mobile: true });
  const bit = page.locator("[data-bit-open]");
  await page.evaluate(() => scrollTo(0, document.querySelector("#worlds").offsetTop));
  await expect(bit).toBeVisible();
  await page.evaluate(() => scrollBy(0, 400));
  // It fades and lets taps through, but stays in the page so a keyboard can still reach it.
  await expect(bit).toHaveCSS("opacity", "0");
  await expect(bit).toHaveCSS("pointer-events", "none");
  await expect(bit).toHaveCSS("opacity", "1", { timeout: 4000 });
  await bit.click();
  const card = page.locator("[data-bit-dialog]");
  await expect(card).toBeVisible();
  await page.mouse.click(30, 300);
  await expect(card).toBeHidden();
});

test("with motion on, tabbing into a card that has not faded in yet shows it at once", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  const card = page.locator(".world").first();
  await expect(card).not.toHaveClass(/\bin\b/);
  await card.locator("a").first().focus();
  await expect(card).toHaveClass(/\bin\b/);
  assert.equal(await card.evaluate((node) => getComputedStyle(node).opacity), "1");
});

test("the station sheet closes when the window widens to the desktop navigation", async (t) => {
  const page = await visit(t, { width: 900, height: 900 });
  await page.locator("[data-menu-toggle]").click();
  await expect(page.locator("#station-sheet")).toBeVisible();
  await page.setViewportSize({ width: 1300, height: 900 });
  await expect(page.locator("#station-sheet")).toBeHidden();
});

test("without JavaScript the controls that need it are switched off and the notice says why", async (t) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  await expect(page.locator("[data-screen-play]")).toBeDisabled();
  await expect(page.locator("[data-bit-open]")).toBeDisabled();
  await expect(page.locator("#eve-cmd")).toBeDisabled();
  await expect(page.locator(".noscript")).toContainText("their controls stay switched off");
  await expect(page.locator("h1")).toBeVisible();
});

test("on a phone the helm's result follows the inputs that change it", async (t) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const page = await visit(t, { width, height, mobile: true });
    const toggle = page.locator('input[name="privateData"]');
    // Put the switch a third of the way down the screen, where a thumb would use it, then flip it.
    await toggle.evaluate((el) => {
      const top = el.closest(".switch").getBoundingClientRect().top;
      scrollTo({ top: scrollY + top - innerHeight * 0.35, behavior: "auto" });
    });
    await toggle.check({ force: true });
    await expect(page.locator("[data-helm-lane]")).toHaveText("Human review");
    const lane = await page.locator("[data-helm-lane]").boundingBox();
    assert.ok(lane.y >= 0 && lane.y + lane.height <= height, `${width}x${height}: lane at ${lane.y}`);
  }
});

test("on a phone, choosing a film brings the screen into view under the header", async (t) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const page = await visit(t, { width, height, mobile: true });
    const reel = page.locator('[data-film="shorts"]');
    await reel.scrollIntoViewIfNeeded();
    await reel.click();
    await expect(page.locator("[data-screen-video]")).toBeVisible();
    await expect
      .poll(async () => {
        const header = await page.locator(".hud-bar").boundingBox();
        const video = await page.locator("[data-screen-video]").boundingBox();
        return video.y >= header.y + header.height - 1 && video.y + video.height <= height;
      })
      .toBe(true);
  }
});

test("the scope film keeps the poster's 2.39 frame while it plays", async (t) => {
  const page = await visit(t);
  const before = await page.locator("[data-screen-poster]").boundingBox();
  await page.locator("[data-screen-play]").click();
  const video = page.locator("[data-screen-video]");
  await expect(video).toBeVisible();
  const box = await video.boundingBox();
  assert.ok(Math.abs(box.width / box.height - 2.39) < 0.02, `ratio ${box.width / box.height}`);
  assert.ok(Math.abs(box.height - before.height) < 2, "the frame does not grow on Play");
});

test("the header keeps its chips on one line at every width, and the stations fit beside them", async (t) => {
  const page = await visit(t, { width: 1180, height: 800 });
  for (const width of [1024, 1180, 1200, 1220, 1239, 1240, 1260, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    const m = await page.evaluate(() => {
      const chips = [...document.querySelectorAll(".hud-actions .chip")].filter(
        (c) => getComputedStyle(c).display !== "none",
      );
      const list = document.querySelector(".stations ol").getBoundingClientRect();
      const actions = document.querySelector(".hud-actions").getBoundingClientRect();
      const nav = getComputedStyle(document.querySelector(".stations")).display !== "none";
      return {
        tallest: Math.max(...chips.map((c) => c.getBoundingClientRect().height)),
        clear: !nav || list.right <= actions.left,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.ok(m.tallest <= 44, `${width}: a chip wrapped (${m.tallest}px)`);
    assert.ok(m.clear, `${width}: the stations run into the chips`);
    assert.equal(m.overflow, false, `${width}: sideways scroll`);
  }
});

test("on short laptop screens the gate readout steps aside for Bit", async (t) => {
  for (const [width, height, shown] of [
    [1280, 720, false],
    [1024, 600, false],
    [1366, 768, true],
    [1440, 900, true],
  ]) {
    const page = await visit(t, { width, height });
    const readout = page.locator(".gate-readout");
    if (!shown) {
      await expect(readout).toBeHidden();
      continue;
    }
    await expect(readout).toBeVisible();
    const r = await readout.boundingBox();
    const b = await page.locator("[data-bit-open]").boundingBox();
    const overlap = !(r.x + r.width <= b.x || b.x + b.width <= r.x || r.y + r.height <= b.y || b.y + b.height <= r.y);
    assert.equal(overlap, false, `${width}x${height}: Bit covers the readout`);
  }
});

test("E.V.E. opens with her own reading and stays quiet until the visitor speaks", async (t) => {
  const page = await visit(t);
  const log = page.locator("[data-eve-log]");
  await page.locator("[data-eve]").scrollIntoViewIfNeeded();
  await expect(log).toContainText("loaded");
  await expect(log.locator(".you")).toHaveCount(0);
  await expect(log).toHaveAttribute("aria-live", "off");
  await page.locator("#eve-cmd").fill("version");
  await page.locator("#eve-cmd").press("Enter");
  await expect(log.locator(".you")).toHaveText(["version"]);
  await expect(log).toHaveAttribute("aria-live", "polite");
  await expect(log).toContainText("Navigator");
});

test("each station lights the sky in its own color", async (t) => {
  const page = await visit(t);
  const sky = page.locator(".sky");
  for (const id of ["cinema", "helm", "doug"]) {
    await page.evaluate((s) => document.getElementById(s).scrollIntoView(), id);
    await expect(sky).toHaveAttribute("data-at", id);
  }
  // On the painted poster only the current station's light is lit, and the change is a crossfade of opacity.
  const lit = await page.evaluate(() =>
    [...document.querySelectorAll("[data-tint]")]
      .filter((el) => getComputedStyle(el).opacity === "1")
      .map((el) => el.dataset.tint),
  );
  assert.deepEqual(lit, ["doug"]);
});

test("keyboard focus finishes a fade that scrolling had already started", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  const card = page.locator(".world").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/\bin\b/);
  await card.locator("a").first().focus();
  await expect(card).toHaveAttribute("data-reveal", "now");
  assert.equal(await card.evaluate((node) => getComputedStyle(node).opacity), "1");
});

const CHROME = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" };

test("axe finds no WCAG 2.2 AA or best practice violations at the contract widths, disclosures open", async (t) => {
  for (const [width, height, mobile] of [
    [320, 568, true],
    [390, 844, true],
    [834, 1194, true],
    [1440, 900, false],
    [3822, 1600, false],
  ]) {
    const page = await visit(t, { width, height, mobile });
    await page.evaluate(() => document.querySelectorAll("details:not([hidden])").forEach((d) => (d.open = true)));
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    const found = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    assert.deepEqual(found, [], `${width}x${height}`);
  }
});

test("Pause stops the live gate's frame loop, not only the page's animations", async (t) => {
  const gl = await chromium.launch({
    ...CHROME,
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  t.after(() => gl.close());
  const context = await gl.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "no-preference" });
  const page = await context.newPage();
  await page.goto(new URL("?gl=force", url).href, { waitUntil: "networkidle" });
  const canvas = page.locator(".sky-canvas");
  await expect(canvas).toHaveAttribute("data-running", "", { timeout: 10000 });
  await page.locator("[data-motion-toggle]").click();
  await expect(canvas).not.toHaveAttribute("data-running");
  // Still paused a moment later: nothing wakes the loop behind the visitor's back.
  await page.mouse.move(400, 300);
  await page.waitForTimeout(400);
  await expect(canvas).not.toHaveAttribute("data-running");
});

test("Bit's card closes from the keyboard: Escape from anywhere, or focus leaving the card", async (t) => {
  const page = await visit(t);
  const bit = page.locator("[data-bit-open]");
  const card = page.locator("[data-bit-dialog]");
  await page.evaluate(() => document.getElementById("worlds").scrollIntoView());
  await bit.click();
  await expect(card).toBeVisible();
  await page.locator("#eve-cmd").focus();
  await expect(card).toBeHidden();
  await bit.click();
  await expect(card).toBeVisible();
  await page.locator("#eve-cmd").focus();
  await bit.click();
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(bit).toBeFocused();
});

test("the transit line still reaches its end after the page changes height", async (t) => {
  const page = await visit(t);
  const progress = () =>
    page.evaluate(() =>
      Number(getComputedStyle(document.querySelector("[data-transit-fill]")).getPropertyValue("--progress")),
    );
  // Measure with every disclosure open, then close them again: the page is shorter than it was measured.
  await page.evaluate(() => document.querySelectorAll("details:not([hidden])").forEach((d) => (d.open = true)));
  await page.setViewportSize({ width: 1440, height: 901 });
  await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = false)));
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(progress).toBeGreaterThan(0.995);
});

test("printing gives the words and the record on paper, with no sky and no plate left faded", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  await page.emulateMedia({ media: "print" });
  const m = await page.evaluate(() => ({
    sky: getComputedStyle(document.querySelector(".sky")).display,
    hud: getComputedStyle(document.querySelector(".hud")).display,
    faded: [...document.querySelectorAll("[data-reveal]")].filter((el) => getComputedStyle(el).opacity !== "1").length,
    ink: getComputedStyle(document.querySelector("#evidence-title")).color,
  }));
  assert.deepEqual(m, { sky: "none", hud: "none", faded: 0, ink: "rgb(17, 17, 17)" });
});

test("Bit offers only places the visitor is not already at, and every destination exists", async (t) => {
  const page = await visit(t);
  const targets = await page.evaluate(() =>
    [...document.querySelectorAll("[data-bit-go]")].map((b) => ({
      go: Boolean(document.getElementById(b.dataset.bitGo)),
      station: Boolean(document.querySelector(`[data-station="${b.dataset.bitStation}"]`)),
    })),
  );
  assert.ok(
    targets.every((x) => x.go && x.station),
    "each Bit button names a real place and its station",
  );
  await page.evaluate(() => document.getElementById("evidence").scrollIntoView());
  await page.locator("[data-bit-open]").click();
  await expect(page.locator('[data-bit-go="eve"]')).toBeHidden();
  await expect(page.locator('[data-bit-go="helm"]')).toBeVisible();
});

test("the helm says its decision in one line to screen readers", async (t) => {
  const page = await visit(t);
  await page.locator('input[name="privateData"]').check({ force: true });
  await expect(page.locator("[data-helm-say]")).toHaveText("Human review. Held for a person.");
  assert.equal(await page.locator("[data-helm-result]").getAttribute("aria-live"), null);
});

test("Back hands keyboard focus to the control the journey started from", async (t) => {
  const page = await visit(t);
  await page.locator(".cta[data-transit-go]").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#cinema-title")).toBeFocused();
  await page.goBack();
  await expect(page.locator(".cta[data-transit-go]")).toBeFocused();
});

test("the live gate takes over from its poster at the gate or past it, never mid flight", async (t) => {
  const gl = await chromium.launch({
    ...CHROME,
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  t.after(() => gl.close());
  const context = await gl.newContext({ viewport: { width: 640, height: 400 }, reducedMotion: "reduce" });
  // Note whether the live scene ever took over, even if a slow software renderer hands back to the poster later.
  // The visitor sets off from inside the page, before it has finished loading. A scroll sent from this test can
  // arrive after a quick page has already gone live at the gate, which is the page working as designed.
  await context.addInitScript(() => {
    window.__wentLive = false;
    new MutationObserver(() => {
      if (document.querySelector(".sky")?.hasAttribute("data-live")) window.__wentLive = true;
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-live"] });
    addEventListener("DOMContentLoaded", () => scrollTo({ top: 300, behavior: "instant" }), { once: true });
  });
  const page = await context.newPage();
  await page.goto(new URL("?gl=force", url).href, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");
  assert.equal(await page.evaluate(() => scrollY), 300, "the visitor has set off");
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(() => window.__wentLive), false, "the poster keeps the scene mid flight");
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.__wentLive), { timeout: 10000 }).toBe(true);
  // Past the gate the painting is only a backdrop, so a visit that begins deep in the page goes live there:
  // the far gate is what a world card lights and a jump flies to.
  const deep = await context.newPage();
  await deep.addInitScript(() =>
    addEventListener(
      "DOMContentLoaded",
      () => document.getElementById("worlds").scrollIntoView({ behavior: "instant" }),
      {
        once: true,
      },
    ),
  );
  await deep.goto(new URL("?gl=force", url).href, { waitUntil: "domcontentloaded" });
  await expect.poll(() => deep.evaluate(() => window.__wentLive), { timeout: 10000 }).toBe(true);
  assert.equal(await deep.evaluate(() => document.documentElement.dataset.stage), "deep");
});

test("a shared route opens the helm on the same decision", async (t) => {
  const page = await visit(t, { hash: "?route=research.private#helm" });
  await expect(page.locator('input[value="research"]')).toBeChecked();
  await expect(page.locator('input[name="privateData"]')).toBeChecked();
  await expect(page.locator('input[name="sources"]')).not.toBeChecked();
  await expect(page.locator("[data-helm-lane]")).toHaveText("Human review");
  await expect(page.locator("[data-route-map]")).toHaveAttribute("data-route", "hold");
  assert.equal(new URL(page.url()).pathname, "/v44/", "a shared route stays on the V44 edition");
  // A link the helm did not write opens the helm as it ships.
  await page.goto(new URL("?route=banana#helm", url).href, { waitUntil: "networkidle" });
  await expect(page.locator("[data-helm-lane]")).toHaveText("Workhorse");
});

test("sharing a route hands over a link to the decision on screen", async (t) => {
  for (const [width, height, mobile] of [
    [1440, 900, false],
    [320, 568, true],
  ]) {
    const page = await visit(t, { width, height, mobile });
    // Take the clipboard's place, and leave no share sheet, so the test reads exactly what the page would copy.
    await page.evaluate(() => {
      window.__copied = null;
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => void (window.__copied = text) },
        configurable: true,
      });
    });
    await page.locator('input[value="analyze"]').check({ force: true });
    await page.locator('input[name="sources"]').check({ force: true });
    const share = page.locator("[data-helm-share]");
    await share.scrollIntoViewIfNeeded();
    const box = await share.boundingBox();
    assert.ok(box.height >= 44, `${width}: the share control is ${box.height}px tall`);
    assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}: the share control fits the screen`);
    await share.click();
    await expect(page.locator(".toast")).toContainText("Link copied");
    assert.equal(await page.evaluate(() => window.__copied), new URL("?route=analyze.sources#helm", url).href);
    // When copying is refused, the address bar carries the link instead.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => {
        throw new Error("refused");
      };
    });
    await page.locator('input[name="privateData"]').check({ force: true });
    await share.click();
    await expect.poll(() => new URL(page.url()).search).toBe("?route=analyze.private.sources");
    assert.equal(new URL(page.url()).hash, "#helm");
  }
});

test("the arrival says who is speaking where there is room, and the record says how old it is", async (t) => {
  for (const [width, height, mobile, shown] of [
    [1440, 900, false, true],
    [1366, 768, false, true],
    [834, 1194, true, true],
    [1024, 600, false, false],
    [390, 844, true, false],
  ]) {
    const page = await visit(t, { width, height, mobile });
    const creds = page.locator(".arrival .creds");
    if (shown) {
      await expect(creds).toBeVisible();
      await expect(creds.locator("li")).toHaveCount(3);
      const m = await page.evaluate(() => ({
        creds: document.querySelector(".creds").getBoundingClientRect().bottom,
        cta: document.querySelector(".cta[data-transit-go]").getBoundingClientRect().top,
      }));
      assert.ok(m.creds <= m.cta, `${width}×${height}: the facts sit above the call to action`);
    } else await expect(creds).toBeHidden();
  }
  const page = await visit(t);
  const age = page.locator(".observed .age");
  const day = await page.locator(".observed time").getAttribute("datetime");
  const expected = await page.evaluate((iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    const now = new Date();
    const days = Math.round(
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 864e5,
    );
    return days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  }, day);
  await expect(age).toHaveText(expected);
});

test("a forced color palette still shows what is chosen, what is on and where the visitor is", async (t) => {
  // Reduced motion, so a painted state is read after it has landed and not part way through a fade.
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    forcedColors: "active",
    reducedMotion: "reduce",
  });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const paint = (selector, pseudo) =>
    page.evaluate(
      ([s, p]) => getComputedStyle(document.querySelector(s), p || undefined).backgroundColor,
      [selector, pseudo],
    );
  const track = '[data-helm] input[name="privateData"] + .switch-track';
  const off = await paint(track);
  await page.locator('[data-helm] input[name="privateData"]').check({ force: true });
  assert.notEqual(await paint(track), off, "a switch that is on is painted differently from one that is off");
  assert.notEqual(
    await paint('[data-helm] input[name="intent"]:checked + span'),
    await paint('[data-helm] input[name="intent"]:not(:checked) + span'),
    "the chosen work stands out from the others",
  );
  const edge = (selector) =>
    page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderBottomColor, selector);
  assert.notEqual(
    await edge('.stations a[aria-current="true"]'),
    await edge('.stations a:not([aria-current="true"])'),
    "only the current station is underlined",
  );
  const cta = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector(".cta[data-transit-go]"));
    return { clip: style.clipPath, border: parseFloat(style.borderTopWidth) };
  });
  assert.equal(cta.clip, "none", "the call to action keeps a whole border");
  assert.ok(cta.border >= 2, "the call to action is drawn as a button");
});

test("Bit keeps a light on for a remark, shows itself in its card, and rests when motion pauses", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  const bit = page.locator("[data-bit-open]");
  await expect(bit).not.toHaveAttribute("data-remark", "");
  await page.locator('input[name="privateData"]').check({ force: true });
  await expect(bit).toHaveAttribute("data-remark", "");
  await bit.click();
  await expect(bit).not.toHaveAttribute("data-remark", "");
  await expect(page.locator("[data-bit-line]")).toContainText("held it for a person");
  // The portrait in the card is the same model, drawn large: it has to have been painted.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const canvas = document.querySelector("[data-bit-portrait]");
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        let lit = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 40) lit++;
        return lit / (data.length / 4);
      }),
    )
    .toBeGreaterThan(0.12);
  await expect(bit).toHaveAttribute("data-spinning", "");
  await page.keyboard.press("Escape");
  await page.locator("[data-motion-toggle]").click();
  await expect(bit).not.toHaveAttribute("data-spinning", "");
  // A visitor who never had motion on still gets the portrait: it is painted when the card opens.
  const still = await visit(t);
  await still.locator("[data-bit-open]").click();
  const painted = await still.evaluate(() => {
    const canvas = document.querySelector("[data-bit-portrait]");
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 40) lit++;
    return lit / (data.length / 4);
  });
  assert.ok(painted > 0.12, "the portrait is drawn with motion reduced");
  await expect(still.locator("[data-bit-open]")).not.toHaveAttribute("data-spinning", "");
});

test("the maps are whole drawings that move only on screen, and the figures land on the printed values", async (t) => {
  const still = await visit(t);
  const printed = await still.locator(".figures dd strong").allTextContents();
  for (const [selector, names] of [
    [".map-wide", ["You", "Hermes", "scheduler", "Zeus", "Apollo"]],
    [".route-map", ["You", "Hermes", "Workhorse", "Synthesis", "Research"]],
  ]) {
    const words = await still.locator(`${selector} text`).allTextContents();
    for (const name of names) assert.ok(words.includes(name), `${selector} names ${name}`);
  }
  const page = await visit(t, { motion: "no-preference" });
  const moving = (selector) =>
    page.evaluate(
      (s) =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect?.target?.closest?.(s) &&
              !Number.isFinite(a.effect.getTiming().iterations),
          ).length,
      selector,
    );
  assert.equal(await moving(".system-map"), 0, "the workshop map is still while it is off screen");
  await page.locator(".system-map").scrollIntoViewIfNeeded();
  await expect(page.locator(".system-map")).toHaveAttribute("data-visible", "");
  await expect.poll(() => moving(".system-map")).toBeGreaterThan(0);
  await page.locator(".helm-map").scrollIntoViewIfNeeded();
  await expect(page.locator(".helm-map")).toHaveAttribute("data-visible", "");
  await expect.poll(() => moving(".helm-map")).toBeGreaterThan(0);
  await page.locator(".figures").scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator(".figures dd strong").allTextContents(), { timeout: 4000 }).toEqual(printed);
  await page.locator("[data-motion-toggle]").click();
  await page.waitForTimeout(200);
  assert.equal(await moving("main"), 0, "nothing in the maps keeps moving once motion pauses");
});

test("Bit thinks along with E.V.E., and the helm's lane resolves to its words", async (t) => {
  const page = await visit(t, { motion: "no-preference" });
  const bit = page.locator("[data-bit-open]");
  await page.locator("[data-eve]").scrollIntoViewIfNeeded();
  await page.locator("#eve-cmd").fill("limits");
  await page.locator("#eve-cmd").press("Enter");
  // While she types, Bit is awake whether or not anyone is touching it.
  await expect(page.locator("[data-eve-log]")).toHaveAttribute("data-typing", "");
  await expect(bit).toHaveAttribute("data-spinning", "");
  await page.locator("[data-helm]").scrollIntoViewIfNeeded();
  const lane = page.locator("[data-helm-lane]");
  await page.locator('input[value="research"]').check({ force: true });
  // The words are known at once, for anyone not watching the letters settle.
  await expect(lane).toHaveAttribute("data-lane", "Research");
  await expect(lane).toHaveText("Research");
  await page.locator('input[name="privateData"]').check({ force: true });
  await page.locator("[data-motion-toggle]").click();
  await expect(lane).toHaveText("Human review");
  await expect(page.locator("[data-screen]")).not.toHaveAttribute("data-visible", "");
});

test("a film chosen in a room plays in that room, and closing it leaves the visitor where they were", async (t) => {
  const page = await visit(t, { hash: "rooms/studios/interactive/" });
  await expect(page.locator('#studios[data-room-state="ready"]')).toBeAttached({ timeout: 15000 });
  // The room carries the front door's own mark, and says nothing of an older edition.
  await expect(page.locator(".room-wordmark img")).toHaveCount(2);
  await expect(page.locator("#reading-mode")).toHaveText(/^Interactive room\./);
  assert.doesNotMatch(await page.title(), /V43/);
  const film = page.locator('a[href="/v43/#film=sanctuary"]').first();
  await film.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await film.click();
  await expect(page.locator("#helios-studio")).toBeAttached({ timeout: 15000 });
  await expect(page.getByRole("heading", { name: "The inner light" })).toBeVisible();
  assert.equal(new URL(page.url()).pathname, "/rooms/studios/interactive/");
  assert.equal(new URL(page.url()).hash, "#film=sanctuary");
  await page
    .getByRole("button", { name: /^Close/ })
    .first()
    .click();
  await expect(page.locator("#helios-studio")).toHaveCount(0);
  assert.equal(new URL(page.url()).pathname + new URL(page.url()).hash, "/rooms/studios/interactive/");
  assert.equal(await page.evaluate(() => scrollY), before);
  await expect(film).toBeFocused();
  // The browser's Back closes a scene too, and the room is still the page.
  await film.click();
  await expect(page.locator("#helios-studio")).toBeAttached();
  await page.goBack();
  await expect(page.locator("#helios-studio")).toHaveCount(0);
  assert.equal(new URL(page.url()).pathname, "/rooms/studios/interactive/");
  // The first flight opens over its room in the same way.
  await page.goto(new URL("/rooms/starship/interactive/", url).href, { waitUntil: "networkidle" });
  await expect(page.locator('#starship[data-room-state="ready"]')).toBeAttached({ timeout: 15000 });
  await page.locator('a[href="/v43/#flight=board"]').first().click();
  await expect(page.locator("#helios-flight")).toBeAttached({ timeout: 15000 });
  assert.equal(new URL(page.url()).pathname, "/rooms/starship/interactive/");
});

test("the preserved edition returns a guest to the room they came from and points to the current site", async (t) => {
  // A reading edition runs no script, so its film links open the preserved edition's player.
  const page = await visit(t, { hash: "rooms/studios/" });
  const film = page.locator('a[href="/v43/#film=sanctuary"]').first();
  await film.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await film.click();
  await page.waitForURL(/\/v43\/#film=sanctuary$/);
  await expect(page.locator("#helios-studio")).toBeAttached({ timeout: 20000 });
  await page
    .getByRole("button", { name: /^Close/ })
    .first()
    .click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/rooms/studios/");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  // Opened on its own, the edition is an archive with two ways to the current site.
  await page.goto(new URL("/v43/", url).href, { waitUntil: "networkidle" });
  await expect(page.locator(".continuum-arrival-current")).toHaveAttribute("href", "/");
  await expect(page.locator(".continuum-arrival-current")).toBeVisible();
  await expect(page.locator('nav[aria-label="Sections"] .rail-current')).toBeVisible();
  await expect(page.locator('nav[aria-label="Sections"] .rail-current')).toHaveAttribute("href", "/");
  // A film opened from the edition's own pages closes back onto them.
  await page.goto(new URL("/v43/#film=sanctuary", url).href, { waitUntil: "networkidle" });
  await expect(page.locator("#helios-studio")).toBeAttached({ timeout: 20000 });
  await page
    .getByRole("button", { name: /^Close/ })
    .first()
    .click();
  await expect(page.locator("#helios-studio")).toHaveCount(0);
  assert.equal(new URL(page.url()).pathname, "/v43/");
});

test("Back while a room's film is still loading cancels it, so the room never ends up under a late overlay", async (t) => {
  const page = await visit(t, { hash: "rooms/studios/interactive/" });
  await expect(page.locator('#studios[data-room-state="ready"]')).toBeAttached({ timeout: 15000 });
  // Hold the cinema's code back long enough to press Back first.
  await page.route(/\/assets\/studio-island-[\w-]+\.js$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  const film = page.locator('a[href="/v43/#film=sanctuary"]').first();
  await film.scrollIntoViewIfNeeded();
  await film.click();
  await expect(page.locator(".room-scene-status")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".room-scene-status")).toHaveCount(0);
  await page.waitForTimeout(2200);
  await expect(page.locator("#helios-studio")).toHaveCount(0);
  assert.equal(await page.evaluate(() => document.querySelector("main").inert), false);
  assert.equal(new URL(page.url()).pathname + new URL(page.url()).hash, "/rooms/studios/interactive/");
});

test("a world card jumps to its room, the room folds back, and paused motion makes both plain links", async (t) => {
  const page = await visit(t, { hash: "#worlds", motion: "no-preference" });
  await page.addInitScript(() => {
    addEventListener("pagereveal", (event) => {
      const names = (selector) =>
        [...document.querySelectorAll(selector)].map((el) => getComputedStyle(el).viewTransitionName);
      window.__names = [...names(".world[data-world]"), ...names("main > section.room")];
      // How the page was reached: marked as a jump before its first frame, or not.
      window.__arrival = document.documentElement.dataset.arrival || "";
      // The passage ran if the browser got as far as starting it; a passage that is dropped or ended never does.
      if (!event.viewTransition) window.__passage = false;
      else
        event.viewTransition.ready.then(
          () => (window.__passage = true),
          () => (window.__passage = false),
        );
    });
  });
  // The reveal can come a moment after the address changes.
  const state = async () => {
    await page.waitForFunction(() => window.__passage !== undefined);
    return page.evaluate(() => ({ passage: window.__passage, names: window.__names, arrival: window.__arrival }));
  };
  const card = (room) => page.locator(`.world[data-world="${room}"] a[href="/rooms/${room}/interactive/"]`).first();
  const enter = async (room) => {
    await card(room).click();
    await page.waitForURL(new RegExp(`/rooms/${room}/interactive/$`));
  };
  const leave = async () => {
    await page.locator("a.room-back").first().click();
    await page.waitForURL(/\/#worlds$/);
  };
  const root = page.locator("html");
  // Opening a world is a jump: the page falls away, the fold takes the view, and only then does the page leave.
  // The room is marked as reached by a jump before its first frame, opens out of the same light, and clears
  // the mark. The browser's own passage stands aside for it. Leaving, a room returns to the current front
  // door, V45 Heart of Gold, which makes its own jump in its sky and takes no part in the passage: its world
  // cards carry no names and it opens plainly. The next world is opened from this edition again.
  for (const room of ["studios", "starship"]) {
    await page.goto(new URL("#worlds", url).href, { waitUntil: "networkidle" });
    await card(room).hover();
    const began = Date.now();
    await card(room).click();
    await expect(root).toHaveAttribute("data-jump", room);
    await expect(page.locator(".fold")).toBeVisible();
    // Seen on this page, before it leaves: the page has fallen away and the camera is still flying.
    await page.waitForFunction(
      () => location.pathname === "/v44/" && getComputedStyle(document.querySelector("main")).opacity === "0",
      null,
      { polling: "raf" },
    );
    await page.waitForURL(new RegExp(`/rooms/${room}/interactive/$`));
    assert.ok(Date.now() - began >= 900, "the jump is flown before the page leaves");
    assert.deepEqual(await state(), { passage: false, names: [`world-${room}`], arrival: "jump" });
    await expect(root).not.toHaveAttribute("data-arrival", /./);
    await expect(page.locator(`#${room}`)).toHaveAttribute("data-room-state", "ready");
    await leave();
    assert.equal(new URL(page.url()).pathname, "/");
    // The room's way out leads to the front door of the day, whose cards are its own: none of them holds a name.
    const home = await state();
    assert.deepEqual(
      { ...home, names: home.names.filter((name) => name !== "none") },
      { passage: false, names: [], arrival: "" },
    );
    await expect(root).not.toHaveAttribute("data-jump", /./);
    await expect(page.locator("main")).toHaveCSS("opacity", "1");
  }
  await page.goto(new URL("#worlds", url).href, { waitUntil: "networkidle" });
  // Back from the room by the browser's own button: the page that was left mid jump has landed again.
  await enter("studios");
  await state();
  await page.goBack();
  await page.waitForURL(/\/#worlds$/);
  await expect(root).not.toHaveAttribute("data-jump", /./);
  await expect(page.locator("main")).toHaveCSS("opacity", "1");
  await expect(card("studios")).toBeVisible();
  // A reload of the room, or a return to it, is not a jump: the mark was read once.
  await page.goForward();
  await page.waitForURL(/\/rooms\/studios\/interactive\/$/);
  await page.reload();
  assert.equal((await state()).arrival, "");
  await page.goto(new URL("#worlds", url).href, { waitUntil: "networkidle" });
  // A reading edition runs no script, so it takes no part: it carries no name and simply opens. It is set in
  // the front door's faces all the same.
  await page.locator('.world[data-world="studios"] a[href="/rooms/studios/"]').first().click();
  await page.waitForURL(/\/rooms\/studios\/$/);
  assert.deepEqual(await state(), { passage: false, names: ["none"], arrival: "" });
  assert.equal(await page.evaluate(() => document.scripts.length), 0);
  assert.match(await page.locator("h1").evaluate((h) => getComputedStyle(h).fontFamily), /^"Cashio Display"/);
  await expect.poll(() => page.evaluate(() => document.fonts.check('700 30px "Cashio Display"'))).toBe(true);
  // Nor do the archives. The front door offers a passage to every page it leaves for, and ends the offer
  // itself when the page ahead takes no part; left standing, the browser reports an error on that page.
  // (This test fails on any console error.)
  for (const [link, landed] of [
    ['a[href="/command-deck.html"]', /\/command-deck\.html$/],
    ['a[href="/v43/"]', /\/v43\/$/],
  ]) {
    await page.goto(new URL("#doug", url).href, { waitUntil: "networkidle" });
    await page.locator(link).first().click();
    await page.waitForURL(landed);
    assert.equal((await state()).passage, false);
    await page.waitForLoadState("load");
  }
  // An old bookmark the front door forwards to the archive: the same.
  await page.goto(new URL("?keep=a%2Bb#deck=eve", url).href);
  await page.waitForURL(/\/command-deck\.html\?keep=a%2Bb#deck=eve$/);
  assert.equal((await state()).passage, false);
  await page.waitForLoadState("load");
  // An interactive room does the same when it leaves for its reading edition.
  await page.goto(new URL("/rooms/studios/interactive/", url).href, { waitUntil: "networkidle" });
  await page.locator('header a[href="/rooms/studios/"]').first().click();
  await page.waitForURL(/\/rooms\/studios\/$/);
  assert.equal((await state()).passage, false);
  // Paused on the front door: a card is a link. No jump, no passage, into the room and back out of it.
  await page.goto(new URL("#worlds", url).href, { waitUntil: "networkidle" });
  await expect(page.locator("[data-motion-toggle]")).toBeEnabled();
  await page.locator("[data-motion-toggle]").click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await enter("studios");
  assert.deepEqual(await state(), { passage: false, names: ["world-studios"], arrival: "" });
  await expect(page.locator("#studios")).toHaveAttribute("data-room-state", "ready");
  await leave();
  assert.equal((await state()).passage, false);
  await expect(root).not.toHaveAttribute("data-jump", /./);
});

test("the approach marks hold the gate, close the range as the visitor flies in, and the gate answers a knock", async (t) => {
  const page = await visit(t, { width: 1440, height: 900, motion: "no-preference" });
  // A first visit arrives: the marks read Acquiring until the gate opens, then Locked.
  await expect(page.locator("html[data-gate='open']")).toBeAttached({ timeout: 8000 });
  await expect(page.locator("[data-approach-state]")).toHaveText("Locked");
  const marks = await page.evaluate(() => {
    const sky = document.querySelector(".sky");
    const ring = {
      x: parseFloat(sky.style.getPropertyValue("--ring-x")),
      y: parseFloat(sky.style.getPropertyValue("--ring-y")),
    };
    const corners = [...document.querySelectorAll("[data-corner]")].map((c) => c.getBoundingClientRect());
    return {
      ring,
      left: Math.min(...corners.map((c) => c.left)),
      right: Math.max(...corners.map((c) => c.right)),
      top: Math.min(...corners.map((c) => c.top)),
      bottom: Math.max(...corners.map((c) => c.bottom)),
      hidden: document.querySelector(".sky").getAttribute("aria-hidden"),
    };
  });
  assert.equal(marks.hidden, "true", "the marks live inside the sky, hidden from assistive technology");
  assert.ok(marks.left < marks.ring.x && marks.ring.x < marks.right, "the corners hold the gate across");
  assert.ok(marks.top < marks.ring.y && marks.ring.y < marks.bottom, "the corners hold the gate up and down");

  // Flying in counts the range down.
  const range = () => page.locator("[data-approach-range]").textContent();
  assert.equal(await range(), "Range 6.4 km");
  await page.evaluate(() => scrollTo(0, document.querySelector("#arrival").offsetHeight * 0.2));
  await expect.poll(range).not.toBe("Range 6.4 km");
  await expect(page.locator("[data-approach-state]")).toHaveText("Closing");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator("[data-approach-state]")).toHaveText("Locked");

  // A click on open sky over the gate is a knock; the painted gate flares and the marks count it.
  await page.mouse.click(marks.ring.x, marks.ring.y);
  await expect(page.locator("[data-approach-state]")).toHaveText("Pulse 01");
  await expect(page.locator(".sky[data-flare]")).toBeAttached();
  // A click on the words is still only a click on the words.
  const headline = await page.locator(".headline .line").first().boundingBox();
  await page.mouse.click(headline.x + 10, headline.y + headline.height / 2);
  await expect(page.locator("[data-approach-state]")).toHaveText("Pulse 01");
});

test("with reduced motion the marks stand still and the gate stays quiet", async (t) => {
  const page = await visit(t, { width: 1440, height: 900 });
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-arrive")), false);
  await expect(page.locator("html[data-gate='open']")).toBeAttached({ timeout: 8000 });
  const ring = await page.evaluate(() => {
    const sky = document.querySelector(".sky");
    return {
      x: parseFloat(sky.style.getPropertyValue("--ring-x")),
      y: parseFloat(sky.style.getPropertyValue("--ring-y")),
    };
  });
  await page.mouse.click(ring.x, ring.y);
  await page.waitForTimeout(300);
  await expect(page.locator("[data-approach-state]")).toHaveText("Locked");
  assert.equal(await page.locator(".sky[data-flare]").count(), 0, "no flare without motion");
  assert.equal(await page.locator("[data-approach][data-acquire]").count(), 0, "no lock animation without motion");
});
