// The record refresh tool is tried against the repository as it stands, in memory: it must know the shape of every
// file it changes today, and it must refuse anything that should not become a public record.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FILES, planRefresh, checkObservation } from "../scripts/refresh-record.mjs";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
const files = Object.fromEntries(await Promise.all(FILES.map(async (file) => [file, await read(file)])));
const current = JSON.parse(files["public/status.json"]);

/** The record as it would read one day later, with every bay lit and one more snapshot listed. */
function nextDay() {
  const day = new Date(`${current.verified}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  const iso = day.toISOString().slice(0, 10);
  const next = structuredClone(current);
  next.verified = iso;
  next.revised = iso;
  next.verifiedLong = day.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  next.containers = { ...next.containers, running: current.containers.documented, stopped: 0 };
  next.backup = { ...next.backup, snapshotsListed: current.backup.snapshotsListed + 1 };
  next.provenance = { ...next.provenance, observedAtAmericaChicago: `${iso}T08:05:00-06:00` };
  return next;
}
const tomorrow = nextDay();
const today = "2099-01-01";

test("a newer observation moves the record and everything that must follow it", () => {
  const { changes, notes, left } = planRefresh(files, tomorrow, today);
  const fresh = `${JSON.stringify(tomorrow, null, 2)}\n`;
  for (const copy of ["status.json", "public/status.json", "public/evidence/status.json"])
    assert.equal(changes[copy], fresh, copy);
  assert.equal(
    changes[`public/evidence/status-${current.verified}.json`],
    files["public/status.json"],
    "the record it replaces is kept, byte for byte",
  );
  assert.equal(JSON.parse(changes["public/v40/site-release.json"]).evidenceSnapshot.fleetObserved, tomorrow.verified);
  // The sitemap's date moves up to the new record's day, unless a later release already moved it further.
  const frontDoor = (changes["public/sitemap.xml"] || files["public/sitemap.xml"]).match(
    /<loc>https:\/\/cashio\.us\/<\/loc>\s*<lastmod>([\d-]+)<\/lastmod>/,
  )[1];
  assert.ok(frontDoor >= tomorrow.verified, `the front door is dated ${frontDoor}`);
  assert.ok(changes["tests/release-gates.test.mjs"].includes(`assert.equal(status.verified, "${tomorrow.verified}")`));
  assert.ok(!changes["tests/release-gates.test.mjs"].includes(`fleetObserved, "${current.verified}"`));
  assert.match(
    changes["scripts/check_v36_runtime.mjs"],
    new RegExp(
      `running: ${tomorrow.containers.running},\\s*documented: ${tomorrow.containers.documented},\\s*stopped: 0`,
    ),
  );
  assert.ok(changes["README.md"].includes(`**${tomorrow.verifiedLong}**, made at 8:05 AM Central`));
  assert.ok(
    changes["README.md"].includes(
      `They report ${tomorrow.containers.running} running containers out of ${tomorrow.containers.documented}`,
    ),
  );
  assert.ok(changes["README.md"].includes(`listed ${tomorrow.backup.snapshotsListed} snapshots`));
  // The release's own identity is not the tool's to change.
  const receipt = JSON.parse(changes["public/v40/site-release.json"]),
    before = JSON.parse(files["public/v40/site-release.json"]);
  assert.equal(receipt.experienceVersion, before.experienceVersion);
  assert.equal(receipt.releaseId, before.releaseId);
  assert.equal(receipt.updatedDate, before.updatedDate);
  assert.ok(left.some((line) => line.includes("CHANGELOG.md")));
  assert.ok(notes.length >= 2);
  // A story typed against the earlier record does not ride along.
  if (files["index.html"].includes("data-light-story")) {
    assert.ok(!changes["index.html"].includes("data-light-story"), "the dark bay's story is taken out");
    assert.ok(changes["index.html"].includes("data-light-card"), "and only the story");
    assert.ok(notes.some((note) => note.includes("story")));
  }
});

test("the record already on the page calls for nothing", () => {
  const { changes } = planRefresh(files, structuredClone(current), today);
  assert.deepEqual(changes, {});
});

test("an observation that should not be published is refused before anything is planned", () => {
  const refuse = (change, pattern) => {
    const bad = nextDay();
    change(bad);
    assert.throws(() => planRefresh(files, bad, today), pattern);
  };
  refuse((o) => (o.verified = "2020-01-01"), /older than the record/);
  refuse((o) => (o.containers.running = o.containers.documented + 1), /cannot exceed/);
  refuse((o) => (o.containers.stopped = 5), /do not add up/);
  // The address is from the range reserved for documentation, the guest id and the host name are made up.
  refuse((o) => (o.note = "Seen on 203.0.113.20"), /an IP address/);
  refuse((o) => (o.note = "CT999 is stopped"), /a guest id/);
  refuse((o) => (o.note = "host example.internal answered"), /a local host name/);
  refuse((o) => (o.provenance.observedAtAmericaChicago = "2020-01-01T08:00:00-06:00"), /Central time/);
  refuse((o) => (o.status = "draft"), /dated export/);
  refuse((o) => delete o.withheldReasons, /withheldReasons/);
  assert.throws(() => planRefresh(files, tomorrow, current.verified), /after today/);
  assert.throws(
    () => planRefresh({ ...files, "public/status.json": `${files["public/status.json"]} ` }, tomorrow, today),
    /not identical/,
  );
  assert.doesNotThrow(() => checkObservation(nextDay(), current, today));
});

test("a file that is not in the shape the tool knows stops it, so nothing is half changed", () => {
  const odd = { ...files, "README.md": files["README.md"].replace("The verified record is", "The record is") };
  assert.throws(() => planRefresh(odd, tomorrow, today), /README\.md record sentence/);
});
