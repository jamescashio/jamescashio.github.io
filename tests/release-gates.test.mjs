import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { FLEET } from "../src/helios/fleet.js";
import { ZENITH_COLLECTIONS } from "../src/helios/zenith-films.ts";
import { ZENITH_FILM_IDS, isZenithFilm } from "../src/helios/zenith-routes.js";
import "./roadster-delivery.test.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const asset = (path) => new URL(`../${path}`, import.meta.url);
const currentRelease = JSON.parse(await read("public/v40/site-release.json"));
const currentVersionLabel = `V${currentRelease.experienceVersion.split(".")[0]}`;

test("Defiant identity advances the current release and preserves the exact V45, V44, V43 and V42 receipts", async () => {
  assert.equal(currentRelease.experienceVersion, "46.0.0");
  assert.equal(currentRelease.releaseName, "DEFIANT");
  assert.equal(currentRelease.visualEdition, "Defiant");
  assert.equal(currentRelease.presentation.name, currentRelease.visualEdition);
  assert.equal(currentRelease.releaseId, "defiant-46.0.0-20270101");
  assert.equal(currentRelease.updatedDate, "2027-01-01");
  // The record and the release share a day.
  assert.equal(currentRelease.evidenceSnapshot.fleetObserved, "2026-12-31");
  assert.equal(currentRelease.presentation.preparedDate, "2027-01-01");
  // Doug approved publication; approval sets the release date and published flag together.
  assert.equal(currentRelease.published, currentRelease.status === "released");
  assert.equal(currentRelease.releaseDate === null, !currentRelease.published);
  assert.deepEqual(currentRelease.previousRelease, {
    version: "45.10.0",
    name: "Heart of Gold",
    receipt: "/v45/site-release.json",
    commit: "59e46a95988677106190ce2a2188e965bcea8ce4",
  });
  assert.equal(currentRelease.rollbackCommit, currentRelease.previousRelease.commit);
  const heart = await readFile(asset("public/v45/site-release.json"));
  assert.equal(
    createHash("sha256").update(heart).digest("hex"),
    "5509083dd7e7316d1b843184e66de43821b6b47ba6cb5b8d9baceabfc17f3c67",
  );
  assert.deepEqual(await readFile(asset("dist/v45/site-release.json")), heart);
  const navigator = await readFile(asset("public/v44/site-release.json"));
  assert.equal(
    createHash("sha256").update(navigator).digest("hex"),
    "7ec4138991929b49627a53bef505faff04b4b9581efb8381a43a5edc5229f728",
  );
  assert.deepEqual(await readFile(asset("dist/v44/site-release.json")), navigator);
  const centauri = await readFile(asset("public/v43/site-release.json"));
  assert.equal(
    createHash("sha256").update(centauri).digest("hex"),
    "307fa1443cecc84503f68795e8607771d8473039a787ad0de69b9deaeccb7000",
  );
  assert.deepEqual(await readFile(asset("dist/v43/site-release.json")), centauri);
  const previous = await readFile(asset("public/v42/site-release.json"));
  assert.equal(
    createHash("sha256").update(previous).digest("hex"),
    "f8e9685cc2e900c6b072aa2527cd56cf6c7359ddc5972146d268b3307a007ec8",
  );
  assert.deepEqual(await readFile(asset("dist/v42/site-release.json")), previous);
  assert.equal(await read("dist/v40/site-release.json"), await read("public/v40/site-release.json"));
  assert.equal(JSON.parse(await read("public/status.json")).release, "V41 Eagle");
});

