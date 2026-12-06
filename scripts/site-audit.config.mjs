import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const configuredUrl = process.env.CASHIO_AUDIT_URL?.trim();
const target = new URL(configuredUrl || "http://127.0.0.1:4173/");
if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) {
  throw new Error("CASHIO_AUDIT_URL must be an HTTP or HTTPS URL without credentials.");
}

const targetKey = createHash("sha256").update(target.href).digest("hex").slice(0, 12);
const output = fileURLToPath(new URL(`../artifacts/site-audit/${targetKey}`, import.meta.url));

export default defineConfig({
  testDir: "../tests",
  testMatch: "site-audit.spec.mjs",
  outputDir: `${output}/results`,
  snapshotPathTemplate: `${output}/snapshots/{projectName}/{platform}/{arg}{ext}`,
  timeout: 45_000,
  workers: 1,
  use: {
    baseURL: target.href,
    browserName: "chromium",
    ...(process.env.CHROME_PATH
      ? { launchOptions: { executablePath: process.env.CHROME_PATH } }
      : { channel: "chrome" }),
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: configuredUrl
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
        cwd: fileURLToPath(new URL("../", import.meta.url)),
        url: target.origin,
        reuseExistingServer: false,
      },
});
