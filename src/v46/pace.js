// @ts-check
// Stepping down: a machine that cannot keep up gets a softer picture, not a slower page.
// This module only keeps time. It touches nothing on the page, so it can be tested on its own.

/** The steps of sharpness the sky can take, sharpest first. A step is a pixel ratio. */
export const STEPS = [2, 1.5, 1.25, 1, 0.75];

/**
 * Watches how long the sky's frames take. Feed it every frame. It answers with a softer step when the sky has run
 * slow for a while, and with nothing otherwise. It never answers with a sharper step, so the picture never pumps.
 * It judges only a sky that is running and settled: the count starts over whenever the sky stops.
 *
 * How far it steps follows how slow the sky ran. Drawing time follows the count of pixels, near enough, so it takes
 * the sharpest step that should be fast enough: a sky a little behind gives up one step, and a sky far behind goes
 * straight to the floor instead of spending seconds on each step between.
 *
 * @param {{ slowMs?: number, forMs?: number, settleMs?: number }} [limits] a frame slower than `slowMs` on average,
 *   held for `forMs`, is slow; nothing is judged in the first `settleMs` after the sky starts or resumes
 */
export function createPace({ slowMs = 24, forMs = 1500, settleMs = 5000 } = {}) {
  let mean = 16,
    slow = 0,
    settled = 0;
  return {
    /**
     * @param {number} ms how long this frame took, in milliseconds of real time
     * @param {boolean} live whether the sky is running
     * @param {number} sharpness the pixel ratio the sky is drawn at now
     * @returns {number | undefined} the step to drop to, or nothing
     */
    frame(ms, live, sharpness) {
      // One long stall is a tab coming back or a file being decoded, not a slow machine: it counts as a slow frame,
      // never as many.
      const took = Math.min(Math.max(ms, 0), 250);
      settled = live ? settled + took : 0;
      if (!live || settled < settleMs) {
        mean = 16;
        slow = 0;
        return undefined;
      }
      mean += (took - mean) * 0.12;
      slow = mean > slowMs ? slow + took : 0;
      if (slow < forMs) return undefined;
      const ran = mean;
      mean = 16;
      slow = 0;
      const below = STEPS.filter((step) => step < sharpness - 0.01);
      return below.find((step) => ran * (step / sharpness) ** 2 <= slowMs) ?? below.at(-1);
    },
  };
}
