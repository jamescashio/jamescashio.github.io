// The window of sky on a stacked page is plain arithmetic on the scroll, so it is tested as that: no browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { windowOfSky } from "../src/v45/ride.js";

// A phone 800 tall. The gate, then three stations two and a half screens long, each with a 260 pixel window.
const tall = 800,
  tops = [0, 1000, 3000, 5000],
  page = (y) => windowOfSky({ tops, y, tall, windows: [0, 260, 260, 260], gateTall: 320 });
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} is not ${b}`);

test("the gate does not ride: the flight out has the whole first screen", () => {
  for (const y of [0, 100, 199]) assert.equal(page(y).ride, 0);
  // Its window is the open sky above the headline, and it leaves with the page.
  assert.deepEqual([page(0).top, page(0).tall], [0, Math.min(800 * 0.37, 320 - 14)]);
  assert.equal(page(150).top, -150);
});

test("a station's model comes up the screen with its window and rests when the heading reaches the top", () => {
  // The next window is in view: the sky sits exactly as far down the screen as the window's top edge.
  for (const below of [800, 600, 400, 200, 1]) {
    const at = page(3000 - below);
    near(at.ride, below / tall, `window ${below} pixels down`);
    assert.equal(at.top, below);
    assert.equal(at.tall, 260 + tall * 0.04);
  }
  near(page(3000).ride, 0, "at rest");
});

test("it leaves with its window, then crosses to the next one while neither is on the screen", () => {
  // Scrolling into the station: the sky goes up with the window, never past the point where the window is gone.
  near(page(3100).ride, -100 / tall, "100 pixels in");
  near(page(3200).ride, -200 / tall, "200 pixels in");
  const gone = 260 / tall + 0.05;
  near(page(3000 + gone * tall).ride, -gone, "as the window leaves");
  // In the middle of the station nothing is on the screen, and the window reported is far above it.
  const mid = page(4000);
  assert.ok(mid.top + mid.tall < 0, "no window on the screen in the middle of a station");
  // It never jumps: across a whole station, one pixel of scroll never moves the sky more than a hair.
  let was = page(3000).ride;
  for (let y = 3001; y <= 5000; y++) {
    const now = page(y).ride;
    assert.ok(Math.abs(now - was) < 0.004, `at ${y} the sky moved ${now - was} of a screen in one pixel`);
    was = now;
  }
  near(page(5000).ride, 0, "the next station at rest");
});

test("the last station leaves with its window and stays gone", () => {
  near(page(5100).ride, -100 / tall, "100 pixels into the last station");
  near(page(9000).ride, -(260 / tall + 0.05), "far below it");
});

test("a station with no measured window counts as a third of a screen", () => {
  const bare = windowOfSky({ tops, y: 3000 - 200, tall, windows: [], gateTall: 320 });
  near(bare.ride, 0.25, "still rides");
  near(bare.tall, tall * 0.33 + tall * 0.04, "a third of a screen and a margin");
});
