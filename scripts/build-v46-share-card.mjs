// Renders the front door's 1200 x 630 share picture from the page's own live gate, signature and typefaces.
// Usage: V46_URL=http://localhost:4173/ node scripts/build-v46-share-card.mjs   (writes public/v46/share-defiant.jpg)
import { mkdtemp, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const url = process.env.V46_URL;
if (!url) throw new Error("Set V46_URL to a served build of the front door.");
const out = process.argv[2] || path.resolve("public/v46/share-defiant.jpg");
const css = `
body > *:not(#stage, #card), body > *:not(#stage, #card) * { visibility: hidden !important; }
#stage { position: fixed; inset: 0; opacity: 1 !important; }
#card { position: fixed; inset: 0; z-index: 9; display: flex; flex-direction: column; padding: 50px 60px 56px; color: #fff; font-family: var(--display); }
#card::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgba(5,8,15,.94) 0, rgba(5,8,15,.8) 46%, rgba(5,8,15,0) 60%); }
#card img { width: 380px; margin: -6px 0 auto -14px; }
#card h1 { margin: 0; font: 700 76px/1.04 var(--display); letter-spacing: -.01em; }
#card em { font-style: normal; background: linear-gradient(90deg, #e6eeff, #3f7dff); -webkit-background-clip: text; background-clip: text; color: transparent; }
#card p { display: flex; gap: 20px; align-items: center; margin: 34px 0 0; font: 500 32px/1 var(--display); color: #fff; }
#card b { padding: 10px 16px 9px; background: #ffb454; color: #1a0f02; font: 700 26px/1 var(--display); letter-spacing: .04em; }`;

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 2,
  bypassCSP: true,
});
// The card outlives the season, so it is taken without the fireworks.
await context.addInitScript(() => localStorage.setItem("cashio-newyear", "off"));
const page = await context.newPage();
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => /** @type {any} */ (window).__cashio?.state.boot >= 1, null, { timeout: 90000 });
await page.addStyleTag({ content: css });
await page.evaluate(async () => {
  const card = document.createElement("div");
  card.id = "card";
  card.innerHTML =
    '<img src="/brand/platinum/signature-clear-840.webp" alt=""><h1>The machines<br>can think.<br>You still <em>decide.</em></h1><p><b>V46 DEFIANT</b>cashio.us</p>';
  document.body.append(card);
  await /** @type {HTMLImageElement} */ (card.firstElementChild).decode();
  await document.fonts.ready;
});
await page.waitForTimeout(1600);
const shot = path.join(await mkdtemp(path.join(os.tmpdir(), "card-")), "card.png");
await page.screenshot({ path: shot });
await browser.close();
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-i",
  shot,
  "-vf",
  "scale=1200:630:flags=lanczos",
  "-q:v",
  "3",
  out,
]);
console.log(out, (await stat(out)).size);
