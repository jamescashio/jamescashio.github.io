# Happy New Year

The fireworks layer of V46 Defiant. Temporary by design: it shows from Thu Dec 31, 2026 through Twelfth Night, Wed Jan 6, 2027, and is gone on Thu Jan 7, 2027, by the visitor's own calendar, with no release needed.

## What a visitor sees

- When the gate has arrived, a ten second show bursts behind it, and the last shell opens into 2027, written in sparks around the heart of gold. One shell opens as the cAshIo C, red at the top end and blue at the bottom. After the show a single shell goes up every 9 to 16 seconds while the gate is on the screen.
- A greeting stands beside the kicker and lights the show again. Before midnight on the visitor's clock it counts down, and the show runs by itself when the year turns.
- A press in the open sky sets one off there.
- Bit wears a striped party hat and has five lines and two more jokes for the week.
- E.V.E. answers `2027`, `fireworks`, `resolution`, `champagne` and a few others.
- With sound on, and only then: the climb, the bang, the crackle and the first line of Auld Lang Syne on bells.
- One switch, New Year, in Bit's panel and the stations sheet. The choice is kept in this browser under `cashio-newyear`.

Motion paused or reduced means no fireworks: the greeting, the hat and the words stay. With no WebGL the page says so with a smile. No shell lights more than its own corner of the sky, and a show throws less than two shells a second.

## How it is put together

| Piece                      | Where                                                                     | Stays after the season |
| -------------------------- | ------------------------------------------------------------------------- | ---------------------- |
| The dates and `inSeason()` | `src/v46/newyear-season.js`                                               | no                     |
| The page's part            | `src/v46/newyear.js`, `src/v46/newyear.css`                               | no                     |
| The sky's part             | `src/v46/newyear-sky.js`                                                  | no                     |
| The fetch, in season only  | `src/v46/main.js`, the import and the lines at the end of it              | no                     |
| The seams it uses          | `dress()` in `sky.js`, `look.wear` in `bit.js`, `EVE_MORE`, `palette.add` | yes                    |

The greeting and the switch are made by the layer, so `index.html` knows nothing of it.

## Taking it down, on or after Thu Jan 7, 2027

Nothing is urgent on the day: the page stops fetching the layer by itself. The cleanup removes code that can no longer run.

1. Delete the four `src/v46/newyear*` files and `tests/v46-newyear.test.mjs`, and take the test out of `test:node` in `package.json`.
2. In `src/v46/main.js`, remove the `newyear-season` import and the `inSeason()` block at the end of `boot()`.
3. In `tests/v46-defiant.test.mjs`, remove `newyear-season` from `PAGE` and the test named for the New Year. In `tests/v46-runtime.test.mjs`, remove the New Year tests.
4. In `PRIVACY.md`, remove the `cashio-newyear` line. Run the gates.
