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

test("a slow spell softens the sky by as much as it should need, and stops at the floor", () => {
  const pace = createPace();
  // Five seconds to settle, then slow frames: the first step comes about a second and a half after settling.
  assert.deepEqual(run(pace, 40, 125, 2), [], "nothing is judged while the sky settles");
  // 40 ms at a ratio of 2 should be about 22 ms at 1.5: one step is enough, so one step is taken.
  assert.deepEqual(run(pace, 40, 50, 2), [1.5], "two slow seconds drop one step, and only one");
  // Still 40 ms at 1.5: 1.25 would not be enough by the same sum, so it takes 1, then 0.75, and never goes below.
  assert.deepEqual(run(pace, 40, 400, 1.5), [1, 0.75]);
  assert.deepEqual(run(pace, 40, 400, 0.75), [], "the floor holds");
  assert.equal(STEPS.at(-1), 0.75);
});

test("a sky far behind goes straight to the floor, and a sky a little behind gives up one step", () => {
  // Five frames a second at a ratio of 2: no step between would be enough, so none is tried.
  assert.deepEqual(run(createPace({ settleMs: 0 }), 200, 20, 2), [0.75]);
  // Thirty three frames a second: one step should do, and one is all it takes in two and a half seconds.
  assert.deepEqual(run(createPace({ settleMs: 0 }), 30, 80, 2), [1.5]);
  // It never asks for a step that is not below the one in use.
  for (const from of STEPS) {
    const asked = run(createPace({ settleMs: 0 }), 120, 40, from);
    assert.ok(
      asked.every((step) => step < from),
      `from ${from} it asked for ${asked}`,
    );
  }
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
