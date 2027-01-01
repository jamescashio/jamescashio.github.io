// Fills the front door's evidence placeholders (V46 at /, and the preserved V45 and V44 editions at /v45/ and /v44/) from status.json
// at build and dev time, so the published pages and the published record can never disagree.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { houseDate } from "../src/shared/dates.ts";

// Each withheld field in plain words; the reason beside it comes from the record itself.
const LABELS = {
  "lanes.public": "Which public AI services are used",
  "lanes.privateCatalog": "Which models run privately",
  routingVerified: "Whether routing works end to end",
  "cluster.version": "Server software versions",
  "cluster.quorate": "Whether the cluster has enough votes to coordinate",
  "containers.zeus": "What runs on each server",
  "containers.apollo": null,
  "scheduler.enabled": "Whether the job scheduler is on",
  "scheduler.definitions": "The list of scheduled jobs",
  "modelConfiguration.contextWindow": "Local model settings",
  "backup.restoredFiles": "A practice restore",
  "backup.fullSystemRecovery": "Full recovery",
};

const whole = (value) => Number.isSafeInteger(value) && value >= 0;

// Each line a record can open, in plain words. `short` stands beside the label and `said` is the whole sentence,
// its limit included. Every figure in them is read from the record, so the page never types one.
const OPENED = [
  {
    key: "scheduler.enabled",
    label: "Whether the job scheduler is on",
    read: ({ scheduler }) =>
      typeof scheduler?.enabled === "boolean" && {
        short: scheduler.enabled ? "On" : "Off",
        said: scheduler.enabled
          ? "Yes. The scheduler was running when it was read."
          : "No. The scheduler was stopped when it was read.",
      },
  },
  {
    key: "scheduler.definitions",
    label: "How many jobs are scheduled",
    read: ({ scheduler }) => {
      if (!whole(scheduler?.definitions)) return false;
      const on = whole(scheduler.enabledJobs) ? scheduler.enabledJobs : null;
      return {
        short: on === null ? `${scheduler.definitions} kept` : `${scheduler.definitions} kept · ${on} on`,
        said:
          (on === null
            ? `${scheduler.definitions} job definitions are kept.`
            : `${scheduler.definitions} job definitions are kept and ${on} are switched on.`) +
          " A job that is switched on is not proof that it ran. The jobs themselves stay private.",
      };
    },
  },
  {
    key: "modelConfiguration.contextWindow",
    label: "Local model settings",
    read: ({ modelConfiguration }) => {
      if (!whole(modelConfiguration?.contextWindow)) return false;
      const tokens = modelConfiguration.contextWindow.toLocaleString("en-US");
      return {
        short: `${tokens} tokens`,
        said: `The main local model is set to keep ${tokens} tokens in view at once. A settings read: nothing was run.`,
      };
    },
  },
  {
    key: "backup.restoredFiles",
    label: "A practice restore",
    read: ({ backup }) => {
      if (!whole(backup?.restoredFiles)) return false;
      const files = `${backup.restoredFiles} file${backup.restoredFiles === 1 ? "" : "s"}`;
      const when = backup.restoreReceiptDate ? ` on ${houseDate(backup.restoreReceiptDate)}` : "";
      return {
        short: files,
        said: `A scheduled check restored ${files} and verified them${when}. It proves those files came back, not a whole system.`,
      };
    },
  },
];

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** An ISO calendar date in the house style: "Wed Nov 4, 2026". Anything but a real YYYY-MM-DD date throws. */
export const longDate = houseDate;

/** The withheld items the page prints, in order, with their labels. E.V.E. counts this same list. */
export function withheldList(status) {
  return Object.entries(status.withheldReasons || {})
    .filter(([key]) => LABELS[key] !== null)
    .map(([key, reason]) => ({ label: LABELS[key] || key, reason }));
}

/** The lines this record opens, in order: measured, and with no reason given to withhold them. */
export function openedList(status) {
  const reasons = status.withheldReasons || {};
  return OPENED.filter(({ key }) => !(key in reasons))
    .map(({ key, label, read }) => ({ key, label, ...read(status) }))
    .filter(({ short, said }) => short && said);
}

/** The trailer's spoken words, read from its caption file so the transcript and the captions cannot drift. */
export function transcript(vtt) {
  // A cue is the text after its timing line; identifiers, NOTE, STYLE and REGION blocks and the header are not words.
  const lines = String(vtt)
    .replace(/\r/g, "")
    .split(/\n\n+/)
    .map((block) => block.split("\n"))
    .map((rows) => {
      const timing = rows.findIndex((row) => row.includes("-->"));
      return timing < 0 ? [] : rows.slice(timing + 1).filter(Boolean);
    })
    .filter((cue) => cue.length)
    .map((cue) => cue.join(" "));
  if (!lines.length) throw new Error("the trailer captions have no lines");
  return lines;
}

