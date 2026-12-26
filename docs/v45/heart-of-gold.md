# V45 Heart of Gold release contract

Prepared Wed Dec 2, 2026 over three preview rounds. Doug approved it for publication the same day.

## Scope

- The front door at `/` is rebuilt: one flight through a live WebGL sky, seven stations on glass panels above it, and a bridge of instruments on screens 2000 pixels and wider. The camera is a function of the scroll and nothing else moves it but the jump to a world and the improbability drive.
- V44 Navigator stays reachable, unchanged in content, at `/v44/` (noindex, canonical to itself, with a line in its footer naming the current site). Its receipt is preserved byte for byte at `/v44/site-release.json`, and its own unit, build and browser tests run against it there. `public/passage.js` now treats `/v44/` and the interactive rooms as the pages that take part in the passage.
- The page title says what the site is and then names the release, `Doug Cashio · cAshIo · Local AI workshop · V45 Heart of Gold`, which `scripts/check_release_consistency.py` enforces.
- The ring is the record: one bay per container in `public/status.json`, hatches for the virtual machines and rim beacons for the verified snapshots. Dark lights are chosen by `darkSlots` in `src/v45/util.js`, so the chips on the page and the lights in the sky agree for any record.
- The screening room opens on House Cashio: Heart of Gold (`public/v45/heart-of-gold.mp4`, 1920 by 804, 72 seconds, H.264 and AAC). Its voices and effects were made with ElevenLabs; its picture was filmed from this page's sky; its score is original. `public/v45/provenance.json` and `public/sfx/v45/provenance.json` record where each file came from.
- Old bookmarks follow `src/v44/legacy.ts` on load and on a live hash change. Shared helm routes use the format and rule in `src/v44/route.ts`, so a link from either edition opens the same route.
- The page keeps the strict policy: `default-src 'self'` with no inline code, inline styles, data images or third party origins. Its only fetches are its own sound files under `/sfx/`, named where they are made, after a visitor turns sound on.

## Acceptance

- Every one of the nine scorecard categories at 9.0 or above before Doug is asked to approve.
- `npm run test:artifact` and `npm run test:v45` pass, with axe at zero WCAG 2.2 AA violations on a desk and a phone and no sideways scroll from 320 to 3822 pixels.
- Pause and reduced motion leave a complete still page; the improbability drive says so instead of running.
- Evidence on the page equals `status.json`. Dates read like Wed Dec 2, 2026.
- No hyphens or em or en dashes in visible copy, except handles such as @james-cashio.

## Known limits

- The sandbox renders WebGL in software, so the sky's frame cost and look must be confirmed on a real GPU.
- The film's mix was set by measurement, not by ear. Its voices, and how they say Cashio, need a listen.
- The record was the observation of November 22, 2026 when 45.0 shipped. 45.2 replaced it with the observation of December 4, 2026.

## 45.1 · the trailer recut (Thu Dec 3, 2026)

- The film's improbability drive sequence (0:37 to 0:53) is replaced by the heart of gold engaging; Bit says only yes or no, in a high robotic voice. The page's own improbability drive is unchanged.
- The film, poster, thumbnail and captions keep their addresses; the page asks for the film and captions with `?v=recut-20261203` so no cached first cut is shown.
- The words printed on the page and the caption file stay line for line the same, as `tests/v45-heart-of-gold.test.mjs` checks.
- Rollback for this round is `35f2a419623fd2e3df1615a5f518d530c3c6ecbf`.

## 45.2 · the record of Dec 4 and a new film (Fri Dec 4, 2026)

- `status.json`, `public/status.json` and `public/evidence/status.json` carry Omnius's read only observation of December 4, 2026, checked against his evidence log. The record of November 22 is archived at `public/evidence/status-2026-11-22.json`, as each earlier record was.
- His method notes named the hypervisor's own tools; the published methods describe each check without naming them. `sourceProposalSha256` is the SHA-256 of his export exactly as he wrote it.
- The screening room opens on House Cashio: So Long, and Thanks for All the RAM (`public/v45/so-long.mp4`, 1920 by 804, 123 seconds, H.264 and AAC), about how the lab got built: 1996, the green screens, thirty years of help desks, the method, the lessons and the record. Heart of Gold and the first trailer stay beside it. The film's figures are the record of December 4, 2026, and its note says so.
- Its words are printed on the page and match its caption file line for line, as `tests/v45-heart-of-gold.test.mjs` checks for both films.
- The dev toolchain's flagged packages are patched (`minimatch` 11.0.10 by override, `cross-spawn` 7.1.2, `ws` 8.23.1); `npm audit` reports none.
- Rollback for this round is `9d0a54330bd6658091459e61798d217676fabfc6`.

