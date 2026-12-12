import snapshot from "../../public/status.json";
import release from "../../public/v43/site-release.json";
export { snapshot };
export const versionLabel = `V${release.experienceVersion.split(".")[0]}`;
export const presentation = { ...release.presentation, versionLabel };
export const observedDate = snapshot.verifiedLong;
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(date + "T12:00:00Z"));
export const observedShortDate = formatDate(snapshot.verified, { month: "short", day: "numeric" }).toUpperCase();
export const observedMonth = formatDate(snapshot.verified, { month: "long", year: "numeric" });
export const updatedDate = formatDate(release.updatedDate, { month: "long", day: "numeric", year: "numeric" });
export const fleetSummary = `${snapshot.containers.running} containers and ${snapshot.virtualMachines.running} virtual machine${snapshot.virtualMachines.running === 1 ? "" : "s"} on ${snapshot.cluster.hostsOnline} hosts`;
export const fleetLine = `${snapshot.cluster.hostsOnline} hosts · ${snapshot.containers.running} containers · ${snapshot.virtualMachines.running} VM${snapshot.virtualMachines.running === 1 ? "" : "s"}`;
export const backupResult = `${snapshot.backup.latestVerified} of ${snapshot.backup.latestChecked} latest reported snapshots passed their integrity check.`;
export const backupSummary = `${backupResult} Observed ${observedDate}.`;

// The record says which lines it withholds and why. Where a later record gives a value instead, this edition says
// the value: it never repeats a limit the record no longer carries, and it never types a figure of its own.
const why = snapshot.withheldReasons as Record<string, string | undefined>;
const scheduler = snapshot.scheduler as {
  enabled: boolean | null;
  definitions: number | null;
  enabledJobs?: number | null;
};
const model = snapshot.modelConfiguration as { contextWindow: number | null };
const restore = snapshot.backup as { restoredFiles: number | null };
const schedulerRead = typeof scheduler.enabled === "boolean" && typeof scheduler.definitions === "number";
const jobsOn = typeof scheduler.enabledJobs === "number" ? scheduler.enabledJobs : null;
export const schedulerValue = schedulerRead ? String(jobsOn ?? scheduler.definitions) : "Withheld";
export const schedulerUnit = !schedulerRead
  ? "scheduler counts await a fresh probe"
  : jobsOn === null
    ? "scheduled jobs kept"
    : `scheduled jobs switched on, of ${scheduler.definitions} kept`;
export const schedulerBody =
  why["scheduler.enabled"] ??
  `The scheduler was ${scheduler.enabled ? "running" : "stopped"} when it was read. A job that is switched on is not proof that it ran.`;
export const schedulerEvidence =
  observedMonth +
  (schedulerRead ? " · Scheduler read · Routing not verified" : " · Scheduler and routing not measured");
export const schedulerNote = !schedulerRead
  ? "Scheduler counts are withheld."
  : jobsOn === null
    ? `${scheduler.definitions} scheduled jobs are kept.`
    : `${jobsOn} of ${scheduler.definitions} scheduled jobs were switched on.`;
export const localModelHeadline =
  typeof model.contextWindow === "number"
    ? `Context window ${model.contextWindow.toLocaleString("en-US")} tokens`
    : "Model configuration withheld";
export const localModelSaid =
  why["modelConfiguration.contextWindow"] ?? "A settings read from the primary local model. Nothing was run.";
export const localModelLine =
  why["modelConfiguration.contextWindow"] ?? `${localModelHeadline}. A settings read: nothing was run.`;
export const restoreSaid =
  why["backup.restoredFiles"] ??
  `A scheduled check restored ${restore.restoredFiles} files and verified them. That proves those files came back, not a whole system.`;
export const recoverySaid =
  typeof restore.restoredFiles === "number"
    ? `A scheduled check restored and verified ${restore.restoredFiles} files; full recovery remains unproven.`
    : "No new restore rehearsal was performed; full recovery remains unproven.";