/**
 * Every figure the page or E.V.E. prints must be a whole, non negative count that agrees with the
 * figures around it. A malformed export stops the build instead of reaching a visitor.
 */
export function checkStatus(status) {
  const at = (key) => key.split(".").reduce((value, part) => value?.[part], status);
  const count = (key) => {
    const value = at(key);
    if (value === null || value === undefined) throw new Error(`status.json has no value for ${key}`);
    if (!Number.isSafeInteger(value) || value < 0)
      throw new Error(`status.json ${key} must be a whole count, not ${value}`);
    return value;
  };
  const atMost = (small, large) => {
    if (count(small) > count(large)) throw new Error(`status.json ${small} cannot exceed ${large}`);
  };
  for (const key of ["cluster.hostsOnline", "backup.snapshotsListed"]) count(key);
  atMost("containers.running", "containers.documented");
  atMost("virtualMachines.running", "virtualMachines.documented");
  atMost("backup.latestVerified", "backup.latestChecked");
  atMost("backup.latestChecked", "backup.snapshotsListed");
  longDate(status.verified);
  // A line the record opens holds a real value, and the dates beside it are not after the record's own.
  const maybe = (key, test, what) => {
    const value = at(key);
    if (value !== null && value !== undefined && !test(value)) throw new Error(`status.json ${key} must be ${what}`);
    return value;
  };
  maybe("scheduler.enabled", (value) => typeof value === "boolean", "true, false or null");
  const kept = maybe("scheduler.definitions", whole, "a whole count or null");
  const on = maybe("scheduler.enabledJobs", whole, "a whole count or null");
  if (whole(on) && (!whole(kept) || on > kept))
    throw new Error("status.json scheduler.enabledJobs cannot exceed scheduler.definitions");
  maybe("modelConfiguration.contextWindow", (value) => whole(value) && value > 0, "a whole count above zero or null");
  maybe("backup.restoredFiles", whole, "a whole count or null");
  for (const key of ["backup.restoreReceiptDate", "backup.guestRecoveryDrill"]) {
    const day = at(key);
    if (day === null || day === undefined) continue;
    longDate(day);
    if (day > status.verified) throw new Error(`status.json ${key} cannot be after the record's own date`);
  }
  // Every withheld field carries its reason, so the page never prints a limit without saying why.
  const reasons = status.withheldReasons;
  if (!reasons || typeof reasons !== "object" || Array.isArray(reasons) || !Object.keys(reasons).length)
    throw new Error("status.json withheldReasons must list each withheld field with its reason");
  for (const [key, reason] of Object.entries(reasons))
    if (typeof reason !== "string" || !reason.trim())
      throw new Error(`status.json withheldReasons.${key} has no reason`);
  // A line is open or sealed, never both, and never neither.
  for (const { key, read } of OPENED) {
    const measured = !!read(status);
    if (measured && key in reasons) throw new Error(`status.json ${key} is measured, so it cannot also be withheld`);
    if (!measured && !(key in reasons)) throw new Error(`status.json ${key} has neither a value nor a reason`);
  }
  return status;
}