## 45.3 · one film and the Arms Atlas (Sat Dec 5, 2026)

- The screening room keeps only So Long. The Heart of Gold trailer and the first trailer leave the page with their notes and word lists; `public/v45/heart-of-gold.*` and `public/assets/hero/cashio-trailer-*` stay in the repo and are still published at their addresses.
- The reel's studio shorts are replaced by the Cashio Arms Atlas (`https://claude.ai/artifact/Du721AjwtPnc3VdfPkzoqg`, public). "Enter the Studios for the full collection" stays. The Atlas also has a hangar card. Both pictures are cropped from Doug's screenshot of the atlas.
- The endcard offers Encore and the Atlas. The improbability drive keeps its own button on the page.
- Sound: `bus()` routes every cue through a `DynamicsCompressor` (threshold -12 dB, ratio 6) before the speakers; the fold cue's gain goes from 0.6 to 0.78 so the jump and the landing play within 0.1 dB of each other.
- Rollback for this round is `469cf725f27cb9ee2b7323d02916053090c26a79`.

## 45.4 · the four rooms (Sat Dec 5, 2026)

- `src/v45/rooms.css` loads last on every room page, both editions (`scripts/prerender-rooms.mts` ships it as `/assets/v45-rooms-<hash>.css`, named for its content, and the interactive edition moves it after the V40 room styles). It maps the room colors to the V45 palette, puts a fixed sky still behind each room (`public/v45/rooms/<room>-sky-1920.webp`, 1280 under 1100 pixels wide) under a dark scrim, turns `main > section.room` into one glass panel with 22 pixel cut corners, and gives the header the front door's chips, full width, in the panel's column. Forced colors hide the sky.
- The skies are frames of the front door's own sky renderer, with its overlays hidden: the helm for Starship lab, the heart of gold for the Principles Engine, the ring for the Studios and the far gate for Flight heritage.
- Bit: `src/v45/bit-draw.js` holds the drawing the front door uses, and `src/v45/room-bit.js` puts him in the bottom right corner of every interactive room with three lines per room. He says hello once, a press cycles his lines, and he only animates while motion is on and the tab is visible. The reading editions run no script, so they show `public/v45/rooms/bit-still.webp` instead.
- Phones: the wordmark and the way back each get their own line, and the 80 pixel band the old site bar left above the header is gone.
- The Studios posters were checked against their films: each is already a frame of its film at more than the card's display size, so they were left as they are.
- Rollback for this round is `42bc4ea93161fc244f2ebc216e85472cb8718618`.

## 45.5 · the atlas card catches up (Sat Dec 5, 2026)

- The hangar card for the Cashio Arms Atlas now reads 106 general arrangement sheets from 20 countries and three joint programs (it read 99 from 14) and mentions Argus, the guide on the newest sheets that lights up every control and walks a visitor through the page.
- The reel thumbnail badge reads 106 sheets, and Bit's line in `src/v45/main.js` counts a hundred and six drawings.
- The counts come from the atlas's own hub as published on Sat Dec 5, 2026. The pictures are unchanged.
- Layout: `.hangar .th` takes `width: 100%` and `min-width: 0`. Stretched to a row taller than its 16:9 box, it used to keep the ratio by growing wider than its grid column and covered the start of each line of the card's words; it now keeps the column width and the picture crops to fit, measured at 1024, 1440 and 3822 pixels wide with a gap of 19 to 28 pixels between picture and words.
- Rollback for this round is `76b889611d1bf07ca8f452fa253bba9fe65c4edf`.

## 45.6 · one look everywhere (Sun Dec 6, 2026)

