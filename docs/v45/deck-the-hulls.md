# Deck the Hulls

Taken down on Sat Dec 26, 2026, in 45.11, by the list at the end of this page: every piece marked no in the table is gone and every seam marked may stay was kept. The page is kept as the record of the layer and as the pattern for the next occasion.

The holiday layer of V45 Heart of Gold. Temporary by design: it shows from Tue Dec 1, 2026 through Fri Dec 25, 2026 and is gone on Sat Dec 26, 2026, by the visitor's own calendar, with no release needed.

## What a visitor sees

- The lit bays on the ring take turns at red, green and gold. A dark bay stays dark. The same three colours show on the bay chips in the hero and on the bridge.
- Snow drifts past the gate, and falls faster on a quick scroll or when E.V.E. is asked for `snow`.
- Bit wears a cap and has five seasonal lines and one more joke.
- E.V.E. answers `holiday`, `snow`, `list` and `lights`, and a few others.
- A knock on the gate adds one bell, only with sound on.
- One switch, Holiday lights, in Bit's panel, the stations sheet and the command palette. The choice is kept in this browser under `cashio-holiday`.

Paused or reduced motion holds the colours and the flakes where they are. With no WebGL there is no snow and no ring; the chips, Bit and E.V.E. still take part.

## How it is put together

| Piece                      | Where                                                                            | Stays after the season |
| -------------------------- | -------------------------------------------------------------------------------- | ---------------------- |
| The dates and `inSeason()` | `src/v45/holiday-season.js`                                                      | no                     |
| Everything the layer does  | `src/v45/holiday.js`, `src/v45/holiday.css`                                      | no                     |
| The fetch, in season only  | `src/v45/main.js`, the import and the last lines of `boot()`                     | no                     |
| The switch                 | two `data-holiday-toggle` buttons in `index.html`, hidden until the layer starts | no                     |
| A guest layer in the sky   | `dress()` and `guests` in `src/v45/sky.js`                                       | may stay               |
| What the lit bays wear     | `dress.bay` in `src/v45/sky-fleet.js`                                            | may stay               |
| Something for Bit to wear  | `look.wear` in `src/v45/bit.js` and `src/v45/bit-draw.js`                        | may stay               |
| Words taught to E.V.E.     | `EVE_MORE` in `src/v45/eve.js`                                                   | may stay               |
| One more palette command   | `add()` in `src/v45/palette.js`                                                  | may stay               |

The seams are general and cost nothing when unused, so they may stay for the next occasion.

One rule for a guest in the sky: the fleet is painted before a guest is, so a painter that changes `dress.bay` answers true and the sky draws once more. Without that a still sky, with motion paused or reduced, is left a frame behind.

## Taking it down, on or after Sat Dec 26, 2026

Nothing is urgent on the day: the page stops fetching the layer by itself. The cleanup removes code that can no longer run.

1. Delete `src/v45/holiday.js`, `src/v45/holiday.css` and `src/v45/holiday-season.js`.
2. In `src/v45/main.js`, remove the `holiday-season` import and the `inSeason()` block at the end of `boot()`.
3. In `index.html`, remove the two `data-holiday-toggle` buttons.
4. Delete `tests/v45-holiday.test.mjs` and take it out of `test:node` in `package.json`.
5. In `tests/v45-heart-of-gold.test.mjs`, remove `holiday-season` from `PAGE` and the test named for Deck the Hulls. In `tests/v45-runtime.test.mjs`, remove the two holiday tests and the `calendar` they share.
6. In `PRIVACY.md`, remove the `cashio-holiday` line.
7. Run the gates. The built page should be byte for byte the page of the release before, apart from that release's own changes.