test("V43 Centauri keeps its real reading edition at /v43/ under the strict production security policy", async () => {
  const currentRelease = JSON.parse(await read("public/v43/site-release.json"));
  const currentVersionLabel = `V${currentRelease.experienceVersion.split(".")[0]}`;
  const document = new JSDOM(await read("dist/v43/index.html")).window.document;
  const routing = document.querySelector('script[src^="/assets/v40-entry-"]');
  assert.ok(routing, "changed routing must get a new URL instead of reusing a cached redirect script");
  const routingFile = routing.getAttribute("src");
  assert.equal(await read(`dist${routingFile}`), await read("public/v40-entry.js"));
  const alias = new JSDOM(await read("dist/v40/index.html")).window.document;
  assert.ok(alias.querySelector(`script[src="${routingFile}"]`));
  const root = document.querySelector("#v40-root");
  assert.ok(root);
  assert.equal(
    root.querySelectorAll("main > section, main > .journey-disclosure > .journey-disclosure-content > section").length,
    13,
  );
  assert.equal(root.querySelectorAll("main > .journey-disclosure:not([open])").length, 3);
  assert.ok(root.querySelector("#work #law"), "the routing law stays available within its decision example");
  assert.deepEqual(
    [...root.querySelectorAll("main > section")].slice(0, 4).map((section) => section.id),
    ["top", "eagle-film", "rooms", "showcase"],
  );
  assert.equal(root.querySelectorAll("#eagle-film").length, 1, "the featured trailer has one visible home");
  assert.equal(root.querySelectorAll("#roadster-studio").length, 1, "Roadster has one visible home");
  assert.equal(
    root.querySelector("#roadster-studio").parentElement.tagName,
    "MAIN",
    "Roadster is outside closed disclosures",
  );
  assert.ok(root.querySelector('a[href="#workshop"]'), "the reading edition retains a direct workshop link");
  assert.equal(root.querySelectorAll("#top video").length, 0);
  assert.equal(root.querySelectorAll("h1").length, 1);
  assert.match(root.textContent, /You still decide\./);
  const receipt = JSON.parse(await read("dist/v43/site-release.json"));
  const observation = JSON.parse(await read("dist/status.json"));
  const observedMonth = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(observation.verified + "T12:00:00Z"));
  assert.ok(root.querySelector('[aria-label="Lab principles"]').textContent.includes(observedMonth));
  assert.equal(
    root.querySelector('#snapshot-story a[href="/status.json"]').textContent,
    "Read the " + observedMonth + " observation",
  );
  // The reading edition takes the scheduler's state from the record: read when the record holds it, and the old
  // sentence when it does not. It never says both.
  const schedulerRead =
    typeof observation.scheduler.enabled === "boolean" && Number.isSafeInteger(observation.scheduler.definitions);
  assert.ok(
    root.textContent.includes(
      observedMonth +
        (schedulerRead ? " · Scheduler read · Routing not verified" : " · Scheduler and routing not measured"),
    ),
  );
  assert.equal(root.textContent.includes("Scheduler counts are withheld"), !schedulerRead);
  assert.equal(receipt.presentation.name, currentRelease.presentation.name);
  assert.equal(
    root.querySelector("#top .continuum-arrival > span:first-child").textContent,
    `cAshIo / ${currentVersionLabel}`,
  );
  assert.equal(document.title, `Doug Cashio · cAshIo · ${currentVersionLabel} ${currentRelease.presentation.name}`);
  assert.equal(
    root.querySelector("#top .continuum-arrival > span:nth-child(2)").textContent,
    receipt.presentation.name,
  );
  assert.equal(root.querySelector("#top .aurum-manifesto").textContent, receipt.presentation.subtitle + ".");
  const updatedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(receipt.updatedDate + "T12:00:00Z"));
  assert.ok(
    root
      .querySelector("footer")
      .textContent.includes(
        `${currentVersionLabel} · ${receipt.presentation.name} · Directed by Doug Cashio · Updated ${updatedDate}`,
      ),
  );
  assert.doesNotMatch(root.querySelector("footer").textContent, /Preview 05|current public site/);
  assert.equal(root.querySelectorAll("[style]").length, 0, "the reading edition must not use inline style attributes");
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  assert.match(csp, /script-src 'self';/);
  const directives = new Map(
    csp.split(";").map((value) => {
      const [name, ...sources] = value.trim().split(/\s+/);
      return [name, sources];
    }),
  );
  const openingStyles = [...document.querySelectorAll("head > style[data-v42-styles]")];
  assert.ok(openingStyles.length, "the opening must paint without a blocking stylesheet round trip");
  const expectedStyleSources = ["'self'"];
  for (const style of openingStyles) {
    const source = style.getAttribute("data-v42-styles");
    assert.match(source, /^\/assets\/[\w.-]+\.css$/);
    assert.equal(style.textContent, await read(`dist${source}`), "inline and compiled styles must match exactly");
    expectedStyleSources.push(`'sha256-${createHash("sha256").update(style.textContent).digest("base64")}'`);
  }
  assert.deepEqual(directives.get("style-src"), expectedStyleSources, "only the exact opening styles are authorized");
  assert.equal(document.querySelectorAll("style:not([data-v42-styles])").length, 0);
  assert.deepEqual(directives.get("frame-src"), ["'self'", "https://www.youtube-nocookie.com"]);
  assert.doesNotMatch(csp.replace(/frame-src[^;]+;/, ""), /unsafe-inline|unsafe-eval|https:/);
  assert.equal(document.querySelectorAll("script:not([src])").length, 0);
  assert.equal(
    root.querySelectorAll("[data-bit-open]").length,
    1,
    "the compact reading edition keeps Bit in the header",
  );
  assert.equal(root.querySelectorAll('[role="tab"]').length, 7);
  assert.equal(
    document.querySelector('meta[property="og:image"]').content,
    "https://cashio.us/brand/platinum/share-card.jpg",
  );
  assert.equal(document.querySelector('meta[property="og:image:width"]').content, "1200");
  assert.equal(document.querySelector('meta[property="og:image:height"]').content, "630");
  assert.ok((await stat(asset("dist/v42/prism-sculpture-960.webp"))).size < 250_000);
  assert.ok((await stat(asset("dist/v41/first-light-share-card.jpg"))).size < 250_000);
  assert.ok((await stat(asset("dist/brand/platinum/share-card.jpg"))).size < 250_000);
  assert.ok((await stat(asset("dist/v46/share-defiant.jpg"))).size < 250_000);
  assert.ok((await stat(asset("dist/brand/platinum/signature-840.webp"))).size < 60_000);
  // The preserved edition keeps its own version; the package now carries the V46 front door.
  assert.equal(receipt.experienceVersion, "43.0.0");
  assert.equal(receipt.previousExperience.entry, "/v39/");
  assert.equal(receipt.published, receipt.status === "released");
  assert.equal(receipt.evidenceSnapshot.fleetObserved, "2026-11-05");
  assert.equal(receipt.evidenceSnapshot.routingObserved, null);
  const files = await readdir(asset("public/v40/assets"));
  const assets = JSON.parse(await read("public/v40/asset-manifest.json"));
  assert.equal(
    assets.originalAssets.length,
    29,
    "retain the original twenty-nine images and fonts under descriptive names",
  );
  assert.equal(files.length, 31, "original assets plus the two modern poster formats");
  for (const original of assets.originalAssets)
    assert.equal(
      createHash("sha256")
        .update(await readFile(asset(`public${original.path}`)))
        .digest("hex"),
      original.sha256,
    );
  assert.ok(
    files.every((name) => !/^[a-f0-9]{8}-/.test(name)),
    "assets have descriptive names",
  );
  const entryStyles = [...document.querySelectorAll('head > link[rel="stylesheet"]')];
  assert.equal(entryStyles.length, 0, "the first view must not wait for external opening styles");
  const entryBytes = (
    await Promise.all(
      entryStyles.map(async (link) => gzipSync(await read(`dist${link.getAttribute("href")}`)).byteLength),
    )
  ).reduce(
    (sum, n) => sum + n,
    openingStyles.reduce((sum, style) => sum + gzipSync(style.textContent).byteLength, 0),
  );
  assert.ok(entryBytes <= 19000, `entry stylesheet transfer budget: ${entryBytes} gzip bytes`);
  for (const file of files)
    assert.deepEqual(
      await readFile(asset(`public/v40/assets/${file}`)),
      await readFile(asset(`dist/v40/assets/${file}`)),
    );
  for (const workflow of ["pages.yml", "public-safety.yml"]) {
    assert.match(await read(`.github/workflows/${workflow}`), /npm run test:v40/);
    assert.match(await read(`.github/workflows/${workflow}`), /npm run test:v44/);
    assert.match(await read(`.github/workflows/${workflow}`), /npm run test:v45/);
    assert.match(await read(`.github/workflows/${workflow}`), /npm run test:v46/);
  }
  assert.match(await read(".github/workflows/public-safety.yml"), /steps\.v40_runtime\.outcome != 'success'/);
  assert.match(await read(".github/workflows/public-safety.yml"), /steps\.v45_runtime\.outcome != 'success'/);
  assert.match(await read(".github/workflows/public-safety.yml"), /steps\.v46_runtime\.outcome != 'success'/);
});