- Crawl: every page reachable from the front door (16 pages and 23 files) answered 200 with no console errors before the pass.
- Scenes over a room: `src/v45/rooms.css` gives `#helios-studio` and `#helios-flight` the front door's controls (cut corners, pearl for `.lens-share-world`, `.lens-journey-toggle`, `.bs-pulse` and `.lensing-film-play`, blue for `aria-pressed="true"`, inset focus) and plain panel edges. `src/v40/room-scenes.ts` adds `public/v45/room-faces.css` after a scene loads its face rules, so the names "Oxanium" and "Exo" resolve to the front door's files instead of the older faces. The V43 edition is untouched.
- Standalone pages: `public/v45/pages.css` loads last on `/cashio.html` and `/404.html` with the front door's faces, a sky still (the heart of gold for the workspace, the far gate for the off chart page), glass panels, cut corner controls and Bit's still. The off chart page is rewritten in that look with the same words and a line from Bit; its CSP now allows the site's own scripts and styles only. Links to `/#work` and `/#rooms`, which no longer exist, now point at `/#worlds`.
- Text size: `public/v45/text-size.js` (a classic script in the head, so a page opens at the chosen size) stores Standard, Large or Larger under `cashio-text-size` and steps through them from any `[data-text-size-toggle]` button, saying the new size to screen readers. The front door scales its root size by `--cashio-text-scale` (`src/branding/cashio-tokens.css`) and zooms its header back so it keeps its size; the rooms and the standalone pages zoom their main content. Reading editions run no script and have no button.
- Earlier editions: V43 (through `src/v40/render-footer.ts`) and V39 add the note V44 already carried, with an underlined link to the current site; V37's note says an earlier front door rather than the previous one.
- Audit: `npm run audit:site` passes at desktop and phone on the front door, two interactive rooms, a reading room, the workspace page, the off chart page and V43. V39's remaining finding (the focused skip link overlaps the mark) is in the archive as shipped.
- Rollback for this round is `37b7aedaf9bb7f6eac0240469845b9aa383ed383`.

## 45.7 · the ring answers a touch (Thu Dec 10, 2026)

- Review: a nine category scorecard of 45.6 measured 8.9 of 10 with six categories under the 9.0 bar. This round takes its fix list and its wow moves.
- Gate: `sky.js` gains `paintSpin`, `spinBy`, `spinHold`, `angleAt` and `pickLight`. The hoop turns about its own axis under a drag that begins on it, coasts, and springs back to rest so `TH0` and every anchor stay true. Ring labels hide while it is turned.
- Lights: `lights()` keeps each light's place on the wall. `pickLight` projects them, skips the ones facing away, and returns the nearest within a reach that follows their apparent size. `main.js` shows `[data-light-tag]`: slot, count and state only.
- Arrival: `openWorld` assigns `/rooms/<id>/interactive/` when the jump completes, if the page is served over http and is not marked `data-preview`. A `pageshow` handler restores the page after the back button.
- Frame: `paintAnchors` pads the gate's frame by six percent of its width, keeps its readout under the header (`hudH + readoutH`), and on stacked pages stops it above the hero and marks it `.cut`. On a phone the readout drops its range line (`.rng`) and keeps two tight lines, so it clears the hoop's rim.
- Wide: `layout()` measures `hullRight()` for the workshop and the last station and centres their models between the panels and `#bridge`.
- Types: `tsconfig.v45.json` checks `src/v45` (JavaScript, `checkJs`) through `npm run check:v45:types`. The first run raised 23 findings; all are fixed with JSDoc types, none silenced. The build script is pinned by the release gates, so the check runs from a test in `tests/v45-heart-of-gold.test.mjs` (part of `npm run test:artifact`) instead. It is a lenient check: `noImplicitAny` and `strictNullChecks` are off.
- Frames: `frame()` and `bitTick()` read no layout. `measure()` takes the page's height and Bit's place when a station, the body, main or Bit changes size (one `ResizeObserver`), on window and visual viewport resize, when the pointer changes kind, on a back button restore and when the tab comes back into view. There is no timer. `--p`, `--rail` and `--veil` are written on `.progress`, `.rail .ship` and `#scrim`, never on the root, where each write restyles the whole page. `tests/v45-runtime.test.mjs` counts layout reads during a scroll, and grows the page outside main to check it is measured again.
- Record: the observation of December 10, 2026 came from the fleet's public observation tool at 5:02 PM Central. Rollback for this round is `e7188336fb26bd8e9014cffec0323f926d228abc`.

## 45.8 · every light has something to say (Fri Dec 11, 2026)

