// The sky's step down keeps time on its own, so it is tested on its own: no browser, no page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STEPS, createPace } from "../src/v45/pace.js";

/** Runs `frames` frames of `ms` each and returns every step the pace asked for. */
function run(pace, ms, frames, sharpness, live = true) {
  const asked = [];
  let now = sharpness;
  for (let i = 0; i < frames; i++) {
    const next = pace.frame(ms, live, now);
    if (next !== undefined) asked.push((now = next));
  }
  return asked;
}

test("a sky that keeps up keeps its sharpness", () => {
  const pace = createPace();
  assert.deepEqual(run(pace, 16.7, 60 * 60, 2), [], "a minute at sixty frames a second");
  assert.deepEqual(run(createPace(), 6.9, 144 * 30, 2), [], "half a minute at 144");
  assert.deepEqual(run(createPace(), 22, 45 * 30, 2), [], "a steady 45 frames a second is not slow");
});

test("a slow spell softens the sky one step at a time and stops at the floor", () => {
  const pace = createPace();
  // Five seconds to settle, then slow frames: the first step comes about a second and a half after settling.
  assert.deepEqual(run(pace, 40, 125, 2), [], "nothing is judged while the sky settles");
  assert.deepEqual(run(pace, 40, 50, 2), [1.5], "two slow seconds drop one step, and only one");
  // It keeps stepping only while it stays slow, and never below the last step.
  assert.deepEqual(run(pace, 40, 400, 1.5), [1.25, 1, 0.75]);
  assert.deepEqual(run(pace, 40, 400, 0.75), [], "the floor holds");
  assert.equal(STEPS.at(-1), 0.75);
});

test("a screen that is already soft steps straight to the next step below it", () => {
  const pace = createPace({ settleMs: 0 });
  assert.deepEqual(run(pace, 40, 60, 1), [0.75], "a plain screen has one step to give");
  const zoomed = createPace({ settleMs: 0 });
  assert.deepEqual(run(zoomed, 40, 60, 0.9), [0.75], "a screen zoomed out to nine tenths");
});

test("a stall is one slow frame, and a pause starts the count over", () => {
  const pace = createPace({ settleMs: 0 });
  // A three second stall between two fast frames, over and over, is not a slow machine.
  let asked = [];
  for (let i = 0; i < 20; i++) asked = asked.concat(run(pace, 3000, 1, 2), run(pace, 16, 120, 2));
  assert.deepEqual(asked, []);
  // A slow second, a pause, a slow second: neither spell is long enough alone, and they do not add up.
  const paused = createPace({ settleMs: 0 });
  assert.deepEqual(run(paused, 40, 30, 2), []);
  assert.deepEqual(run(paused, 40, 5, 2, false), []);
  assert.deepEqual(run(paused, 40, 30, 2), []);
  assert.deepEqual(run(paused, 40, 30, 2), [1.5], "kept up, the second spell does step");
});
