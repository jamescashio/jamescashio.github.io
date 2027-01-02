# Passing traffic

The layer that follows the fireworks on V46 Defiant. It starts on Thu Jan 7, 2027 by the visitor's own calendar, and it stays.

## What a visitor sees

- Space folds beside the gate, a ship drops out of warp, crosses the open sky and jumps away. The first comes about 7 seconds after the gate, then one every 34 to 58 seconds while the gate is on the screen.
- A tag says "Hey, I recognize that". A press names the ship and adds it to the count, twelve in all.
- "Hail a ship" beside the kicker calls the next one in.
- E.V.E. answers `traffic`, `contacts`, `hail` and `warp`. One switch, Traffic, in Bit's panel and the stations sheet.
- Motion paused or reduced means an empty sky and a polite note. Sound only when sound is on.

The ships are real craft, a red convertible, a teapot and Bronte from the NX Lab. Film and television ships belong to their studios and are not drawn here.

## How it is put together

| Piece           | Where                                                      |
| --------------- | ---------------------------------------------------------- |
| The ships       | `src/v46/flyby-ships.js`                                   |
| The flying      | `src/v46/flyby-sky.js`                                     |
| The page's part | `src/v46/flyby.js`, `src/v46/flyby.css`                    |
| The fetch       | `src/v46/main.js`, when the New Year's layer is out        |
| Tests           | `tests/v46-traffic.test.mjs`, `tests/v46-runtime.test.mjs` |

Two keys are kept in this browser only: `cashio-traffic` for the switch and `cashio-contacts` for the count.

## Checking a release of it

1. Build the merged commit with `npm ci && npm run build`. Hashed files on the site must match `dist/assets`.
2. The page must carry the merged commit in `cashio-build` and "V46.1 Defiant" in the Ship's log.
3. On or after Thu Jan 7, 2027 the page fetches `flyby-*.js` and not `newyear-*.js`, and "Passing traffic" stands beside the kicker.
4. Press "Hail a ship": a ship arrives within about 10 seconds.