/** `receipt` is the release receipt the page names in its footer and E.V.E.: the current one, or an edition's own. */
export function statusTokens(root, receipt = "public/v40/site-release.json") {
  // The published export itself, so the page and /status.json are built from one file.
  const status = checkStatus(JSON.parse(readFileSync(path.join(root, "public/status.json"), "utf8")));
  const tokens = new Map();
  const put = (key, value) => {
    if (value === null || value === undefined) throw new Error(`status.json has no value for ${key}`);
    tokens.set(`{{status.${key}}}`, escapeHtml(value));
  };
  put("verified", status.verified);
  put("verifiedDay", longDate(status.verified));
  put("containers.running", status.containers.running);
  put("containers.documented", status.containers.documented);
  put("virtualMachines.running", status.virtualMachines.running);
  put("virtualMachines.documented", status.virtualMachines.documented);
  put("cluster.hostsOnline", status.cluster.hostsOnline);
  put("backup.latestVerified", status.backup.latestVerified);
  put("backup.latestChecked", status.backup.latestChecked);
  // The release date and name come from the receipt, so the footer and E.V.E. never drift from it.
  const named = JSON.parse(readFileSync(path.join(root, receipt), "utf8"));
  const release = {
    version: `V${String(named.experienceVersion).split(".")[0]}`,
    name: named.presentation?.name,
    updated: houseDate(named.updatedDate),
  };
  if (!release.name) throw new Error("the release receipt has no presentation name");
  tokens.set("{{release.updated}}", escapeHtml(release.updated));
  const record = {
    release,
    verifiedDay: longDate(status.verified),
    law: status.law,
    containers: { running: status.containers.running, documented: status.containers.documented },
    virtualMachines: { running: status.virtualMachines.running, documented: status.virtualMachines.documented },
    cluster: { hostsOnline: status.cluster.hostsOnline },
    backup: {
      snapshotsListed: status.backup.snapshotsListed,
      latestChecked: status.backup.latestChecked,
      latestVerified: status.backup.latestVerified,
    },
    withheld: withheldList(status),
    opened: openedList(status),
  };
  tokens.set("{{status.record}}", escapeHtml(JSON.stringify(record)));
  const withheld = record.withheld.map(
    ({ label, reason }) => `                  <li><strong>${escapeHtml(label)}</strong> ${escapeHtml(reason)}</li>`,
  );
  tokens.set("{{status.withheld}}", withheld.join("\n"));
  // The front door shows the same items as a wall of sealed lines: each one opens in place on its reason.
  const wall = record.withheld.map(
    ({ label, reason }) =>
      `                    <li>
                      <details>
                        <summary>
                          <strong>${escapeHtml(label)}</strong><i aria-hidden="true"></i><small>Sealed</small>
                        </summary>
                        <p>${escapeHtml(reason)}</p>
                      </details>
                    </li>`,
  );
  tokens.set("{{status.withheldWall}}", wall.join("\n"));
  tokens.set("{{status.withheldCount}}", String(withheld.length));
  // The lines this record opens stand above the sealed ones, each with its value in view and its limit one press away.
  const open = record.opened.map(
    ({ label, short, said }) =>
      `                    <li>
                      <details>
                        <summary>
                          <strong>${escapeHtml(label)}</strong><i aria-hidden="true"></i><b>${escapeHtml(short)}</b
                          ><small>Open</small>
                        </summary>
                        <p>${escapeHtml(said)}</p>
                      </details>
                    </li>`,
  );
  tokens.set("{{status.openedCount}}", String(open.length));
  tokens.set(
    "{{status.openedSection}}",
    open.length
      ? `<section class="wall wall-open" aria-labelledby="open-title">
                  <h3 id="open-title">What is open</h3>
                  <p class="fine">
                    ${open.length === 1 ? "1 line a record can seal is" : `${open.length} lines a record can seal are`} open on this one. Each shows what was read. Open it for what that does not prove.
                  </p>
                  <ul class="seals opened">
${open.join("\n")}
                  </ul>
                </section>`
      : "",
  );
  const records = readdirSync(path.join(root, "public/evidence"))
    .map((name) => name.match(/^status-(\d{4}-\d{2}-\d{2})\.json$/))
    .filter(Boolean)
    .map((m) => m[1])
    .sort()
    .reverse()
    .map((iso) => `                  <li><a href="/evidence/status-${iso}.json">${escapeHtml(longDate(iso))}</a></li>`);
  tokens.set("{{status.history}}", records.join("\n"));
  const words = transcript(readFileSync(path.join(root, "public/assets/hero/cashio-trailer-text.vtt"), "utf8"));
  tokens.set("{{film.trailerWords}}", words.map((line) => `                  <li>${escapeHtml(line)}</li>`).join("\n"));
  return tokens;
}

/**
 * The commit this build was made from, with "-dirty" when the tree had uncommitted changes, so an
 * audit can prove which code it measured. Builds outside a git checkout say "unknown".
 */
export function buildCommit(root) {
  try {
    const sha = execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], {
      cwd: root,
      encoding: "utf8",
    });
    return dirty.trim() ? `${sha}-dirty` : sha;
  } catch {
    return "unknown";
  }
}

export function fillStatus(html, root, receipt) {
  let out = html;
  for (const [token, value] of statusTokens(root, receipt)) out = out.split(token).join(value);
  out = out.split("{{build.commit}}").join(escapeHtml(buildCommit(root)));
  const left = out.match(/\{\{(?:status|film|release|build)\.[^}]+\}\}/);
  if (left) throw new Error(`Unfilled evidence placeholder ${left[0]}`);
  return out;
}

/**
 * One page's filling: `page` is its source file and `receipt` the release it names. The V45 front door
 * names the current receipt; the V44 edition at /v44/ keeps naming its own.
 */
export function v44Status(root, { page = "index.html", receipt = "public/v40/site-release.json" } = {}) {
  return {
    name: `front-door-status:${page}`,
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (!/\{\{(?:status|film|release)\./.test(html)) return html;
        if (ctx.filename && path.resolve(ctx.filename) !== path.join(root, page)) return html;
        return fillStatus(html, root, receipt);
      },
    },
  };
}
