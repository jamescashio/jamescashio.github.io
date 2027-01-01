// V45 Heart of Gold, preserved at /v45/: what the build ships, read without a browser.
// The browser half is tests/v45-runtime.test.mjs (npm run test:v45).
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { access, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { transcript, withheldList, openedList, checkStatus, longDate } from "../scripts/v44-status.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFile(path.join(root, p), "utf8");
const exists = (p) =>
  access(path.join(root, p)).then(
    () => true,
    () => false,
  );
const page = async () => new JSDOM(await read("dist/v45/index.html")).window.document;
/** The front door's stylesheet as one text: heart-of-gold.css names its parts in order, and this reads them in. */
async function readCss() {
  const index = await read("src/v45/heart-of-gold.css");
  const parts = [...index.matchAll(/@import "\.\/(css\/[\w.-]+\.css)";/g)].map((m) => m[1]);
  assert.ok(parts.length > 10, "the stylesheet names its parts");
  assert.deepEqual(
    parts,
    (await readdir(path.join(root, "src/v45/css"))).sort().map((name) => `css/${name}`),
  );
  return (await Promise.all(parts.map((part) => read(`src/v45/${part}`)))).join("\n");
}
/** Every script of the front door, by name, so a new module is checked the day it is added. */
async function readScripts() {
  const names = (await readdir(path.join(root, "src/v45"))).filter((name) => name.endsWith(".js")).sort();
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await read(`src/v45/${name}`)])));
}
/**
 * The page's own code as one text, in the order main.js loads it. main.js is the frame and the boot, and each part of
 * the page has a file beside it, so a rule about the page is a rule about all of them. The list is checked against
 * main.js itself: a part added later cannot be left out, and the order cannot drift.
 */
const PAGE = [
  "shell",
  "record",
  "bit",
  "motion",
  "eve",
  "helm",
  "evidence",
  "send",
  "cinema",
  "rooms",
  "gate",
  "nav",
  "palette",
  "input",
  "lights",
  // Deck the Hulls: only the season's dates load with the page. The layer itself is fetched in season (holiday.js).
  "holiday-season",
];
async function readPage() {
  const main = await read("src/v45/main.js");
  const loaded = [...main.matchAll(/^(?:import|\} from|import \{[^}]*\} from) "\.\/([\w-]+)\.js";$/gm)].map(
    (m) => m[1],
  );
  assert.deepEqual(
    loaded.filter((name) => !["util", "sky", "sound"].includes(name)),
    PAGE,
    "main.js loads every part of the page, in this order",
  );
  return [...(await Promise.all(PAGE.map((part) => read(`src/v45/${part}.js`)))), main].join("\n");
}
/**
 * The sky's own code as one text, in the order sky.js builds it: sky.js puts the scene together and runs its frame,
 * and each part of the scene is built in a file beside it. Checked against sky.js itself, like the page.
 */
const SKY = [
  "sky-kit",
  "sky-paint",
  "sky-backdrop",
  "sky-ring",
  "sky-traffic",
  "sky-fleet",
  "sky-planets",
  "sky-workshop",
  "sky-streaks",
  "sky-lens",
  "sky-pick",
];
async function readSky() {
  const sky = await read("src/v45/sky.js");
  const built = [...sky.matchAll(/^import \{ build\w+ \} from "\.\/([\w-]+)\.js";$/gm)].map((m) => m[1]);
  assert.deepEqual(built, SKY, "sky.js builds every part of the sky, in this order");
  return [...(await Promise.all(SKY.map((part) => read(`src/v45/${part}.js`)))), sky].join("\n");
}
const record = (document) => JSON.parse(document.querySelector("#rec").dataset.record);

test("Heart of Gold keeps its place at /v45/: its own title, out of search, seven stations in order", async () => {
  const document = await page();
  const receipt = JSON.parse(await read("public/v45/site-release.json"));
  assert.equal(receipt.presentation.name, "Heart of Gold");
  assert.equal(document.title, `Doug Cashio · cAshIo · Local AI workshop · V45 ${receipt.presentation.name}`);
  assert.equal(document.querySelector('meta[name="robots"]').content, "noindex, follow");
  assert.equal(document.querySelector('link[rel="canonical"]').href, "https://cashio.us/v45/");
  const stations = [...document.querySelectorAll("main > section[data-station]")].map((s) => s.id);
  assert.deepEqual(stations, ["arrival", "cinema", "worlds", "workshop", "helm", "evidence", "doug"]);
  assert.deepEqual(
    [...document.querySelectorAll('.hud nav[aria-label="Stations"] a')].map((a) => a.getAttribute("href")),
    stations.map((id) => `#${id}`),
  );
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.match(
    document.querySelector("h1").textContent.replace(/\s+/g, " "),
    /The machines can think\. You still decide\./,
  );
  assert.equal(document.querySelector("body > a").className, "skip", "the skip link is the first stop");
  assert.ok(document.querySelector("[data-bit-open]"), "Bit stays aboard");
  assert.ok(document.querySelector("[data-eve]"), "E.V.E. stays aboard");
  assert.ok(document.querySelector('a[href="/v44/"]'), "the previous edition stays one link away");
  assert.ok(document.querySelector('a[href="/v43/"]'));
  assert.match(
    document.querySelector("footer").textContent.replace(/\s+/g, " "),
    new RegExp(`V45 Heart of Gold\\. .* Updated ${longDate(receipt.updatedDate)}\\.`),
  );
  assert.equal(document.querySelector(".preview-tag").textContent, "V45 Heart of Gold");
  assert.doesNotMatch(document.body.textContent, /\bin preview\b/i, "the release no longer calls itself a preview");
});