function imageDimensions(buffer, extension) {
  if (extension === "avif") {
    const ispe = buffer.indexOf(Buffer.from("ispe"));
    assert.ok(ispe >= 0, "AVIF must contain an image spatial extents box");
    return { width: buffer.readUInt32BE(ispe + 8), height: buffer.readUInt32BE(ispe + 12) };
  }

  assert.equal(buffer.toString("ascii", 0, 4), "RIFF");
  assert.equal(buffer.toString("ascii", 8, 12), "WEBP");
  const codec = buffer.toString("ascii", 12, 16);
  if (codec === "VP8 ") {
    assert.equal(buffer.toString("hex", 23, 26), "9d012a", "WebP must contain a VP8 frame header");
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (codec === "VP8X") {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }
  assert.equal(codec, "VP8L", `unsupported WebP codec ${codec}`);
  assert.equal(buffer[20], 0x2f, "WebP lossless data must contain its signature byte");
  return {
    width: 1 + (((buffer[22] & 0x3f) << 8) | buffer[21]),
    height: 1 + (((buffer[24] & 0x0f) << 10) | (buffer[23] << 2) | (buffer[22] >> 6)),
  };
}

test("Continuum ship posters retain responsive dimensions, delivery parity and bounded weight", async () => {
  for (const [name, width, height, budget] of [
    ["desktop", 1600, 900, 90000],
    ["mobile", 800, 800, 50000],
  ]) {
    const relative = `assets/continuum/carrier-${name}.webp`;
    const source = await readFile(asset(`public/${relative}`));
    const built = await readFile(asset(`dist/${relative}`));
    assert.deepEqual(imageDimensions(source, "webp"), { width, height });
    assert.ok(source.length <= budget, `${name} poster exceeds its delivery budget`);
    assert.deepEqual(built, source, `${name} poster must be delivered without divergence`);
    for (const entry of ["dist/odyssey.html"]) {
      assert.ok((await read(entry)).includes(`/${relative}`), `${entry} must retain the ${name} ship fallback`);
    }
  }
});

const requiredWorkflowCommands = [
  "npm ci",
  "npm run lint",
  "npm run format:check",
  "npm run test:node",
  "npm run test:odyssey",
  "npm run build",
  "npm run test:artifact",
  "npm run test:release",
  "python scripts/public_repo_guard.py",
  "python scripts/check_release_consistency.py",
  "python -m py_compile",
  "python scripts/check_committed_whitespace.py",
];
const requiredPagesCommands = requiredWorkflowCommands.toSpliced(
  7,
  0,
  "npm run check:layout:runtime:pinned",
  "npm run check:v36:runtime:pinned",
  "npm run test:helios",
);

function assertOrdered(text, markers, boundary, label) {
  let position = -1;
  for (const marker of markers) {
    const next = text.indexOf(marker, position + 1);
    assert.ok(next > position, `${label} must run ${marker} in release-gate order`);
    position = next;
  }
  assert.ok(text.indexOf(boundary) > position, `${label} must complete every gate before ${boundary}`);
}

function expandScript(scripts, name, seen = new Set()) {
  assert.ok(!seen.has(name), `npm script cycle at ${name}`);
  const nextSeen = new Set(seen).add(name);
  return scripts[name].split(" && ").flatMap((command) => {
    const match = command.match(/^npm run (\S+)$/);
    return match && scripts[match[1]] ? expandScript(scripts, match[1], nextSeen) : [command];
  });
}

test("V37 software gates preserve the independent V35 dated evidence", async () => {
  const packageJson = JSON.parse(await read("package.json"));
  assert.equal(packageJson.version, currentRelease.experienceVersion);
  const lock = JSON.parse(await read("package-lock.json"));
  assert.equal(lock.version, packageJson.version);
  assert.equal(lock.packages[""].version, packageJson.version);
  for (const dependency of [
    "@eslint/js",
    "eslint",
    "eslint-plugin-react-hooks",
    "eslint-plugin-react-refresh",
    "globals",
    "prettier",
    "typescript-eslint",
  ]) {
    assert.ok(packageJson.devDependencies[dependency], `${dependency} must be a direct dev dependency`);
  }
  assert.equal(packageJson.scripts.lint, "eslint . --max-warnings 0");
  const formattingScope =
    '"src/**/*.{ts,tsx,js,jsx,css,html}" "tests/**/*.mjs" "scripts/**/*.{mjs,mts}" "*.{js,json,md,ts}" "docs/**/*.md" ".github/**/*.{md,yml,yaml}" "public/**/*.json" "v38/**/*.html" "v39/**/*.html" "v40/**/*.html" "v43/**/*.html" "v44/**/*.html" "index.html" "public/helios-entry.js" "public/v40-entry.js" "public/passage.js"';
  assert.equal(packageJson.scripts.format, `prettier --write ${formattingScope}`);
  assert.equal(packageJson.scripts["format:check"], `prettier --check ${formattingScope}`);
  const expandedTest = expandScript(packageJson.scripts, "test");
  assert.deepEqual(expandedTest, [
    packageJson.scripts["test:node"],
    packageJson.scripts["test:odyssey"],
    "tsc --noEmit",
    "tsc -p tsconfig.helios.json",
    "vite build",
    "node --import tsx scripts/prerender.mts",
    "node --import tsx scripts/prerender-odyssey.mts",
    "node --import tsx scripts/prerender-helios.mts",
    "node --import tsx scripts/prerender-rooms.mts",
    "node --import tsx scripts/prerender-v40.mts",
    "node scripts/secure-storm.mjs dist/storm/index.html dist/storm/index.html",
    packageJson.scripts["test:artifact"],
    packageJson.scripts["test:release"],
  ]);
  assert.match(expandedTest[0], /^node --import tsx --test --test-concurrency=1 /);
  assert.match(expandedTest[0], /tests\/prerender\.test\.mjs/);
  assert.doesNotMatch(expandedTest[0], /tests\/release-gates\.test\.mjs/);
  assert.equal(
    packageJson.scripts["test:artifact"],
    "node --import tsx --test tests/release-gates.test.mjs tests/v44-artifact.test.mjs tests/v45-heart-of-gold.test.mjs tests/v46-defiant.test.mjs",
  );
  assert.match(expandedTest.at(-2), /tests\/release-gates\.test\.mjs/);
  assert.match(expandedTest.at(-1), /^python -m unittest /);
  assert.deepEqual(expandScript(packageJson.scripts, "verify"), [
    packageJson.scripts.lint,
    packageJson.scripts["format:check"],
    packageJson.scripts["test:node"],
    packageJson.scripts["test:odyssey"],
    "tsc --noEmit",
    "tsc -p tsconfig.helios.json",
    "vite build",
    "node --import tsx scripts/prerender.mts",
    "node --import tsx scripts/prerender-odyssey.mts",
    "node --import tsx scripts/prerender-helios.mts",
    "node --import tsx scripts/prerender-rooms.mts",
    "node --import tsx scripts/prerender-v40.mts",
    "node scripts/secure-storm.mjs dist/storm/index.html dist/storm/index.html",
    packageJson.scripts["test:artifact"],
    "node scripts/check_layout_runtime.mjs",
    "node scripts/check_v36_runtime.mjs",
    packageJson.scripts["test:v40"],
    packageJson.scripts["test:v44"],
    packageJson.scripts["test:v45"],
    packageJson.scripts["test:v46"],
    packageJson.scripts["test:release"],
    "python scripts/public_repo_guard.py",
    "python scripts/check_release_consistency.py",
    "python scripts/check_committed_whitespace.py",
  ]);
  assert.equal(
    expandScript(packageJson.scripts, "verify").filter((command) => command === "vite build").length,
    1,
    "verify must build once before checking the built layout",
  );

  const status = JSON.parse(await read("status.json"));
  const publicStatus = JSON.parse(await read("public/status.json"));
  assert.deepEqual(status, publicStatus);
  const archive = JSON.parse(await read("public/evidence/status-2026-08-28.json"));
  assert.equal(archive.release, "V35 ALL TENS");
  assert.equal(archive.revised, "2026-08-28");
  assert.equal(archive.verified, "2026-08-28");
  assert.equal(archive.expires, "2026-09-27");
  assert.deepEqual(archive.containers, { running: 18, documented: 19, stopped: 1, zeus: null, apollo: null });
  assert.equal(archive.routingVerified, "2026-08-21");
  assert.equal(status.verified, "2026-12-31");
  assert.equal(status.routingVerified, null);
  assert.deepEqual(status.lanes, { public: null, privateCatalog: null });
  assert.equal(await read("dist/status.json"), await read("public/status.json"));
  assert.equal(await read(`dist${status.archive.url}`), await read(`public${status.archive.url}`));
  const receipt = JSON.parse(await read("dist/site-release.json"));
  assert.deepEqual(receipt.evidenceSnapshot, {
    url: "/evidence/status-2026-09-07.json",
    fleetObserved: "2026-09-07",
    observedAtUtc: "2026-09-07T23:14:58.5008542Z",
    routingObserved: null,
  });
});

test("the responsive command poster assets meet their exact dimensions and byte budgets", async () => {
  const expected = [
    ["public/plates/command-desktop.avif", "avif", 1440, 810, 45_000],
    ["public/plates/command-desktop.webp", "webp", 1440, 810, 70_000],
    ["public/plates/command-mobile.avif", "avif", 768, 432, 15_000],
    ["public/plates/command-mobile.webp", "webp", 768, 432, 25_000],
  ];
  let combinedBytes = 0;

  for (const [path, extension, width, height, cap] of expected) {
    const [buffer, metadata] = await Promise.all([readFile(asset(path)), stat(asset(path))]);
    assert.deepEqual(imageDimensions(buffer, extension), { width, height }, `${path} dimensions`);
    assert.ok(metadata.size <= cap, `${path} must be at most ${cap} bytes; received ${metadata.size}`);
    combinedBytes += metadata.size;
  }

  assert.ok(
    combinedBytes <= 155_000,
    `responsive command assets must total at most 155000 bytes; received ${combinedBytes}`,
  );
});

test("the V35 archive preloads only its critical font and responsive AVIF poster", async () => {
  const dom = new JSDOM(await read("command-deck.html"));
  const preloads = [...dom.window.document.querySelectorAll('link[rel="preload"]')];
  const fonts = preloads.filter((link) => link.getAttribute("as") === "font");
  const images = preloads.filter((link) => link.getAttribute("as") === "image");

  assert.deepEqual(
    fonts.map((link) => link.getAttribute("href")),
    ["/fonts/orbitron-900.woff2"],
  );
  for (const font of fonts) {
    assert.equal(font.getAttribute("type"), "font/woff2");
    assert.ok(font.hasAttribute("crossorigin"), `${font.getAttribute("href")} must use anonymous CORS`);
  }

  assert.equal(images.length, 1, "one image format must own responsive poster preload discovery");
  assert.deepEqual(
    {
      href: images[0].getAttribute("href"),
      type: images[0].getAttribute("type"),
      srcset: images[0].getAttribute("imagesrcset"),
      sizes: images[0].getAttribute("imagesizes"),
      priority: images[0].getAttribute("fetchpriority"),
    },
    {
      href: "/plates/command-desktop.avif",
      type: "image/avif",
      srcset: "/plates/command-mobile.avif 768w, /plates/command-desktop.avif 1440w",
      sizes: "100vw",
      priority: "high",
    },
  );
  assert.equal(preloads.length, 2, "WebP, JPEG, and noncritical fonts must not be preloaded");
});

test("the built V35 archive retains its real command deck, critical shell and deferred assets", async () => {
  const dom = new JSDOM(await read("dist/command-deck.html"));
  const document = dom.window.document;
  const roots = [...document.querySelectorAll("#root")];

  assert.equal(roots.length, 1, "the built document must expose exactly one app root");
  assert.equal(roots[0].getAttribute("data-prerendered"), "v35");
  assert.match(roots[0].textContent ?? "", /OWN THE IRON/);
  assert.equal(roots[0].querySelectorAll("section[data-deck]").length, 9);
  assert.ok(roots[0].querySelector('[aria-label="CONTACT deck"]'));
  assert.equal(roots[0].children.length, 1, "the root must contain only the shared React tree");

  const scripts = [...document.querySelectorAll('script[type="module"][src]')];
  const styles = [...document.querySelectorAll('link[rel="stylesheet"][href]')];
  assert.equal(scripts.length, 1);
  assert.equal(styles.length, 0, "the complete stylesheet must wait for intent-aware client activation");
  assert.equal(document.querySelectorAll("style[data-critical-shell]").length, 1);
  assert.match(scripts[0].getAttribute("src") ?? "", /^\/assets\/[\w-]+\.js$/);
  assert.equal(document.querySelector('script[src="/legacy-route.js"]'), null, "archive must not redirect to itself");
  const criticalRoute = document.querySelector("script[data-critical-route]");
  assert.ok(criticalRoute, "the built document must retain the synchronous pre-paint route helper");
  const criticalRouteHash = createHash("sha256")
    .update(criticalRoute.textContent ?? "")
    .digest("base64");
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute("content") ?? "";
  assert.ok(
    csp.includes(`'sha256-${criticalRouteHash}'`),
    "the built pre-paint route helper must retain its exact CSP hash",
  );
  const entryPath = scripts[0].getAttribute("src")?.replace(/^\//, "");
  assert.ok(entryPath);
  const entry = await read(`dist/${entryPath}`);
  assert.equal(entry.match(/assets\/main-[\w-]+\.css/g)?.length, 1);
});

test("the preserved Odyssey document ships the complete V37 story with a usable V35 archive", async () => {
  const archivedDocument = new JSDOM(await read("dist/odyssey.html")).window.document;
  assert.equal(
    archivedDocument.querySelector(".o-evidence-copy .o-text-button").getAttribute("href"),
    "/evidence/status-2026-09-07.json",
  );
  const buildRecordUrl = archivedDocument.querySelector(".o-build-records .o-text-button").getAttribute("href");
  assert.equal(buildRecordUrl, "/evidence/status-2026-09-07.json");
  const buildRecord = JSON.parse(await read(`dist${buildRecordUrl}`));
  assert.equal(buildRecord.verified, "2026-09-07");
  assert.ok(archivedDocument.querySelector(".o-build-records").textContent.includes(buildRecord.verifiedLong));
  for (const entry of ["odyssey.html"]) {
    const document = new JSDOM(await read(`dist/${entry}`)).window.document;
    const root = document.querySelector('#odyssey-root[data-prerendered="odyssey"]');
    assert.ok(root, `${entry} must contain the real server-rendered story`);
    assert.equal(document.querySelectorAll("#odyssey-root").length, 1);
    assert.equal(document.querySelector("#root"), null);
    assert.equal(root.querySelectorAll("h1").length, 1);
    assert.equal(root.querySelectorAll('[role="tab"]').length, 7);
    assert.equal(root.querySelectorAll('[role="tab"][aria-selected="true"]').length, 1);
    assert.match(root.textContent, /THE HUMAN RECKONING/);
    assert.doesNotMatch(root.textContent, /DESIGN PREVIEW|PERSPECTIVE III PREVIEW/);
    assert.match(root.querySelector(".eh-release-mark").textContent, /V37.17.*PERSPECTIVE/);
    assert.match(root.textContent, /28 August 2026/);
    assert.match(root.textContent, /21 August 2026/);
    const contact = root.querySelector('a[href^="mailto:doug@cashio.us?"]');
    assert.ok(contact, "the contact invitation must open a draft for Doug");
    const draft = new URL(contact.href);
    assert.equal(draft.pathname, "doug@cashio.us");
    assert.equal(draft.searchParams.get("subject"), "An idea from Cashio");
    assert.match(draft.searchParams.get("body"), /What I want to build:\n\nMy hardest constraint:/);
    assert.ok(root.querySelector('input[id="eve-command"]'));
    assert.ok(root.querySelector('a[href="/command-deck.html"]'));
    assert.equal(root.querySelectorAll("img:not([width]):not([height])").length, 0);
    assert.equal(root.querySelectorAll("audio[autoplay]").length, 0);
    assert.equal(document.querySelector('link[rel="canonical"]')?.href, "https://cashio.us/");
    const robots = document.querySelector('meta[name="robots"]')?.content ?? "";
    assert.match(robots, /noindex/i, "the archive must not compete with the canonical homepage");
    assert.equal(document.title, "cAshIo V37.17 — Continuum | Doug Cashio");
    const compatibility = document.querySelector("head script#legacy-bookmark-route");
    assert.ok(compatibility, "legacy fragments must be handled before the page activates");
    for (const attr of ["src", "type", "async", "defer"]) assert.equal(compatibility.hasAttribute(attr), false);
    assert.equal(compatibility.textContent, (await read("public/legacy-route.js")).replace(/\r\n?/g, "\n").trim());
    const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content ?? "";
    assert.match(csp, /script-src 'self'/);
    const routeHash = createHash("sha256").update(compatibility.textContent).digest("base64");
    assert.ok(csp.includes(`'sha256-${routeHash}'`), "CSP must authorize only the exact early redirect bytes");
    assert.doesNotMatch(csp.split("script-src ")[1].split(";")[0], /unsafe-inline/);
    assert.doesNotMatch(csp, /unsafe-eval/);
    const modules = [...document.querySelectorAll('script[type="module"][src]')];
    const initialStyles = document.querySelector("head style[data-odyssey-styles]");
    assert.ok(initialStyles, "the first view must paint without a blocking stylesheet request");
    const stylePath = initialStyles.getAttribute("data-odyssey-styles");
    assert.match(stylePath, /^\/assets\/[\w.-]+\.css$/);
    assert.equal(initialStyles.textContent, await read(`dist${stylePath}`));
    assert.ok(Buffer.byteLength(initialStyles.textContent) <= 195_000);
    assert.ok(gzipSync(initialStyles.textContent).byteLength <= 42_000, "initial CSS must retain its transfer budget");
    assert.equal(document.querySelectorAll('head link[rel="stylesheet"]').length, 0);
    assert.ok(modules.length >= 1, "Vite must emit the entrypoint and its shared modules");
    assert.equal(
      new Set(modules.map((script) => script.src)).size,
      modules.length,
      "module scripts must not be duplicated",
    );
    for (const element of [...modules, ...document.querySelectorAll('link[rel="stylesheet"][href]')]) {
      const path = element.getAttribute("src") ?? element.getAttribute("href");
      assert.match(path, /^\/assets\/[\w.-]+\.(?:js|css)$/);
      assert.ok((await stat(asset(`dist${path}`))).size > 0, `${path} must exist in the promoted artifact`);
    }
  }
});

test("V37 release manifests agree without redating the independent evidence archive", async () => {
  const manifest = JSON.parse(await read("public/site-release.json"));
  assert.equal(manifest.experienceVersion, "37.17.0");
  assert.equal(manifest.releaseName, "THE HUMAN RECKONING");
  assert.equal(manifest.visualEdition, "Lensing");
  assert.equal(manifest.featuredExperience, "Lensing Observatory");
  assert.equal(manifest.status, "released");
  assert.equal(manifest.published, true);
  assert.equal(Object.hasOwn(manifest, "previewOf"), false);
  assert.equal(Object.hasOwn(manifest, "previewEdition"), false);
  assert.equal(manifest.entry, "/");
  assert.equal(manifest.legacyEntry, "/command-deck.html");
  assert.deepEqual(manifest.evidenceArchive, {
    release: "V35 ALL TENS",
    fleetObserved: "2026-08-28",
    routingObserved: "2026-08-21",
  });
  assert.deepEqual(JSON.parse(await read("public/event-horizon-release.json")), manifest);
  for (const name of ["site-release.json", "event-horizon-release.json", "status.json", "legacy-route.js"])
    assert.equal(await read(`dist/${name}`), await read(`public/${name}`));
});

test("all five cinematic films stay optional and ship their approved local media intact", async () => {
  for (const [name, folder, filmCap, minimumHeight] of [
    ["orbital-arrival", "lensing", 2_000_000, 720],
    ["gate-awakens", "lensing", 2_000_000, 720],
    ["signature-awakens", "celestial", 3_000_000, 700],
    ["lightwake-awakens", "lightwake", 4_000_000, 720],
    ["inner-light", "sanctuary", 6_000_000, 720],
  ]) {
    const film = `assets/${folder}/${name}.mp4`;
    const poster = `assets/${folder}/${name === "lightwake-awakens" ? "lightwake" : name}-poster.webp`;
    for (const [path, cap] of [
      [film, filmCap],
      [poster, 100_000],
    ]) {
      const original = await readFile(asset(`public/${path}`));
      assert.ok(original.length > 0 && original.length <= cap, `${path} exceeds its optional media budget`);
      assert.deepEqual(original, await readFile(asset(`dist/${path}`)), `${path} must retain its approved bytes`);
    }
    const video = await readFile(asset(`public/${film}`));
    const boxes = [];
    for (let offset = 0; offset < video.length;) {
      assert.ok(offset + 8 <= video.length, `${name} must contain complete MP4 box headers`);
      const size = video.readUInt32BE(offset);
      assert.ok(size >= 8 && offset + size <= video.length, `${name} must contain bounded MP4 boxes`);
      boxes.push(video.toString("ascii", offset + 4, offset + 8));
      offset += size;
    }
    assert.equal(boxes[0], "ftyp");
    assert.ok(boxes.includes("moov") && boxes.includes("mdat"));
    assert.ok(
      boxes.indexOf("moov") < boxes.indexOf("mdat"),
      `${name} metadata must precede media for immediate playback`,
    );
    const dimensions = imageDimensions(await readFile(asset(`public/${poster}`)), "webp");
    assert.ok(
      dimensions.width >= 1280 && dimensions.height >= minimumHeight,
      `${name} poster must retain a clear full-size still`,
    );
  }
  for (const entry of ["odyssey.html"]) {
    const document = new JSDOM(await read(`dist/${entry}`)).window.document;
    const root = document.querySelector("#odyssey-root");
    assert.equal(root.querySelectorAll("video").length, 0, "film must mount only after the visitor opens it");
    assert.equal(root.querySelectorAll("button.lens-film-link").length, 1, "the optional film needs a real launcher");
    assert.equal(document.querySelectorAll('link[rel="preload"][as="video"]').length, 0);
    const earlyAssets = [
      ...document.querySelectorAll('script[src], link[rel="modulepreload"], link[rel="preload"]'),
    ].flatMap((element) => {
      const urls = [element.getAttribute("src"), element.getAttribute("href")].filter(Boolean);
      const responsive = element.getAttribute("imagesrcset");
      if (responsive) urls.push(...responsive.split(",").map((candidate) => candidate.trim().split(/\s+/)[0]));
      assert.ok(urls.length > 0, "every early asset must identify its actual resource candidates");
      return urls.map((url) => new URL(url, "https://cashio.us/").pathname);
    });
    assert.ok(
      earlyAssets.every((path) => !path.includes("lensing-film") && !path.endsWith(".mp4") && !path.endsWith(".gif")),
      "the film remains a lazy, visitor-requested download",
    );
    const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
    assert.match(
      csp,
      /(?:^|;)\s*media-src 'self' blob:(?:;|$)/,
      "cinematic media permits same-origin files and local seekable blobs, with no external media origins",
    );
  }
});

test("Sanctuary chapter stills preserve clear frames without eager media delivery", async () => {
  for (const name of ["threshold", "awakening", "revelation"]) {
    const relative = `assets/sanctuary/${name}.webp`;
    const source = await readFile(asset(`public/${relative}`));
    assert.deepEqual(imageDimensions(source, "webp"), { width: 320, height: 180 });
    assert.ok(source.length <= 25000, `${name} chapter preview exceeds its delivery budget`);
    assert.deepEqual(source, await readFile(asset(`dist/${relative}`)));
    for (const entry of ["dist/index.html", "dist/odyssey.html"])
      assert.ok(!(await read(entry)).includes(relative), "chapter stills must remain inside the lazy cinema");
  }
});

test("responsive Celestial identity assets retain their approved bytes within delivery budgets", async () => {
  for (const [name, cap] of [
    ["celestial-420.webp", 20_000],
    ["celestial-840.webp", 60_000],
    ["celestial-1680.webp", 150_000],
    ["celestial-signature.gif", 1_600_000],
  ]) {
    const original = await readFile(asset(`public/brand/${name}`));
    assert.ok(original.length > 0 && original.length <= cap, `${name} exceeds its delivery budget`);
    assert.deepEqual(original, await readFile(asset(`dist/brand/${name}`)));
  }
  const document = new JSDOM(await read("dist/odyssey.html")).window.document;
  const logo = document.querySelector(".cashio-brand-mark img");
  assert.ok(logo?.getAttribute("srcset").includes("celestial-1680.webp"));
  assert.equal(
    document.querySelectorAll('img[src$=".gif"]').length,
    0,
    "GIF export must not override motion preferences",
  );
});

test("legacy deck links preserve their exact query and fragment while V37 study links remain on the homepage", async () => {
  const script = await read("public/legacy-route.js");
  const search = "?source=shared&return=%2Fproof";
  for (const hash of [
    "#deck=snapshot",
    "#deck=grid",
    "#deck=routing",
    "#deck=iron",
    "#deck=lineage",
    "#deck=builds&article=7",
    "#deck=operator",
    "#deck=eve",
    "#deck=contact",
    "",
    "#top",
    "#build=signal",
    "#observatory",
    "#operator",
  ]) {
    const redirects = [];
    const location = { hash, search, replace: (target) => redirects.push(target) };
    vm.runInNewContext(script, { window: { location } });
    assert.deepEqual(redirects, hash.startsWith("#deck=") ? [`/command-deck.html${search}${hash}`] : [], hash);
  }
});

test("original Odyssey artwork meets responsive dimensions and transfer budgets", async () => {
  for (const name of ["orbit", "sanctuary"]) {
    for (const [width, height, cap] of [
      [800, 450, 25_000],
      [1672, 941, 65_000],
    ]) {
      const path = `public/odyssey/${name}-${width}.avif`;
      const buffer = await readFile(asset(path));
      assert.deepEqual(imageDimensions(buffer, "avif"), { width, height });
      assert.ok(buffer.length <= cap, `${path} exceeds its transfer budget`);
    }
  }
});

test("V37 artwork preload matches its real responsive picture and remains bounded", async () => {
  const dom = new JSDOM(await read("dist/odyssey.html"));
  const preload = dom.window.document.querySelector('link[rel="preload"][as="image"]');
  const source = dom.window.document.querySelector('.o-hero-art source[type="image/avif"]');
  assert.equal(preload.getAttribute("imagesrcset"), source.getAttribute("srcset"));
  assert.equal(preload.getAttribute("imagesizes"), source.getAttribute("sizes"));
  for (const name of ["orbit-aurora", "sanctuary"]) {
    for (const [width, height, budget] of [
      [800, 450, 30_000],
      [1200, 675, 55_000],
      [1672, 941, 85_000],
    ]) {
      const path = `public/odyssey/${name}-v37-${width}.avif`;
      const buffer = await readFile(asset(path));
      assert.deepEqual(imageDimensions(buffer, "avif"), { width, height });
      assert.ok(buffer.length <= budget, `${path} exceeds the high-fidelity artwork budget`);
      assert.deepEqual(buffer, await readFile(asset(path.replace("public/", "dist/"))));
    }
  }
});

test("public metadata and redirect fallback keep fleet and routing provenance distinct", async () => {
  const fleetExpected = ["28 August 2026", "18/19 AT 28 AUG PROBE", "DATED EXPORT"];
  const routingExpected = "ROUTING INVENTORY 21 AUGUST 2026";
  for (const path of ["command-deck.html", "public/lab.html"]) {
    const text = (await read(path)).replace(/\s+/g, " ");
    for (const marker of fleetExpected) assert.match(text, new RegExp(marker), `${path} must include ${marker}`);
    assert.match(text, new RegExp(routingExpected), `${path} must preserve the routing inventory date`);
    assert.doesNotMatch(text, /19(?:\/| of )19|\bCURRENT\b|\bonline\b/i, path);
    assert.doesNotMatch(text, /Proxmox|36 private|Zeus 12\/13|Apollo 6\/6/i, path);
    assert.match(text, /private catalog count.*withheld/i, path);
  }
});

test("release checklist separates the fresh fleet export from routing provenance and names V34 installation", async () => {
  const template = await read(".github/pull_request_template.md");
  assert.match(template, /28 August 2026[^\r\n]*18\/19 containers[^\r\n]*2 hosts online/);
  assert.match(template, /21 August 2026[^\r\n]*10 public lanes[^\r\n]*private catalog count[^\r\n]*withheld/);
  assert.doesNotMatch(template, /21 August 2026[^\r\n]*(?:19\/19|containers)/);

  const workflow = await read(".github/workflows/public-safety.yml");
  assert.match(workflow, /- name: Install dependencies/);
  assert.doesNotMatch(workflow, /- name: Install V33 dependencies/);
});

test("Pages refuses artifact upload unless GitHub Actions owns the Pages source after every release gate", async () => {
  const packageJson = JSON.parse(await read("package.json"));
  const workflow = await read(".github/workflows/pages.yml");
  assert.match(workflow, /node-version:\s*22/);
  assert.match(workflow, /python-version:\s*["']3\.12["']/);
  assert.match(workflow, /fetch-depth:\s*0/);
  assert.equal(
    packageJson.scripts["check:layout:runtime:pinned"],
    "node scripts/check_layout_runtime.mjs --expected-browser-major=147",
  );
  assert.match(workflow, /browser-actions\/setup-chrome@48ad923757ca74d66703209fe939badbdf80f2f4/);
  assert.match(workflow, /chrome-version:\s*["']?147\.0\.7727\.57["']?/);
  assert.match(workflow, /CHROME_PATH:\s*\$\{\{\s*steps\.setup_chrome\.outputs\.chrome-path\s*\}\}/);
  assert.match(workflow, /npm run check:layout:runtime:pinned/);
  assert.equal(
    packageJson.scripts["check:v36:runtime:pinned"],
    "node scripts/check_v36_runtime.mjs --expected-browser-major=147",
  );
  assert.match(workflow, /npm run check:v36:runtime:pinned/);

  const workflowOnlySourceGuard = 'test "$(gh api "repos/${GITHUB_REPOSITORY}/pages" --jq .build_type)" = "workflow"';
  const buildJob = workflow.slice(workflow.indexOf("  build:"), workflow.indexOf("  deploy:"));
  const deployJob = workflow.slice(workflow.indexOf("  deploy:"));
  const missingWorkflowOnlyControls = [
    workflow.includes("permissions: {}") &&
    /permissions:\s*\n\s+contents:\s*read\s*\n\s+pages:\s*read/.test(buildJob) &&
    /permissions:\s*\n\s+pages:\s*write\s*\n\s+id-token:\s*write/.test(deployJob)
      ? null
      : "least-sufficient job permissions",
    workflow.includes("GH_TOKEN: ${{ github.token }}") ? null : "job token",
    workflow.includes(workflowOnlySourceGuard) ? null : "workflow-only Pages source guard",
    workflow.includes("actions/configure-pages@983d7736d9b0ae728b81ab479565c72886d7745b") ? null : "configure-pages v5",
    workflow.includes("actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9")
      ? null
      : "upload-pages-artifact v5",
    /actions\/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9[\s\S]{0,280}include-hidden-files:\s*true/.test(
      workflow,
    )
      ? null
      : "hidden Pages artifact inclusion",
  ].filter(Boolean);
  assert.deepEqual(missingWorkflowOnlyControls, []);
  assert.doesNotMatch(workflow, /actions\/upload-pages-artifact@v[34]/);
  assert.doesNotMatch(workflow, /jekyll/i);
  assertOrdered(
    workflow,
    [
      ...requiredPagesCommands,
      workflowOnlySourceGuard,
      "actions/configure-pages@983d7736d9b0ae728b81ab479565c72886d7745b",
    ],
    "actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9",
    "Pages",
  );
});

test("Public Site Safety preserves report upload and enforcement after every gate", async () => {
  const workflow = await read(".github/workflows/public-safety.yml");
  assert.match(workflow, /node-version:\s*22/);
  assert.match(workflow, /python-version:\s*["']3\.12["']/);
  assert.match(workflow, /fetch-depth:\s*0/);
  assertOrdered(workflow, requiredPagesCommands, "Upload safety report", "Public Site Safety");
  assert.match(workflow, /chrome-version:\s*["']?147\.0\.7727\.57["']?/);
  const upload = workflow.indexOf("Upload safety report");
  const enforcement = workflow.indexOf("Enforce validation results");
  assert.ok(upload >= 0 && enforcement > upload, "report upload must precede fail-closed enforcement");
  assert.match(workflow, /path:\s*public-safety-report\.txt/);
  assert.match(workflow, /if:\s*always\(\)/);
  const enforcementBlock = workflow.slice(enforcement);
  for (const step of [
    "install",
    "lint",
    "format",
    "node_tests",
    "odyssey_tests",
    "build",
    "artifact_tests",
    "layout_runtime",
    "v36_runtime",
    "helios_runtime",
    "release_tests",
    "safety_scan",
    "release_consistency",
    "python_syntax",
    "whitespace",
  ]) {
    assert.match(enforcementBlock, new RegExp(`steps\\.${step}\\.outcome != 'success'`));
  }
});

test("tag publication derives its version from software metadata and validates one built artifact before publishing", async () => {
  const workflow = await read(".github/workflows/release.yml");
  assert.match(workflow, /require\('\.\/package\.json'\)\.version\.split\('\.'\)\[0\]/);
  assert.doesNotMatch(workflow, /EXPECTED_TAG[^\n]*status\.json/);
  assert.ok(workflow.includes("require('./public/v40/site-release.json').visualEdition"));
  assert.equal((workflow.match(/--title "\$GITHUB_REF_NAME · cAshIo \$EDITION"/g) ?? []).length, 2);
  assert.doesNotMatch(workflow, /Mostly Harmless/);
  assert.match(workflow, /node-version:\s*22/);
  assertOrdered(workflow, requiredWorkflowCommands, "gh release create", "GitHub Release");
  assert.equal((workflow.match(/run: npm run build/g) ?? []).length, 1);
});

test("Helios release identity, signature assets and compatibility receipts agree", async () => {
  const release = JSON.parse(await read("public/v38/site-release.json"));
  assert.equal(release.experienceVersion, "39.8.0");
  assert.equal(release.releaseName, "FIRST LIGHT");
  assert.equal(release.entry, "/");
  assert.equal(release.published, true);
  assert.equal(await read("dist/v38/site-release.json"), await read("public/v38/site-release.json"));
  for (const name of ["site-release.json", "event-horizon-release.json"]) {
    const compatibility = JSON.parse(await read(`dist/${name}`));
    assert.deepEqual(compatibility.frontDoor, {
      entry: "/",
      experienceVersion: currentRelease.experienceVersion,
      visualEdition: currentRelease.visualEdition,
      receipt: "/v40/site-release.json",
    });
  }
  const evidence = JSON.parse(await read("public/v38/status.json"));
  assert.equal(release.evidenceSnapshot.observedAtUtc, evidence.provenance.observedAtUtc);
  const doc = new JSDOM(await read("dist/v39/index.html")).window.document;
  assert.match(doc.querySelector('meta[name="robots"]').content, /noindex/);
  assert.doesNotMatch(doc.body.textContent, /Unpublished refinement/);
  assert.match(doc.body.textContent, /V39\.8 · First Light · Directed by Doug Cashio · October 3, 2026/);
  const releaseDay = new Date(`${release.releaseDate}T00:00:00Z`);
  const longDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(releaseDay);
  assert.equal(FLEET.pageRevised, longDate, "console help and release receipt share the interface date");
  assert.match(doc.body.textContent, new RegExp(`Page updated\\s*·\\s*${longDate}`));
  const observedDate = (value) =>
    new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
      new Date(value),
    );
  assert.equal(FLEET.auditLong, observedDate(evidence.provenance.auditCollectedAtUtc));
  assert.equal(FLEET.consoleBriefLong, observedDate(evidence.orchestration.dshAgentsBriefDate + "T00:00:00Z"));
  const current = evidence.orchestration;
  assert.equal(FLEET.hermes.jobs, current.hermesJobsEnabled);
  assert.equal(FLEET.hermes.records, current.hermesJobRecords);
  assert.equal(FLEET.hermes.observedLong, observedDate(current.hermesJobsObservedAtUtc));
  assert.equal(FLEET.atlas.observedLong, observedDate(current.atlasConfigurationObservedAtUtc));
  assert.equal(FLEET.atlas.context, current.atlasActiveContext);
  assert.equal(FLEET.backups.checkedLong, observedDate(current.backups.checkedAtUtc));
  const previous = JSON.parse(await read("public/evidence/status-2026-09-24.json"));
  assert.equal(previous.verified, "2026-09-24");
  assert.equal(previous.orchestration.hermesJobsEnabled, 58);
  assert.equal(previous.orchestration.hermesJobRecords, 60);
  assert.equal(previous.provenance.auditCollectedAtUtc, "2026-09-18T22:53:54Z");
  const job = JSON.parse(await read("public/evidence/console-snapshot-2026-10-03.json"));
  assert.equal(job.executingSystem, "DeepSeek Harness operations tooling");
  assert.equal(job.liveRestorePerformed, false);
  assert.equal(job.outputExcerpt.length, 3);
  assert.match(job.encryptedSha256, /^[a-f0-9]{64}$/);
  assert.equal(job.restoredFilesVerified, 990);
  assert.match(
    doc.querySelector("#snapshot-story").textContent.replace(/\s+/g, " "),
    /not recovery of a running system/,
  );
  assert.ok(doc.querySelector('#snapshot-story a[href="/evidence/console-snapshot-2026-10-03.json"]'));
  assert.deepEqual(JSON.parse(await read("dist/evidence/status.json")), JSON.parse(await read("status.json")));
  assert.ok(
    (await read("README.md")).startsWith(`# cAshIo ${currentVersionLabel} · ${currentRelease.presentation.name}`),
  );
  assert.equal((await read("CHANGELOG.md")).match(/^## (V[\d.]+)/m)?.[1], `V${currentRelease.experienceVersion}`);
  const sitemap = new JSDOM(await read("dist/sitemap.xml"), { contentType: "application/xml" }).window.document;
  const home = [...sitemap.querySelectorAll("url")].find(
    (entry) => entry.querySelector("loc")?.textContent === "https://cashio.us/",
  );
  assert.equal(home?.querySelector("lastmod")?.textContent, currentRelease.updatedDate);
  // Platinum updates the page's standalone mark; the Forge retains artwork registered to its original circuit paths.
  assert.equal(doc.querySelector("#sig-art").getAttribute("src"), "/brand/platinum/signature-1680.webp");
  assert.ok((await read("src/odyssey/brand-mark.tsx")).includes("/brand/celestial-1680.webp 1680w"));
  assert.equal(
    doc.querySelector('#sigplate a[href="#signature"]').textContent.trim(),
    "Explore the celestial signature in 3D →",
  );
  for (const ext of ["webp", "jpg"]) {
    const relative = `v38/assets/celestial.${ext}`;
    assert.deepEqual(await readFile(asset(`dist/${relative}`)), await readFile(asset(`public/${relative}`)));
  }
});

test("The V39 archive ships Helios directly, with bounded compatibility routing and a complete static invitation", async () => {
  const document = new JSDOM(await read("dist/v39/index.html")).window.document;
  assert.equal(document.querySelector('link[rel="canonical"]').href, "https://cashio.us/v39/");
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.equal(document.querySelectorAll(".studio-card").length, 0, "room payload is deferred");
  for (const id of ["starship", "principles", "studios", "heritage"]) {
    assert.ok(document.querySelector(`.room-card[href="/rooms/${id}/"][data-room-route="#${id}"]`));
    assert.equal(document.querySelector(`#${id}`).getAttribute("data-room-state"), "idle");
    const reading = new JSDOM(await read(`dist/rooms/${id}/index.html`)).window.document;
    assert.equal(reading.querySelectorAll("script").length, 0, "reading edition needs no JavaScript");
    assert.equal(reading.querySelectorAll("h1").length, 1);
    assert.ok(reading.querySelector(`a[href="/rooms/${id}/interactive/"]`));
    assert.ok(reading.querySelector('.room-end a[href="/#worlds"]'), "the way back lands on the V44 worlds station");
    assert.equal(reading.querySelectorAll('a[href^="/v39/"]').length, 0);
    const interactive = new JSDOM(await read(`dist/rooms/${id}/interactive/index.html`)).window.document;
    assert.equal(interactive.querySelectorAll('script[type="module"][src]').length, 1);
    // The passage script is the last thing in the head, after every stylesheet, so the browser has the styles
    // that opt the room into the passage before it starts the body. The visitor's text size is the third script,
    // in the head so the room opens at the chosen size.
    assert.equal(interactive.querySelectorAll("script").length, 3);
    assert.equal(interactive.head.querySelectorAll('script[src="/v45/text-size.js?v=1"]').length, 1);
    assert.equal(interactive.head.lastElementChild.getAttribute("src"), "/passage.js");
    assert.equal(interactive.querySelectorAll("body link[rel=stylesheet]").length, 0);
    assert.equal(interactive.querySelectorAll('a[href^="/v39/"]').length, 0);
    assert.ok(interactive.querySelector('a[href="/#worlds"]'));
    for (const image of reading.querySelectorAll("img"))
      assert.ok((await stat(asset(`dist${image.getAttribute("src")}`))).size > 0);
    if (id === "studios") {
      assert.equal(reading.querySelectorAll(".studio-card").length, 6);
      assert.equal(reading.querySelectorAll(".studio-library a").length, 6);
      // Film deep links open the preserved V43 player directly rather than bouncing through the V44 front door.
      assert.ok(reading.querySelector('.studio-library a[href="/v43/#film=intro"]'));
      assert.ok(reading.querySelector('.studio-paths a[href="#zenith-heading"]'));
      assert.ok(reading.querySelector('.studio-paths a[href="#studio-worlds"]'));
    }
  }
  assert.equal(document.querySelector("#odyssey-root"), null);
  assert.equal(document.querySelector('meta[http-equiv="refresh"]'), null);
  for (const image of document.querySelectorAll("img")) {
    assert.ok(image.getAttribute("src").startsWith("/"), "the new root cannot reinterpret asset paths");
    assert.ok((await stat(asset(`dist${image.getAttribute("src")}`))).size > 0);
  }
  const styles = document.querySelector('link[rel="stylesheet"][data-helios-styles]');
  assert.ok(styles, "the complete stylesheet is independently cacheable");
  assert.equal(styles.getAttribute("href"), styles.getAttribute("data-helios-styles"));
  assert.match(styles.getAttribute("href"), /^\/assets\/[\w.-]+\.css$/);
  assert.equal(document.querySelector("style[data-helios-styles]"), null);
  assert.ok(gzipSync(await read(`dist${styles.getAttribute("href")}`)).byteLength <= 19000);
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  assert.doesNotMatch(csp.split("script-src ")[1].split(";")[0], /unsafe-inline|unsafe-eval/);
  for (const script of document.querySelectorAll("script:not([src])")) {
    const hash = createHash("sha256").update(script.textContent).digest("base64");
    assert.ok(csp.includes(`'sha256-${hash}'`));
  }
  const sitemap = new JSDOM(await read("dist/sitemap.xml"), { contentType: "application/xml" }).window.document;
  const locations = [...sitemap.querySelectorAll("loc")].map((element) => element.textContent);
  assert.equal(new Set(locations).size, locations.length, "canonical sitemap entries must be unique");
  assert.equal(locations[0], "https://cashio.us/");
  assert.ok(locations.every((location) => location !== "https://cashio.us/v38/"));
  const alias = new JSDOM(await read("dist/v38/index.html")).window.document;
  assert.match(alias.querySelector('meta[name="robots"]').content, /noindex/);
  assert.ok(alias.querySelector('script[src="/helios-entry.js"]'));
  assert.ok(alias.querySelector('a[href="/"]'), "a no-JavaScript return remains available");
  assert.equal(
    document.querySelector('a[href="/odyssey.html"]').closest("details").querySelector("summary").textContent,
    "Version history",
  );
});

test("Zenith ships only the fifteen web films, with complete routes and reading-edition links", async () => {
  const clips = Object.assign({}, ...ZENITH_COLLECTIONS.map((collection) => collection.clips));
  assert.equal(Object.keys(clips).length, 15);
  assert.deepEqual(Object.keys(clips).sort(), ZENITH_FILM_IDS.map((id) => `zenith-${id}`).sort());
  assert.equal(isZenithFilm("#film=zenith-missing"), false);
  const reading = new JSDOM(await read("dist/rooms/studios/index.html")).window.document;
  const links = [...reading.querySelectorAll(".zenith-index a")].map((link) => link.getAttribute("href"));
  assert.deepEqual(
    links.sort(),
    Object.keys(clips)
      .map((id) => `/v43/#film=${id}`)
      .sort(),
  );
  const files = await readdir(asset("dist/assets/zenith"));
  assert.equal(files.length, 30, "only fifteen films and their fifteen stills are published");
  for (const [id, clip] of Object.entries(clips)) {
    assert.equal(isZenithFilm(`#film=${id}`), true);
    const video = await readFile(asset(`dist${clip.film}`));
    assert.ok(video.length < 4 * 1024 * 1024, "each web film stays below four MiB");
    assert.ok(video.indexOf(Buffer.from("moov")) < video.indexOf(Buffer.from("mdat")), "MP4 metadata comes first");
    const poster = await readFile(asset(`dist${clip.poster}`));
    assert.ok(poster.length < 60 * 1024, "still invitation stays small");
    assert.deepEqual(imageDimensions(poster, "webp"), { width: 1280, height: 720 });
  }
  assert.equal(clips["zenith-threshold"].loopable, false, "portal journeys play once");
  assert.equal(clips["zenith-portal-arrival"].loopable, false);
});

test("Versioned Helios artwork and fonts preserve their bytes and share one cache identity", async () => {
  const versions = JSON.parse(await read("dist/v38/asset-versions.json"));
  const doc = new JSDOM(await read("dist/v39/index.html")).window.document;
  for (const [source, entry] of Object.entries(versions)) {
    const original = await readFile(asset(`public${source}`));
    const shipped = await readFile(asset(`dist${entry.url}`));
    assert.deepEqual(shipped, original, "fingerprinting cannot alter canonical artwork");
    assert.equal(entry.sha256, createHash("sha256").update(shipped).digest("hex"));
    assert.ok(entry.url.includes(entry.sha256.slice(0, 16)), "cache identity must match delivered bytes");
  }
  assert.equal(doc.querySelector("#fallback").getAttribute("src"), versions["/v38/assets/orbit.webp"].url);
  for (const font of ["unbounded-latin", "instrument-latin"]) {
    const version = versions[`/v38/fonts/${font}.woff2`].url;
    assert.ok(doc.querySelector(`link[rel="preload"][href="${version}"]`));
    assert.ok(
      (await read(`dist${doc.querySelector("link[data-helios-styles]").getAttribute("href")}`)).includes(version),
      "preload and font-face request the same version",
    );
  }
  assert.ok(!Object.keys(versions).some((source) => source.endsWith(".json")), "dated evidence remains refreshable");
});

test("current pages, archives and shipped controllers withhold the home city", async () => {
  const bundles = (await readdir(asset("dist/assets"))).filter((name) => name.endsWith(".js"));
  for (const path of [
    "index.html",
    "odyssey.html",
    "command-deck.html",
    "command.html",
    ...bundles.map((name) => `assets/${name}`),
  ]) {
    assert.doesNotMatch(await read(`dist/${path}`), /pensacola/i, path);
  }
});

test("the repository tracks no link and nothing named node_modules, so a build is stamped from a clean tree", async () => {
  const { execFileSync } = await import("node:child_process");
  const root = new URL("../", import.meta.url);
  const entries = execFileSync("git", ["ls-files", "-s"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [meta, path] = line.split("\t");
      return { mode: meta.split(" ")[0], path };
    });
  assert.ok(entries.length > 100, "the tracked file list must be readable");
  assert.deepEqual(
    entries.filter(({ mode }) => mode === "120000").map(({ path }) => path),
    [],
  );
  assert.deepEqual(
    entries.filter(({ path }) => path.split("/").includes("node_modules")).map(({ path }) => path),
    [],
  );
  assert.match(await read(".gitignore"), /^node_modules$/m);
});