- Review: a nine category rating of 45.7 measured 9.0 of 10 with five categories at the 9.0 bar, and three outside reviewers averaged 8.2. This round takes all nine fixes and all six moves from it.
- Clearance: `survey()` keeps the page's headings, text and panels as boxes in page coordinates, taken in `layout()` and `measure()`, never in a frame. `behindWords()` fades a world or the far gate that would sit behind one. `sky.cover()` reports what shows, for the tests.
- Windows: on a stacked page each `.station` paints its own dark (a gradient that is clear over `--win` at its top), so the clear band scrolls with the page. `ride.js` gives `windowOfSky()`: where the window on the screen is, and how far down the screen the sky sits so the model stays in it. `camAt()` adds that to the vertical offset. Labels show between `winTop` and `winTop + winTall`; worlds use `outsideWindow()`. `#worlds` sets `--win` to 44svh and `layout()` moves the second waypoint back so five bodies fit. With no window on the screen `update()` returns before drawing (`sky.resting()`).
- Keyboard: `button.anchor.press[data-a="heart"]` stands outside `#anchors`, which is hidden from assistive technology, and is positioned by `paintAnchors()` like any label. `sky.light(set, i)` flares a light by slot and says whether it is in view. The card is `[data-light-card]`, run by `lights.js`; `[data-light-name]` is the polite live region.
- Story: `[data-light-story]` carries `data-for-record="2026-12-10"` as typed text, not a template value. The card shows it only while that date is the record's. `tests/v45-heart-of-gold.test.mjs` fails when they differ, and `scripts/refresh-record.mjs` takes the story out when it installs a newer record.
- Workshop: `state.send` runs from 0 to 1 and `state.sendHost` names the host. `sendLeg()` splits the trip into five legs for the drawing (`paintSend()` in `send.js`, wires sampled once on the first press) and for the sky (`paintSend()` in `sky-workshop.js`).
- Film: `.screen.opening` runs `iris` on the video and `iris-ring` on `.iris` for 1.1 seconds; `html.house` dims the rest of `#cinema` to 0.34 unless it is hovered or holds focus. The end card's doors are `[data-end-board]` (calls `openWorld("starship")`) and `[data-end-record]`.
- Pace: `pace.js` averages real frame times, ignores the first five seconds after the sky starts or resumes, counts one long stall as one slow frame, and after 1.5 seconds above 24 ms answers with a step below the current pixel ratio: 2, 1.5, 1.25, 1, 0.75. It takes the sharpest step that should be fast enough, reckoning that drawing time follows the count of pixels, so a sky a little behind gives up one step and a sky far behind goes straight to the floor.
- Split: `heart-of-gold.css` is an index of `@import` lines over `src/v45/css/01-base.css` to `17-refinements.css`. `tests/v45-heart-of-gold.test.mjs` reads the parts back in that order and checks the folder holds no part the index does not name.
- Page files: `main.js` was 1,888 lines and is now the frame and the boot, 304 lines. Each part of the page has a file beside it: `shell.js` (saved choices, the stations, the handles to the sky and the scroll, the toast), `record.js`, `bit.js`, `motion.js`, `eve.js`, `helm.js`, `evidence.js`, `send.js`, `cinema.js`, `rooms.js`, `gate.js`, `nav.js`, `palette.js` and `input.js`. The move is by whole top level statements and no function body changed. A module can only assign its own variables, so boot hands the sky and the scroll to `shell.js` through `setSky()` and `setLenis()`.
- Sky files: `createSky()` was one function of 1,946 lines. `sky.js` (471 lines) now calls eleven builders in order and keeps the frame: `sky-kit.js` (renderer, scene, camera, the seeded dice), `sky-paint.js`, `sky-backdrop.js`, `sky-ring.js`, `sky-traffic.js`, `sky-fleet.js`, `sky-planets.js`, `sky-workshop.js`, `sky-streaks.js`, `sky-lens.js` (the camera's path, the layout, the labels) and `sky-pick.js`. A builder takes the earlier parts it needs, unpacks the names it uses, runs its statements as they were written and returns the names later parts use. The nine values that change while the page runs and are read by more than one part (the stacked flag, the window of sky, the ride, the view height, the three values of the gate's turn and the owed frame) live on `kit.view`.
- Proof of the sky's move: with motion off the sky's clock stands at zero and its dice are seeded, so the same scene gives the same bytes. The sky was drawn at 48 states (every quarter station of the flight, the jump, the legs of a sent request, the improbability drive, house lights, a knock, six lights flared, a pointer offset) at five screen sizes, before and after: 240 pictures, byte for byte the same, with the same draw calls, labels and picks.
- Source tests: `tests/v45-heart-of-gold.test.mjs` reads the page's files and the sky's files as one text each, in the order `main.js` and `sky.js` load them, and fails if either stops loading a part or the order drifts.
- After the review: three outside reviewers read the branch and two of their findings were faults. Both are fixed, each with a browser test, and a check one of them asked for found a third.
  - The lights without the sky: the light tag and the Evidence card moved out of the boot into `lights.js`. The card counts its slots and its dark ones from the record (`darkSlots()`), so it steps, speaks and tells the dark bay's story on a machine with no WebGL; with a sky it also flares the light. A test removes WebGL before the page loads and steps every bay.
  - The story, said: a paragraph that appears is seen and not heard. `[data-light-say]`, a polite live region inside the card, speaks the dark bay's story once and is cleared after eight seconds so it is not read twice. This came from reading what Chrome hands a screen reader for the card, Bit's panel and the palette, which a reviewer asked for; the other two were sound.
  - Motion off: with motion reduced or paused the sky used to hold the arrival's frame for the whole page, so the gate stood behind every later station and its labels were printed over their words. This is older than this release. `frame()` in `main.js` now stands the sky at the still of the station on the screen (`state.p = state.station`) and cuts to the next one when the page reaches it: no flight, no easing, and no speed for the streaks to follow. These are the stills of the 240 pictures. Pausing in the middle of a flight settles on the nearest station.
  - Station links: the page moves by script, so the browser did not move the keyboard's place as it does for a plain link. `goTo()` in `nav.js` now gives the focus to the station it goes to, a frame later so a sheet or a panel that closes on the way has handed the focus back first. A station takes `tabindex="-1"` and, like `main`, wears no ring. The stations sheet, the header links, the flight plan, the number keys and the palette all go through it.
  - Skip to content: `main` takes `tabindex="-1"` and `goTo()` moves focus there, so the next Tab lands in the page instead of the header.
  - The last station: from 760 pixels wide the Ship's log runs the full width of `.doug-grid` under the bio and the contact card, in two columns from 1100, so the left column no longer ends in an empty area.
  - Rings and the bridge: `behindWords()` takes a `reach`, how far a world's rings run past its body (2.35 radii for the Studios world). On a wide screen that world now fades before its rings reach the bridge. In flight it gets there faster than it can fade. The camera is a pure function of the flight, so on a wide screen the frame points it where the flight will be, 0.2 seconds ahead in four steps (`AHEAD`, `STEPS` and `aim()` in `sky.js`, `goneOrOverBridge()` in `sky-lens.js`), and a world that will be over the bridge or out of view by then starts to go now, at `LEAVE`, faster the faster the flight. A world with all of itself out of view waits unseen, so on the way back it fades in where it is clear instead of appearing over the bridge. Its glow and its rings reach past its body (`FRINGE`), so a world whose body has left the view can still show at the edge of the screen; that is left as it was, except over the bridge (`pastBridge()`). The flights a station link makes were played frame by frame at 144 frames a second, with the link's own duration and easing. At 3822 by 1387 pixels, from Worlds to the workshop three worlds were 92 to 100 percent visible when they first reached the bridge; on the way back, 96 percent; on a jump from the last station to Worlds, 84 to 87 percent. After the change the most any world shows over the bridge is under half a percent there and 1.4 percent at 2600 and 2048 pixels wide, in those flights, in longer jumps and in a slow scroll. With motion off nothing moves, so there is nothing ahead: a sweep of the same flight in 76 still steps changes the picture at three steps and nowhere else (two where the rings would have crossed the bridge, one where a glow stood at its edge), and the 240 pictures above are still byte for byte the same, with one draw call fewer at 18 of the 240 states, where a world wholly out of view is no longer drawn. The first version of the out of view rule hid a sliver of glow at the screen's edge in 14 of the 240; the pictures caught it, and `FRINGE` is the correction. A browser test plays the flight.
  - Types: every sky builder names the types of the parts it is given, `kit.view` is a typed literal, and the strict project (`tsconfig.v45.strict.json`) covers eight files: `pace.js`, `ride.js`, `sound.js`, `util.js`, `shell.js`, `record.js`, `sky-kit.js` and `sky-streaks.js`.