test("a line of the record is open or sealed, never both and never neither", async () => {
  const status = JSON.parse(await read("dist/status.json"));
  const change = (edit) => {
    const copy = structuredClone(status);
    edit(copy);
    return copy;
  };
  const seal = (copy) => {
    copy.scheduler = { enabled: null, definitions: null, enabledJobs: null };
    copy.modelConfiguration.contextWindow = null;
    copy.backup.restoredFiles = null;
    copy.backup.restoreReceiptDate = null;
    for (const key of [
      "scheduler.enabled",
      "scheduler.definitions",
      "modelConfiguration.contextWindow",
      "backup.restoredFiles",
    ])
      copy.withheldReasons[key] = "Not measured in this probe.";
  };
  const open = (copy) => {
    copy.scheduler = { enabled: true, definitions: 61, enabledJobs: 50 };
    copy.modelConfiguration.contextWindow = 8192;
    copy.backup.restoredFiles = 1;
    copy.backup.restoreReceiptDate = copy.verified;
    for (const key of [
      "scheduler.enabled",
      "scheduler.definitions",
      "modelConfiguration.contextWindow",
      "backup.restoredFiles",
    ])
      delete copy.withheldReasons[key];
  };
  assert.doesNotThrow(() => checkStatus(status), "the published record passes its own rules");
  // A record that seals all four lines is whole, and opens nothing.
  assert.doesNotThrow(() => checkStatus(change(seal)));
  assert.deepEqual(openedList(change(seal)), []);
  // A record that opens all four says each value in its own words; nothing is carried from another record.
  const opened = openedList(checkStatus(change(open)));
  assert.deepEqual(
    opened.map(({ key, short }) => [key, short]),
    [
      ["scheduler.enabled", "On"],
      ["scheduler.definitions", "61 kept · 50 on"],
      ["modelConfiguration.contextWindow", "8,192 tokens"],
      ["backup.restoredFiles", "1 file"],
    ],
  );
  assert.match(opened[3].said, new RegExp(`restored 1 file and verified them on ${longDate(status.verified)}\\.`));
  assert.equal(
    openedList(
      change((copy) => {
        open(copy);
        copy.scheduler.enabled = false;
      }),
    )[0].short,
    "Off",
  );
  const refuses = (edit, why) =>
    assert.throws(
      () =>
        checkStatus(
          change((copy) => {
            open(copy);
            edit(copy);
          }),
        ),
      why,
    );
  refuses((copy) => (copy.withheldReasons["scheduler.enabled"] = "Held."), /measured, so it cannot also be withheld/);
  refuses((copy) => (copy.backup.restoredFiles = null), /backup\.restoredFiles has neither a value nor a reason/);
  refuses((copy) => (copy.scheduler.enabledJobs = 62), /enabledJobs cannot exceed scheduler\.definitions/);
  refuses((copy) => (copy.scheduler.enabled = "yes"), /scheduler\.enabled must be true, false or null/);
  refuses((copy) => (copy.modelConfiguration.contextWindow = 0), /contextWindow must be a whole count above zero/);
  refuses((copy) => (copy.backup.restoredFiles = 1.5), /restoredFiles must be a whole count/);
  refuses((copy) => (copy.backup.restoreReceiptDate = "2999-01-01"), /cannot be after the record's own date/);
  refuses((copy) => (copy.backup.guestRecoveryDrill = "last week"), /not an ISO calendar date/);
});

test("Deck the Hulls is a guest: built as its own two small files and absent from the page's first load", async () => {
  const assets = await readdir(path.join(root, "dist/assets"));
  const script = assets.filter((name) => /^holiday-[\w-]+\.js$/.test(name)),
    sheet = assets.filter((name) => /^holiday-[\w-]+\.css$/.test(name));
  assert.equal(script.length, 1, "the layer is one script");
  assert.equal(sheet.length, 1, "and one stylesheet");
  const bytes =
    (await stat(path.join(root, "dist/assets", script[0]))).size +
    (await stat(path.join(root, "dist/assets", sheet[0]))).size;
  assert.ok(bytes < 15000, `the layer weighs ${bytes} bytes before compression, under its 15 KB budget`);
  const html = await read("dist/v45/index.html");
  assert.doesNotMatch(html, /assets\/holiday-/, "the page does not ask for the layer up front");
  const entry = assets.find((name) => /^heartOfGold-[\w-]+\.js$/.test(name));
  assert.match(
    await read(`dist/assets/${entry}`),
    /holiday-[\w-]+\.js/,
    "the page's own script knows where to fetch it",
  );
});

test("V45 keeps its receipt, and V44 Navigator's exactly", async () => {
  const receipt = JSON.parse(await read("public/v45/site-release.json"));
  assert.equal(receipt.experienceVersion, "45.10.0");
  assert.equal(receipt.releaseId, "heart-of-gold-45.10.0-20261217");
  assert.equal(receipt.published, receipt.status === "released");
  assert.deepEqual(receipt.previousRelease, {
    version: "44.5.0",
    name: "Navigator",
    receipt: "/v44/site-release.json",
    commit: "8e70b73c7ea0a0a88012897de75e2ea2c51e8b9b",
  });
  assert.equal(receipt.rollbackCommit, receipt.previousRelease.commit);
  // The receipt names the record the edition shipped with; the page itself prints the newest one.
  assert.equal(receipt.evidenceSnapshot.fleetObserved, "2026-12-11");
  assert.ok(await exists("public/evidence/status-2026-12-11.json"));
  const navigator = await readFile(path.join(root, "public/v44/site-release.json"));
  assert.equal(
    createHash("sha256").update(navigator).digest("hex"),
    "7ec4138991929b49627a53bef505faff04b4b9581efb8381a43a5edc5229f728",
  );
  assert.deepEqual(await readFile(path.join(root, "dist/v44/site-release.json")), navigator);
});

test("every figure on the page is the published record, and the page says what it withholds", async () => {
  const document = await page();
  const status = JSON.parse(await read("dist/status.json"));
  const rec = record(document);
  assert.equal(document.querySelector("#rec").dataset.verified, status.verified);
  assert.equal(rec.verifiedDay, longDate(status.verified));
  assert.equal(rec.containers.running, status.containers.running);
  assert.equal(rec.containers.documented, status.containers.documented);
  assert.equal(rec.virtualMachines.running, status.virtualMachines.running);
  assert.equal(rec.cluster.hostsOnline, status.cluster.hostsOnline);
  assert.equal(rec.backup.latestVerified, status.backup.latestVerified);
  assert.equal(rec.backup.snapshotsListed, status.backup.snapshotsListed);
  assert.deepEqual(rec.withheld, withheldList(status));
  assert.deepEqual(rec.opened, openedList(status));
  const tiles = [...document.querySelectorAll(".tiles .tile b")].map((b) => b.textContent.replace(/\s+/g, " ").trim());
  assert.deepEqual(tiles, [
    `${status.containers.running}of ${status.containers.documented}`,
    `${status.virtualMachines.running}of ${status.virtualMachines.documented}`,
    `${status.cluster.hostsOnline}`,
    `${status.backup.latestVerified}of ${status.backup.latestChecked}`,
  ]);
  // The withheld wall: one sealed line for each item, each a native control that opens on its reason.
  const seals = [...document.querySelectorAll(".wall:not(.wall-open) .seals > li > details")];
  assert.equal(seals.length, withheldList(status).length);
  for (const [i, { label, reason }] of withheldList(status).entries()) {
    assert.equal(seals[i].querySelector("summary strong").textContent, label);
    assert.equal(seals[i].querySelector("p").textContent, reason);
    assert.ok(!seals[i].hasAttribute("open"), "a seal starts closed");
  }
  assert.match(
    document.querySelector(".wall:not(.wall-open) .fine").textContent,
    new RegExp(`\\b${withheldList(status).length} lines stay sealed`),
  );
  // The opened lines: one for each value the record gives, with the value in view and its limit one press away.
  const opened = openedList(status);
  const lines = [...document.querySelectorAll(".wall-open .seals.opened > li > details")];
  assert.equal(lines.length, opened.length);
  assert.equal(document.querySelectorAll(".wall-open").length, opened.length ? 1 : 0);
  for (const [i, { label, short, said }] of opened.entries()) {
    assert.equal(lines[i].querySelector("summary strong").textContent, label);
    assert.equal(lines[i].querySelector("summary b").textContent, short);
    assert.equal(lines[i].querySelector("summary small").textContent, "Open");
    assert.equal(lines[i].querySelector("p").textContent, said);
    assert.ok(!lines[i].hasAttribute("open"), "an opened line starts closed, with its value already in view");
  }
  if (opened.length)
    assert.match(
      document.querySelector(".wall-open .fine").textContent.replace(/\s+/g, " "),
      new RegExp(`^\\s*${opened.length} lines? a record can seal (?:is|are) open on this one\\.`),
    );
  // No line is both open and sealed, and none says a figure the record does not hold.
  const sealedLabels = new Set(withheldList(status).map(({ label }) => label));
  for (const { key, label } of opened) {
    assert.ok(!sealedLabels.has(label), `${label} cannot be open and sealed`);
    assert.ok(!(key in status.withheldReasons), `${key} is open, so the record gives no reason to withhold it`);
  }
  for (const { said, short } of opened)
    for (const figure of `${short} ${said}`.match(/\d[\d,]*/g) || []) {
      const n = Number(figure.replace(/,/g, ""));
      const held = [
        status.scheduler.definitions,
        status.scheduler.enabledJobs,
        status.modelConfiguration.contextWindow,
        status.backup.restoredFiles,
        ...(status.backup.restoreReceiptDate || "").split("-").map(Number),
      ];
      assert.ok(held.includes(n), `${figure} is printed on an opened line and is not in the record`);
    }
  for (const day of document.querySelectorAll("[data-rec-day]"))
    assert.equal(day.textContent, longDate(status.verified));
  // No age is typed into the markup; the page computes it from the date.
  for (const age of document.querySelectorAll("[data-rec-age]")) assert.equal(age.textContent, "");
  const text = document.body.textContent;
  assert.ok(text.includes(`${status.containers.running} of ${status.containers.documented} bays lit`));
  for (const link of document.querySelectorAll('details.earlier a[href^="/evidence/status-"]'))
    assert.ok(await exists(path.join("dist", link.getAttribute("href"))), link.getAttribute("href"));
});

test("the page keeps the strict policy: its own files only, no inline script, style or data image", async () => {
  const document = await page();
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  for (const directive of [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ])
    assert.ok(csp.includes(directive), directive);
  assert.doesNotMatch(csp, /unsafe|https:|data:|blob:/);
  assert.equal(document.querySelectorAll("script:not([src])").length, 0);
  assert.equal(document.querySelectorAll("style, [style]").length, 0);
  const scripts = [...document.querySelectorAll("script[src]")].map((s) => s.getAttribute("src"));
  // The visitor's text size runs first, so the page opens at the chosen size; then the page itself.
  assert.deepEqual(scripts.slice(0, 1), ["/v45/text-size.js?v=1"]);
  assert.equal(scripts.length, 2);
  assert.match(scripts[1], /^\/assets\/heartOfGold-[\w-]+\.js$/);
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute("href"));
  assert.equal(sheets.length, 1);
  assert.match(sheets[0], /^\/assets\/heartOfGold-[\w-]+\.css$/);
  const css = await read(`dist${sheets[0]}`);
  assert.doesNotMatch(css, /url\(\s*["']?(?:data:|https?:)/, "the stylesheet draws only on the site's own files");
  assert.doesNotMatch(document.documentElement.outerHTML, /fonts\.googleapis|cdn\.jsdelivr|unpkg|cdnjs/);
  // The mail link passes the edge's email rewriting untouched, as on the earlier edition.
  const html = (await read("dist/v45/index.html")).replace(/\s+/g, " ");
  assert.match(
    html,
    /<!--email_off--><a class="chip-btn solid" href="mailto:doug@cashio\.us[^"]*" ?>doug@cashio\.us<\/a ?><!--\/email_off-->/,
  );
});

test("the source fetches only its own sound files and loads its libraries from the build, not a CDN", async () => {
  // Every script of the front door is read, not a list of them: a module added later is held to the same rule.
  const scripts = await readScripts();
  for (const name of [
    "main.js",
    "sky.js",
    "util.js",
    "sound.js",
    "pace.js",
    "ride.js",
    ...PAGE.map((part) => `${part}.js`),
    ...SKY.map((part) => `${part}.js`),
  ])
    assert.ok(name in scripts, `${name} is one of the front door's scripts`);
  const sources = [await readPage(), await readSky()];
  const all = Object.values(scripts).join("\n");
  const targets = [...all.matchAll(/fetch\(\s*(["'`])(.+?)\1/g)].map((m) => m[2]);
  assert.deepEqual(targets.sort(), [
    "/sfx/fold.wav",
    "/sfx/v45/console-lock.mp3",
    "/sfx/v45/console-route.mp3",
    "/sfx/v45/improbable.mp3",
    "/sfx/v45/meow.mp3",
    "/sfx/v45/normal.mp3",
    "/sfx/v45/welcome.mp3",
    "/sfx/warp.wav",
  ]);
  assert.equal((all.match(/\bfetch\(/g) || []).length, targets.length, "every fetch names its file where it is made");
  assert.doesNotMatch(all, /XMLHttpRequest|WebSocket|sendBeacon|EventSource/);
  assert.doesNotMatch(all, /https?:\/\//, "no absolute address in the code");
  assert.match(sources[0], /from ["']gsap["']/);
  assert.match(sources[0], /from ["']lenis["']/);
  assert.match(sources[1], /await import\(["']three["']\)/, "the sky's renderer loads after the page");
  assert.doesNotMatch(all, /from ["']three["']/, "and no script loads it with the page");
  // The helm and the old bookmarks share the earlier edition's rules, so a link from either edition behaves the same.
  assert.match(sources[0], /from ["']\.\.\/v44\/route\.ts["']/);
  assert.match(sources[0], /from ["']\.\.\/v44\/legacy\.ts["']/);
  for (const file of ["/sfx/fold.wav", "/sfx/warp.wav"]) assert.ok(await exists(path.join("dist", file)), file);
  const provenance = JSON.parse(await read("public/sfx/v45/provenance.json"));
  assert.deepEqual(provenance.policy.default, "off");
  assert.deepEqual(provenance.policy.trigger, "explicit-selection-only");
  for (const [name, item] of Object.entries(provenance.assets)) {
    assert.ok(await exists(path.join("public", item.file)), name);
    assert.match(item.source, /ElevenLabs/);
    assert.ok((await stat(path.join(root, "public", item.file))).size < 150_000, `${name} stays a short cue`);
  }
});

test("the screening room opens on the new film and keeps the first one, with every word in the markup", async () => {
  const document = await page();
  const video = document.querySelector("video[data-trailer]");
  assert.equal(video.getAttribute("poster"), "/v45/so-long-poster.webp");
  assert.equal(video.getAttribute("preload"), "none", "the film downloads only when it is played");
  assert.equal(video.querySelector("source").getAttribute("src"), "/v45/so-long.mp4");
  assert.equal(video.querySelector("track").getAttribute("src"), "/v45/so-long.vtt");
  const film = await stat(path.join(root, "dist/v45/so-long.mp4"));
  assert.ok(film.size > 5_000_000 && film.size < 30_000_000, `film size ${film.size}`);
  // The earlier films left the screening room on Sat Dec 5, 2026, but their files stay in the repo.
  for (const file of ["public/v45/heart-of-gold.mp4", "public/assets/hero/cashio-trailer-text.vtt"])
    assert.ok(await exists(file), file);
  // The words on the page and the captions are the same lines, in the same order.
  for (const [id, vtt] of [["ram", "public/v45/so-long.vtt"]]) {
    const captions = transcript(await read(vtt))
      .filter((line) => !/^\[[^\]]+\]$/.test(line))
      .map((line) =>
        line
          .replace(/^<v [^>]+>/, "")
          .replace(/\s*\[Meow\.\]\s*/, " ")
          .trim(),
      );
    const words = [...document.querySelectorAll(`ol[data-film-words="${id}"] li`)].map((li) =>
      li.textContent.replace(/\s+/g, " ").trim(),
    );
    assert.equal(words.length, captions.length, id);
    for (const [i, line] of captions.entries()) {
      const said = line.replace(/^[^:]+:\s*/, "");
      assert.ok(words[i].endsWith(said), `${words[i]} / ${line}`);
    }
  }
  // The film on the screen is not listed a second time beside it.
  const picks = [...document.querySelectorAll(".reel [data-film-pick]")].map((b) => b.dataset.filmPick);
  assert.deepEqual(picks, []);
  assert.equal(
    document.querySelectorAll("[data-film-note], [data-film-words]").length,
    2,
    "one note and one word list",
  );
  for (const img of document.querySelectorAll(".reel img, .hangar img"))
    assert.ok(await exists(path.join("dist", img.getAttribute("src"))), img.getAttribute("src"));
  // Exact addresses, matched whole.
  const reel = new Set([...document.querySelectorAll(".reel a")].map((a) => a.getAttribute("href")));
  assert.ok(reel.has("https://www.youtube.com/watch?v=QyvmhInRoDw"), "The Sovereign");
  // The Roadster and the Atlas each have one home, the hangar at Worlds.
  const roadster = "https://roadster-studio.hotsaucecashio.chatgpt.site/";
  const atlas = "/atlas/";
  assert.ok(!reel.has(roadster) && !reel.has(atlas), "the reel lists films only");
  assert.ok(
    [...document.querySelectorAll("a.hangar")].some((a) => a.getAttribute("href") === roadster),
    "the Roadster in the hangar",
  );
  assert.ok(!reel.has("/rooms/studios/interactive/"), "the studio shorts left the reel");
  assert.equal(
    document.querySelector(".reel + p a, .reel p a")?.getAttribute("href"),
    "/rooms/studios/",
    "the Studios stay a step away",
  );
  assert.ok(
    [...document.querySelectorAll("a.hangar")].some((a) => a.getAttribute("href") === atlas),
    "the Atlas in the hangar",
  );
  // The film ends on an encore and two doors: into the first world, and down to the record.
  assert.deepEqual(
    [...document.querySelectorAll(".end-actions > *")].map((el) => Object.keys(el.dataset)[0]),
    ["endAgain", "endBoard", "endRecord"],
  );
  assert.equal(document.querySelector("[data-end-record]").getAttribute("href"), "#evidence");
  assert.equal(document.querySelector("[data-end-atlas], [data-end-press], [data-end-other]"), null);
});

test("every image is sized and described, and every local link resolves in the build", async () => {
  const document = await page();
  for (const img of document.querySelectorAll("img")) {
    assert.ok(img.hasAttribute("alt"), img.outerHTML.slice(0, 80));
    assert.ok(img.getAttribute("width") && img.getAttribute("height"), img.outerHTML.slice(0, 80));
  }
  const local = new Set();
  for (const el of document.querySelectorAll("[href], [src], [poster]"))
    for (const attr of ["href", "src", "poster"]) {
      const v = el.getAttribute(attr);
      if (v && v.startsWith("/") && !v.startsWith("//")) local.add(v.split("#")[0].split("?")[0]);
    }
  // The Atlas is published at the same address by its own repository (jamescashio/atlas), so it is never in this
  // build. Only these doors into it are allowed, and each one is a sheet the Atlas publishes.
  const atlasDoors = new Set(["/atlas/", "/atlas/a-01/", "/atlas/a-02/", "/atlas/a-23/", "/atlas/s-05/"]);
  // The NX Aeronautics Lab is published at the same address by its own repository (jamescashio/nx), so it is never in
  // this build either. Only its front door is allowed.
  const labDoors = new Set(["/nx/"]);
  for (const url of local) {
    if (url.startsWith("/atlas/")) {
      assert.ok(atlasDoors.has(url), `unknown Atlas address ${url}`);
      continue;
    }
    if (url.startsWith("/nx/")) {
      assert.ok(labDoors.has(url), `unknown NX Aeronautics Lab address ${url}`);
      continue;
    }
    const file = url.endsWith("/") ? `${url}index.html` : url;
    assert.ok(await exists(path.join("dist", file)), `missing ${url}`);
  }
  for (const world of ["starship", "principles", "studios", "heritage"]) {
    assert.ok(document.querySelector(`.world[data-world="${world}"] [data-jump="${world}"]`));
    assert.ok(document.querySelector(`.world[data-world="${world}"] a[href="/rooms/${world}/"]`));
  }
});

test("visible copy carries no hyphenated words or long dashes", async () => {
  const document = await page();
  for (const el of document.querySelectorAll("script, style, noscript")) el.remove();
  const text = document.body.textContent.replace(/\s+/g, " ");
  assert.doesNotMatch(text, /[–—]/);
  const hyphenated = (text.match(/\b[\w]+-[\w-]+\b/g) || []).filter((w) => w !== "james-cashio");
  assert.deepEqual(hyphenated, []);
  assert.doesNotMatch(text, /\bcentre\b/);
});

test("the four rooms wear the front door's look, and Bit keeps each interactive room company", async () => {
  const rooms = ["starship", "principles", "studios", "heritage"];
  const css = await read("src/v45/rooms.css");
  const compiledTheme = (await read("src/branding/cashio-tokens.css")) + css;
  const hash = createHash("sha256").update(compiledTheme).digest("hex").slice(0, 12);
  for (const id of rooms) {
    assert.ok(await exists(`public/v45/rooms/${id}-sky-1920.webp`), `${id} has a wide sky`);
    assert.ok(await exists(`public/v45/rooms/${id}-sky-1280.webp`), `${id} has a narrow sky`);
    assert.match(
      css,
      new RegExp(`html\\[data-room="${id}"\\][^{]*\\{[^}]*${id}-sky-1920\\.webp`),
      `${id} names its own sky`,
    );
    for (const edition of ["", "interactive/"]) {
      const doc = new JSDOM(await read(`dist/rooms/${id}/${edition}index.html`)).window.document;
      const links = [...doc.querySelectorAll("head link[rel=stylesheet]")];
      const theme = doc.querySelector("link[data-v45-rooms]");
      assert.ok(theme, `${id} ${edition || "reading"} loads the room theme`);
      assert.equal(
        theme.getAttribute("href"),
        `/assets/v45-rooms-${hash}.css`,
        "the theme ships under its content hash",
      );
      assert.equal(links.at(-1), theme, `${id} ${edition || "reading"} loads the theme last`);
      assert.equal(doc.querySelector(".room-bit"), null, "Bit is drawn by the script, not shipped in the markup");
    }
  }
  assert.equal(await read(`dist/assets/v45-rooms-${hash}.css`), compiledTheme, "the build ships the shared theme");
  assert.ok(await exists("public/v45/rooms/bit-still.webp"), "the reading editions have a still of Bit");
  assert.match(
    css,
    /html\[data-room\]:not\(\.bit-live\) body::after[^}]*bit-still\.webp/,
    "a room without the script shows Bit's still",
  );
  assert.match(css, /@media \(forced-colors: active\)/, "forced colors drop the sky");
  // Every control the theme cuts a corner from keeps a focus ring drawn inside its own box.
  const focus = css.match(/:is\(([^)]*)\):focus-visible \{[^}]*outline-offset: -\d+px/);
  assert.ok(focus, "clipped controls draw their focus ring inside");
  for (const control of ["main .btn", ".room-bar .room-mode-link", ".room-bar .room-motion"]) {
    assert.ok(focus[1].includes(control), `${control} keeps visible focus under its cut corner`);
  }
  const bit = await read("src/v45/room-bit.js");
  const main = await read("src/v40/room-main.ts");
  assert.match(main, /import \{ setupRoomBit \} from "\.\.\/v45\/room-bit\.js";/);
  assert.match(main, /setupRoomBit\(id, motion\);/);
  assert.match(bit, /import \{ drawBit \} from "\.\/bit-draw\.js";/, "the rooms draw the front door's Bit");
  assert.match(
    await read("src/v45/bit.js"),
    /import \{ drawBit \} from "\.\/bit-draw\.js";/,
    "the front door draws the same Bit",
  );
  assert.match(bit, /aria-live="polite"/, "what Bit says reaches a screen reader politely");
  assert.match(bit, /helios-motion/, "Bit rests when the visitor pauses motion");
  assert.match(bit, /visibilitychange/, "Bit rests while the tab is hidden");
  for (const line of bit.match(/"[^"\n]*[a-z] [a-z][^"\n]*"/g) ?? []) {
    assert.doesNotMatch(
      line.replace(/X-1/g, ""),
      /[A-Za-z]-[A-Za-z]|[–—]/,
      `no hyphenated words or long dashes: ${line}`,
    );
  }
});

test("one text size setting serves the front door, the rooms, the workspace page and the off chart page", async () => {
  const script = await read("public/v45/text-size.js");
  const pages = {
    "dist/v45/index.html": "chip-btn",
    "dist/rooms/studios/interactive/index.html": "room-text-size",
    "dist/rooms/heritage/interactive/index.html": "room-text-size",
    "dist/cashio.html": "page-chip",
    "dist/404.html": "page-chip",
  };
  for (const [file, kind] of Object.entries(pages)) {
    const doc = new JSDOM(await read(file)).window.document;
    const buttons = doc.querySelectorAll("button[data-text-size-toggle]");
    // The front door's phone header has no room for it, so its Stations sheet carries a second one.
    assert.equal(buttons.length, file === "dist/v45/index.html" ? 2 : 1, `${file} has its text size buttons`);
    for (const button of buttons)
      assert.match(button.getAttribute("aria-label"), /^Text size: Standard\. Press for Large\.$/);
    assert.ok(buttons[0].classList.contains(kind), `${file} styles it as its own header control`);
    assert.match(buttons[0].getAttribute("aria-label"), /^Text size: Standard\. Press for Large\.$/);
    assert.equal(doc.head.querySelectorAll('script[src="/v45/text-size.js?v=1"]').length, 1, `${file} reads it early`);
  }
  // The reading editions run no script, so they offer no button that would do nothing.
  assert.equal(
    new JSDOM(await read("dist/rooms/studios/index.html")).window.document.querySelectorAll(
      "button[data-text-size-toggle]",
    ).length,
    0,
  );
  assert.match(
    await read("src/branding/cashio-tokens.css"),
    /\[data-text-size="larger"\][^}]*--cashio-text-scale: 1\.25/,
  );
  assert.match(await readCss(), /font-size: calc\(clamp\([^;]*\* var\(--cashio-text-scale, 1\)\)/);
  assert.match(
    await readCss(),
    /:root\[data-text-size\] :is\(\.hud, \.room-bar\) \{[^}]*zoom:/,
    "the header keeps its size",
  );
  assert.match(
    await read("src/v45/rooms.css"),
    /html\[data-room\]\[data-text-size\] main \{[^}]*zoom: var\(--cashio-text-scale/,
  );

  // The script steps Standard, Large, Larger and back, keeps the choice and says it.
  const dom = new JSDOM(
    '<!doctype html><html><head></head><body><button data-text-size-toggle aria-label="x"></button></body></html>',
    { runScripts: "outside-only", url: "https://cashio.us/" },
  );
  dom.window.eval(script);
  const root = dom.window.document.documentElement;
  const button = dom.window.document.querySelector("button");
  assert.equal(root.getAttribute("data-text-size"), null);
  button.click();
  assert.equal(root.getAttribute("data-text-size"), "large");
  assert.equal(dom.window.localStorage.getItem("cashio-text-size"), "large");
  assert.equal(button.getAttribute("aria-label"), "Text size: Large. Press for Larger.");
  assert.equal(dom.window.document.querySelector('[role="status"]').textContent, "Large text");
  button.click();
  assert.equal(root.getAttribute("data-text-size"), "larger");
  button.click();
  assert.equal(root.getAttribute("data-text-size"), null);
  assert.equal(dom.window.localStorage.getItem("cashio-text-size"), "standard");
});

test("the workspace page, the off chart page and the scenes over a room wear the V45 look", async () => {
  for (const file of ["dist/cashio.html", "dist/404.html"]) {
    const doc = new JSDOM(await read(file)).window.document;
    const sheets = [...doc.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute("href"));
    assert.equal(sheets.at(-1), "/v45/pages.css?v=1", `${file} loads the V45 page theme last`);
    assert.equal(
      doc.querySelectorAll('a[href="/#work"], a[href="/#rooms"]').length,
      0,
      `${file} links to stations that exist`,
    );
    assert.doesNotMatch(doc.title, /[–—]/, `${file} has no long dashes in its title`);
    assert.match(doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content, /script-src 'self'/);
    assert.equal(
      doc.querySelectorAll("script:not([src]), style, [style]").length,
      0,
      `${file} keeps its strict policy`,
    );
  }
  const pages = await read("public/v45/pages.css");
  assert.match(pages, /bit-still\.webp/, "Bit keeps the standalone pages company");
  const zOf = (selector) => Number(pages.match(new RegExp(`${selector} \\{[^}]*z-index: (\\d+)`))?.[1]);
  assert.ok(zOf("\\.skip") > zOf("\\.page-bar"), "the focused skip link stays above the sticky header");
  assert.match(pages, /@media \(forced-colors: active\)/);
  const rooms = await read("src/v45/rooms.css");
  assert.match(rooms, /html\[data-room\] :is\(#helios-studio, #helios-flight\) button\[aria-pressed="true"\]/);
  assert.match(rooms, /:is\(\.lens-share-world, \.lens-journey-toggle, \.bs-pulse, \.lensing-film-play\)/);
  const faces = await read("public/v45/room-faces.css");
  assert.match(faces, /font-family: Oxanium;[^}]*oxanium-latin-variable\.woff2/);
  assert.match(faces, /font-family: Exo;[^}]*exo2-500\.woff2/);
  assert.match(await read("src/v40/room-scenes.ts"), /link\.href = "\/v45\/room-faces\.css\?v=1"/);
});

test("45.7: the ring answers a touch, a world card lands in its room, and the profile is described for machines", async () => {
  const [sky, main, css, page] = await Promise.all([readSky(), readPage(), readCss(), read("dist/v45/index.html")]);
  // The hoop turns under a drag and always comes back to rest, so the record's lights keep their places.
  for (const name of ["pickLight", "angleAt", "spinBy", "spinHold", "spinning"])
    assert.match(sky, new RegExp(`\\b${name}\\b`), `the sky offers ${name}`);
  assert.match(sky, /Math\.round\(view\.spinAngle \/ TAU\) \* TAU/, "a turned hoop settles on a whole turn");
  assert.match(sky, /RING_LABELS\.has\(id\)/, "labels fixed to the ring hide while it is turned");
  // A light names a slot and a state, never a guest.
  assert.match(main, /bays: \["Bay", "container running", "container stopped"\]/);
  const doc = new JSDOM(page).window.document;
  assert.equal(doc.querySelectorAll("[data-light-tag][aria-hidden='true']").length, 1);
  assert.equal(doc.querySelectorAll('.anchor[data-a="bays-hero"]').length, 1);
  // The heart's label is a real control, outside the labels that are hidden from assistive technology.
  const press = doc.querySelector('button.anchor.press[data-a="heart"][data-improb]');
  assert.ok(press && !press.closest("[aria-hidden]"), "the heart can be pressed from the keyboard");
  // The lights can be read one at a time, aloud, and the dark bay's story is tied to one dated record: a new record
  // cannot inherit it, so this fails until someone confirms the story again or takes it out.
  assert.equal(doc.querySelector("[data-light-name]").getAttribute("aria-live"), "polite");
  assert.equal(doc.querySelectorAll("[data-light-step]").length, 2);
  const told = doc.querySelector("[data-light-story]");
  if (told) {
    assert.equal(told.dataset.forRecord, JSON.parse(await read("status.json")).verified);
    assert.doesNotMatch(
      told.textContent,
      /\d/,
      "the story names a kind of thing, never a number, a name or an address",
    );
  }
  assert.equal(
    doc.querySelector("[data-roll]").textContent,
    String(JSON.parse(await read("status.json")).containers.running),
  );
  // The flight ends in the room only where the page can leave itself; the arrival card remains otherwise.
  assert.match(
    main,
    /const CAN_BOARD = location\.protocol\.startsWith\("http"\) && !root\.hasAttribute\("data-preview"\)/,
  );
  assert.match(main, /location\.assign\(`\/rooms\/\$\{id\}\/interactive\/`\)/);
  assert.match(main, /addEventListener\("pageshow"/, "the back button finds the page as it was left");
  assert.match(
    main,
    /if \(!e\.persisted \|\| room\.open\) return;/,
    "a visitor who left from the arrival card comes back to that card",
  );
  // The route card is drawn on a canvas and shared as a file; the page still carries no data image.
  assert.match(main, /toBlob\(done, "image\/png"\)/);
  assert.doesNotMatch(main, /toDataURL|data:image/);
  // The live page's own JavaScript has a type check of its own (npm run check:v45:types), and the modules written
  // since are held to the strict one as well.
  assert.equal(
    JSON.parse(await read("package.json")).scripts["check:v45:types"],
    "tsc -p tsconfig.v45.json && tsc -p tsconfig.v45.strict.json",
  );
  assert.deepEqual(JSON.parse(await read("tsconfig.v45.json")).include, ["src/v45", "src/v46", "src/vite-env.d.ts"]);
  const strict = JSON.parse(await read("tsconfig.v45.strict.json"));
  assert.equal(strict.compilerOptions.strict, true);
  // The list only grows: the three modules that touch nothing on the page, then the shared base files.
  assert.deepEqual(strict.include, [
    "src/v45/pace.js",
    "src/v46/pace.js",
    "src/v45/ride.js",
    "src/v46/ride.js",
    "src/v45/sound.js",
    "src/v46/sound.js",
    "src/v45/util.js",
    "src/v46/util.js",
    "src/v45/shell.js",
    "src/v46/shell.js",
    "src/v45/record.js",
    "src/v46/record.js",
    "src/v45/sky-kit.js",
    "src/v46/sky-kit.js",
    "src/v45/sky-streaks.js",
    "src/v46/sky-streaks.js",
    "src/vite-env.d.ts",
  ]);
  // Wide only header chips keep the chip's own centring.
  assert.match(css, /\.chip-btn\.only-wide \{\s*display: inline-flex;/);
  // Person structured data, with the public profiles as sameAs.
  const person = doc.querySelector('[itemscope][itemtype="https://schema.org/Person"]');
  assert.ok(person, "the profile is a schema.org Person");
  assert.equal(person.querySelector('meta[itemprop="name"]').getAttribute("content"), "Doug Cashio");
  assert.equal(person.querySelectorAll('a[itemprop="sameAs"]').length, 3);
  assert.equal(person.querySelector('[itemprop="jobTitle"]').textContent, "Principal Solutions Consultant");
});

test("45.7: the front door's own JavaScript passes its type check", async () => {
  // The build script is pinned by the release gates, so the check runs here, inside the gate chain, instead.
  const result = await new Promise((resolve) =>
    execFile(
      process.execPath,
      [path.join(root, "node_modules/typescript/bin/tsc"), "-p", "tsconfig.v45.json"],
      { cwd: root },
      (error, stdout, stderr) => resolve({ code: error ? (error.code ?? 1) : 0, out: `${stdout}${stderr}` }),
    ),
  );
  assert.equal(result.code, 0, result.out);
});

test("45.7: a frame reads no layout, and writes each moving value on the one element that uses it", async () => {
  const main = await readPage();
  const between = (from, to) => main.slice(main.indexOf(from), main.indexOf(to, main.indexOf(from)));
  const frame = between("function frame(dtRaw) {", "async function boot() {");
  const bitTick = between("function bitTick(dt, t) {", "function bitPanel(");
  assert.ok(frame.length > 400 && bitTick.length > 400, "both functions were found");
  // A layout read inside a frame, after that frame has written a style, makes the browser restyle the page on the spot.
  for (const [name, body] of [
    ["frame", frame],
    ["bitTick", bitTick],
  ])
    assert.doesNotMatch(
      body,
      /getBoundingClientRect|scrollHeight|offsetWidth|offsetHeight|offsetTop|getComputedStyle|matchMedia\(/,
      `${name} reads no layout`,
    );
  // A custom property on the root restyles every element of the page, so none is written there per frame.
  assert.doesNotMatch(main, /root\.style\.setProperty\("--(p|rail|veil)"/);
  assert.match(frame, /progressBar\.style\.setProperty\("--p"/);
  assert.match(frame, /railShip\.style\.setProperty\("--rail"/);
  assert.match(frame, /scrim\.style\.setProperty\("--veil"/);
  // The reads the frame needs are taken in measure(), when the page's size can have changed.
  const measure = between("function measure() {", "function progressAt(");
  assert.match(measure, /root\.scrollHeight - innerHeight/);
  assert.match(measure, /bit\.btn\.getBoundingClientRect\(\)/);
  // The page is measured when something that can move a measurement changes, on every kind of device, never on a timer.
  assert.match(
    main,
    /for \(const el of \[document\.body, \$\("main"\), bit\.btn, \.\.\.sections\]\) if \(el\) sized\.observe\(el\)/,
  );
  assert.match(main, /visualViewport\.addEventListener\("resize", \(\) => measure\(\)\)/);
  assert.match(main, /if \(e\.persisted\) measure\(\)/);
  assert.doesNotMatch(main, /setInterval\(\(\) => \{\s*if \([^)]*\) measure\(\)/);
  // The three rules still take their values from the elements that now carry them.
  const css = await readCss();
  assert.match(css, /\.progress \{[^}]*scaleX\(var\(--p, 0\)\)/);
  assert.match(css, /\.rail \.ship \{[^}]*var\(--rail, 0\)/);
  assert.match(css, /#scrim::after \{[^}]*opacity: var\(--veil, 0\)/);
});
