// Prepares a refresh of the published record from one observation file.
//
//   node scripts/refresh-record.mjs <observation.json>            shows what would change
//   node scripts/refresh-record.mjs <observation.json> --write    makes the changes
//
// The observation is the fleet's own public export, in the shape of public/status.json. This tool checks it, keeps
// the record it replaces under public/evidence/, installs the new one in the three places the export lives, and
// moves every date and count that must follow it. It publishes nothing: the result is a set of changed files for a
// person to review, with the release notes and the release receipt's own identity left for that person to write.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { checkStatus, longDate } from "./v44-status.mjs";

const COPIES = ["status.json", "public/status.json", "public/evidence/status.json"];
const RECEIPT = "public/v40/site-release.json";
const SITEMAP = "public/sitemap.xml";
const GATES = "tests/release-gates.test.mjs";
const LIVE_CHECK = "scripts/check_v36_runtime.mjs";
const README = "README.md";
const PAGE = "index.html";
/** Every file the tool reads. The record's three copies must exist; the rest must be in the shape it knows. */
export const FILES = [...COPIES, RECEIPT, SITEMAP, GATES, LIVE_CHECK, README, PAGE];

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** Details that never belong in a public record: addresses, hardware ids, guest ids and local host names. */
const PRIVATE = [
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/, "an IP address"],
  [/\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b/i, "a hardware address"],
  [/\b(?:CT|VM|vmid|ctid)\s*[:#]?\s*\d{2,}\b/i, "a guest id"],
  [/\b[a-z0-9-]+\.(?:lan|local|home|internal|arpa)\b/i, "a local host name"],
];

/** Replaces exactly one match, and refuses when the text is not in the shape this tool knows. */
function swap(text, pattern, replacement, what) {
  const found = text.match(
    new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`),
  );
  if (!found || found.length !== 1)
    throw new Error(`${what}: expected one place to change and found ${found ? found.length : 0}`);
  return text.replace(pattern, replacement);
}

/** "2026-12-10T17:02:49-06:00" as "5:02 PM", read from the text so the machine's own time zone cannot move it. */
function clock(local) {
  const m = String(local).match(/T(\d{2}):(\d{2})/);
  if (!m) throw new Error("the observation does not say when it was made in Central time");
  const hour = Number(m[1]);
  return `${hour % 12 || 12}:${m[2]} ${hour < 12 ? "AM" : "PM"}`;
}

/** The checks the build makes on a record, and the ones that matter before it replaces another. */
export function checkObservation(next, current, today) {
  // Its date comes first, so an old or a future observation is refused for what it is and not for a date inside it.
  longDate(next.verified);
  if (next.verified > today) throw new Error(`the observation is dated ${next.verified}, after today, ${today}`);
  if (next.verified < current.verified)
    throw new Error(`the observation of ${next.verified} is older than the record of ${current.verified}`);
  checkStatus(next);
  if (next.schemaVersion !== 2 || next.status !== "dated-export")
    throw new Error("the observation is not a dated export in the current schema");
  const made = next.provenance?.observedAtAmericaChicago;
  if (typeof made !== "string" || made.slice(0, 10) !== next.verified)
    throw new Error("the observation's Central time does not fall on its verified date");
  if (typeof next.verifiedLong !== "string" || !next.verifiedLong.includes(String(Number(next.verified.slice(8)))))
    throw new Error("the observation's long date does not match its verified date");
  for (const key of ["running", "documented", "stopped"])
    for (const group of ["containers", "virtualMachines"])
      if (!Number.isSafeInteger(next[group]?.[key]) || next[group][key] < 0)
        throw new Error(`the observation has no whole count for ${group}.${key}`);
  for (const group of ["containers", "virtualMachines"])
    if (next[group].running + next[group].stopped !== next[group].documented)
      throw new Error(`the observation's ${group} counts do not add up`);
  const text = JSON.stringify(next);
  for (const [pattern, what] of PRIVATE)
    if (pattern.test(text))
      throw new Error(`the observation carries ${what}; a public record holds counts and kinds only`);
  return next;
}

/**
 * Works out every change a new record calls for. It reads nothing and writes nothing: `files` maps each path in
 * FILES to its text, and the answer maps each path that changes to its new text.
 *
 * @param {Record<string, string>} files
 * @param {any} next the observation
 * @param {string} today an ISO date, so the observation cannot come from the future
 * @returns {{ changes: Record<string, string>, notes: string[], left: string[] }}
 */
export function planRefresh(files, next, today) {
  const current = JSON.parse(files[COPIES[0]]);
  for (const copy of COPIES)
    if (files[copy] !== files[COPIES[0]]) throw new Error(`${copy} is not identical to ${COPIES[0]}`);
  checkObservation(next, current, today);
  const fresh = json(next);
  if (fresh === files[COPIES[0]])
    return { changes: {}, notes: ["The record on the page is already this observation."], left: [] };
  /** @type {Record<string, string>} */
  const changes = {};
  const notes = [];
  const was = current.verified,
    now = next.verified;

  if (now !== was) {
    const kept = `public/evidence/status-${was}.json`;
    changes[kept] = files[COPIES[0]];
    notes.push(`The record of ${longDate(was)} is kept at ${kept}.`);
  } else notes.push(`A second observation of ${longDate(now)} replaces the first; no earlier record is displaced.`);
  for (const copy of COPIES) changes[copy] = fresh;
  notes.push(`The record of ${longDate(now)} is installed in ${COPIES.length} places.`);

  const receipt = JSON.parse(files[RECEIPT]);
  if (receipt.evidenceSnapshot?.fleetObserved !== was)
    throw new Error(`${RECEIPT} does not name the record of ${was} as its evidence`);
  receipt.evidenceSnapshot.fleetObserved = now;
  changes[RECEIPT] = json(receipt);

  const quoted = (iso) => new RegExp(`"${iso}"`);
  // The sitemap says when the front door last changed. A newer record changes it; an older date there is moved up,
  // and a later one, from a release made since, is left alone.
  const front = /(<loc>https:\/\/cashio\.us\/<\/loc>\s*<lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/;
  const dated = files[SITEMAP].match(front);
  if (!dated) throw new Error(`${SITEMAP} front door date: expected one place to change and found 0`);
  if (dated[2] < now) changes[SITEMAP] = files[SITEMAP].replace(front, `$1${now}$3`);
  let gates = files[GATES];
  gates = swap(
    gates,
    new RegExp(`(evidenceSnapshot\\.fleetObserved, )"${was}"`),
    `$1"${now}"`,
    `${GATES} receipt date`,
  );
  gates = swap(
    gates,
    new RegExp(`(assert\\.equal\\(status\\.verified, )"${was}"`),
    `$1"${now}"`,
    `${GATES} record date`,
  );
  changes[GATES] = gates;

  let live = files[LIVE_CHECK];
  live = swap(
    live,
    new RegExp(`(currentEvidence\\.verified, )${quoted(was).source}`),
    `$1"${now}"`,
    `${LIVE_CHECK} date`,
  );
  live = swap(
    live,
    /(currentEvidence\.containers, \{\s*running: )\d+(,\s*documented: )\d+(,\s*stopped: )\d+/,
    `$1${next.containers.running}$2${next.containers.documented}$3${next.containers.stopped}`,
    `${LIVE_CHECK} container counts`,
  );
  live = swap(
    live,
    /(currentEvidence\.virtualMachines, \{ running: )\d+(, documented: )\d+(, stopped: )\d+/,
    `$1${next.virtualMachines.running}$2${next.virtualMachines.documented}$3${next.virtualMachines.stopped}`,
    `${LIVE_CHECK} virtual machine counts`,
  );
  changes[LIVE_CHECK] = live;

  let readme = files[README];
  readme = swap(
    readme,
    /(The verified record is the read only observation of \*\*)[A-Z][a-z]+ \d{1,2}, \d{4}(\*\*, made at )\d{1,2}:\d{2} [AP]M( Central)/,
    `$1${next.verifiedLong}$2${clock(next.provenance.observedAtAmericaChicago)}$3`,
    `${README} record sentence`,
  );
  if (next.cluster.quorate !== true)
    throw new Error(
      `${README} says the cluster is quorate and this observation does not: that sentence needs a person`,
    );
  readme = swap(
    readme,
    /(They report )\d+( running containers out of )\d+(, )\d+( running virtual machines out of )\d+(, and )\d+( hosts answering)/,
    `$1${next.containers.running}$2${next.containers.documented}$3${next.virtualMachines.running}$4${next.virtualMachines.documented}$5${next.cluster.hostsOnline}$6`,
    `${README} counts sentence`,
  );
  readme = swap(
    readme,
    /(The backup source listed )\d+( snapshots and reported successful integrity verification for )\d+( of )\d+( latest reported guest snapshots)/,
    `$1${next.backup.snapshotsListed}$2${next.backup.latestVerified}$3${next.backup.latestChecked}$4`,
    `${README} backup sentence`,
  );
  changes[README] = readme;

  // A story typed against one dated record does not carry over to the next.
  const story =
    /\n[ \t]*<!-- This story belongs to one dated record[^\n]*-->\n[ \t]*<p class="light-story"[^>]*data-for-record="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?<\/p>/;
  const told = files[PAGE].match(story);
  if (told && told[1] !== now) {
    changes[PAGE] = files[PAGE].replace(story, "");
    notes.push(
      "The dark bay's story belonged to the earlier record and is taken out. Tell it again only if it is still true.",
    );
  }

  for (const [file, text] of Object.entries(changes)) if (files[file] === text) delete changes[file];
  const left = [
    "CHANGELOG.md and RELEASE_BODY.md are release notes: say in this release's notes that the record is new.",
    `${RECEIPT}: the version, the release id and its dates belong to the release, and the gates pin them.`,
    "Then run: python3 scripts/check_release_consistency.py, npm run build and npm run test:artifact.",
  ];
  return { changes, notes, left };
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const rootAt = args.indexOf("--root");
  const root = rootAt >= 0 ? path.resolve(args[rootAt + 1]) : process.cwd();
  const source = args.find((arg, i) => !arg.startsWith("--") && (rootAt < 0 || i !== rootAt + 1));
  if (!source) {
    console.error("Usage: node scripts/refresh-record.mjs <observation.json> [--write]");
    process.exit(2);
  }
  const files = Object.fromEntries(FILES.map((file) => [file, readFileSync(path.join(root, file), "utf8")]));
  const next = JSON.parse(readFileSync(path.resolve(source), "utf8"));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  const { changes, notes, left } = planRefresh(files, next, today);
  for (const note of notes) console.log(note);
  for (const [file, text] of Object.entries(changes)) {
    const target = path.join(root, file);
    if (file.startsWith("public/evidence/status-") && existsSync(target) && readFileSync(target, "utf8") !== text)
      throw new Error(`${file} already holds a different record; nothing was written`);
  }
  for (const [file, text] of Object.entries(changes)) {
    console.log(`${write ? "changed" : "would change"}  ${file}`);
    if (write) writeFileSync(path.join(root, file), text);
  }
  if (!Object.keys(changes).length) return;
  if (!write) console.log("Nothing was written. Add --write to make these changes.");
  console.log("Left for a person:");
  for (const line of left) console.log(`  ${line}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(`Stopped: ${error.message}`);
    process.exit(1);
  });