- Rollback for this round is `b2bdcec08399ea5da0e13adb1065b510fc93d3cc`.

## 45.9 · four lines open (Fri Dec 11, 2026)

- Record: the observation of December 11, 2026. Base counts came from the fleet's public observation tool at 8:36 PM Central and the quorum flag from the cluster status read a moment later. Four more values came from the fleet's own agent, which worked under a written order: counts, dates, yes or no and kinds only, nothing that names a machine. `provenance.fleetAgentObservedAtUtc` is when it finished, and `provenance.sourceProposalSha256` is the SHA-256 of its answer as written.
- Checked before use: lane kinds add up to the lane count, passed does not exceed tested, enabled jobs do not exceed definitions, both observation times are one instant, no date is after the record's own, and the answer carries no address, hardware address, guest id or local host name (the patterns in `scripts/refresh-record.mjs`).
- New fields: `scheduler.enabledJobs`, `backup.restoreReceiptDate` and `backup.guestRecoveryDrill`. `scheduler.enabled` is whether the scheduler was running; `scheduler.definitions` is how many job definitions it keeps.
- Open or sealed: `OPENED` in `scripts/v44-status.mjs` lists the four lines a record can open, each with a `read()` that returns a short value and a whole sentence built from the record. `openedList()` returns the lines that hold a value and have no reason to withhold them. `checkStatus()` stops the build when a line is both, or neither.
- Page: `{{status.openedSection}}` prints a section above the sealed lines, or nothing when no line is open. Each opened line is a native `details` with its value in the summary. `.seals.opened` in `10-evidence.css` draws it, `unseal` wipes the hatching off once when `.station.seen` arrives, and `15-breakpoints.css` stacks the line on a narrow screen.
- E.V.E.: `open` and `opened` print the lines, the opening line counts them, and `backups` reads the restore sentence from the record. The same record reaches the V44 edition's terminal (`src/v44/eve.ts`).
- Kept sealed on purpose: lane counts and routing, by the rule in `scripts/check_release_consistency.py` that an unverified route withholds both lane counts. The test's own counts are not printed anywhere. Full recovery, because the drill restored one guest.
- V43 reading edition: `src/v40/evidence.ts` derives the scheduler, local model and restore sentences from the record, and the four places that typed them now read those.
- Story: `[data-light-story]` carries `data-for-record="2026-12-11"`. The refresh tool took the earlier one out; it was typed again after the stopped container was checked against the inventory.
- Rollback for this round is `2f572ff44e3d02432cfed5552087634e2e5c327a`.

## 45.10 · Deck the Hulls (Thu Dec 17, 2026)

- Record: unchanged, the observation of December 11, 2026. A fresh one needs a dated export from the fleet.
- Holiday layer: see `docs/v45/deck-the-hulls.md` for what it is, the seams it uses and the list for taking it down. It is fetched only in season and the season ends by itself on Sat Dec 26, 2026.
- Type floor: the last block of `src/v45/css/17-refinements.css`. On a stacked page the listed labels take `0.75rem`; from 1100px each takes `max(12px, its designed size)`, so a wide screen, where the root is larger, does not change. Measured before on a 390px phone: 109 pieces of text under 12px, smallest 9.6px.
- Bit's lane: `html.js body:not([data-here="arrival"])::after` in the same file, on a stacked page only. `footer` gained bottom padding there so the last links clear it.
- Privacy note: rewritten for the current film and the current storage keys. The receipt link reads Earlier recovery receipt.
- Left alone on purpose: the Arms Atlas card (its Argus line was added in 45.5), the room greeting bubble (a timed hello that clears by itself), and the cache rule for films and posters (a change on the zone, not in the repo).
- Rollback for this round is `b39e2e6dc41f4008004bdd119c754e7314aba7db`.

## 45.11 · the lights come down (Sat Dec 26, 2026)

- Record: unchanged, the observation of December 11, 2026. A fresh one needs a dated export from the fleet.
- Holiday layer: removed by the list in `docs/v45/deck-the-hulls.md`. The layer had stopped being fetched by itself that morning, so the page a visitor sees did not change. `src/v45/main.js` and `tests/v45-runtime.test.mjs` are again the files of 45.9.
- Kept from 45.10: the type floor and Bit's lane in `src/v45/css/17-refinements.css`, the rewritten privacy note and the Earlier recovery receipt label.
- Kept seams: the guest layer in `sky.js`, `dress.bay` in `sky-fleet.js`, `look.wear` in `bit.js` and `bit-draw.js`, `EVE_MORE` in `eve.js` and `add()` in `palette.js`. Each is empty until a guest uses it.
- Left in a browser: a visitor who switched the lights off keeps an unused `cashio-holiday` entry in local storage until the site data is cleared. Nothing reads it.
- Rollback for this round is `59e46a95988677106190ce2a2188e965bcea8ce4`.
