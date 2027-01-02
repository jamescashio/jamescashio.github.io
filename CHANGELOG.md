# Changelog

## V46.1.0 · Defiant · 01-07-2027

What follows the fireworks, and a first visit that no longer stalls. Doug saw it in a private preview on Fri Jan 1, 2027 and set the day. The record stays the read only observation of December 31, 2026. The look is the same.

Passing traffic. Space folds beside the gate, a ship drops out of warp, crosses the open sky and jumps away. There are twelve, drawn from plain shapes in `src/v46/flyby-ships.js`: real craft, a red convertible, a teapot and Bronte from the NX Lab. No film's ship is among them. A visitor presses "Hey, I recognize that" for the name and a line, and the page counts them in this browser only. A button calls the next one in, Bit has lines, E.V.E. answers `traffic`, `hail` and `warp`, and a switch turns it off. Motion paused or reduced means an empty sky and a polite note. `main.js` fetches the layer only when the New Year's layer is out of season.

The first visit. On Windows the browser built the sky's largest drawing programs in the middle of the opening and the page stood still, for about 28 seconds on a fast graphics card. The noise the sky is painted with now comes from one small table made once, every program is prepared before it is drawn with, and the gate's light is dimmed, never removed, so nothing is built twice.

The fixes. The Atlas card opens on a picture with the whole carrier in it. The default text is one step smaller, and Large on the text button is close to the old size. On a wide screen an instrument is whole or absent, never cut at the bottom. The starship's legend has a ground behind it.

Gates, named because they changed. `tests/v46-traffic.test.mjs` is new. `tests/v46-runtime.test.mjs` gains a test for the traffic and one that makes every program slow and counts the early ones, and its scroll test now times Bit's own looks by the clock, because a slow machine failed it one run in two.

Rollback is the previous production commit `3b7c858b193acbc087e4eebe589ac97c759d4ccd`.

## V46.0.0 · Defiant · 01-01-2027

Named for the ship docked at Deep Space Nine: a small prototype with too much engine for her hull, who nearly shook herself apart at full power, carried a borrowed cloak and wore a hull number that starts with NX. The structure, the words, the logo and the seven stations stay. The record is a new one: the read only observation of December 31, 2026.

The cloak. The gate arrives hidden and appears while a visitor watches. One button, the C key, the palette or E.V.E. hides the whole page again, and one press brings it back. A visitor with motion paused or reduced gets the gate as it always was.

The hangar. Worlds leads with the rebuilt Roadster Studio, which turns under a drag or the arrow keys and opens its doors, beside the Cashio Arms Atlas with 114 drawings. Under them NX Aeronautics Lab opens with seven concept aircraft on one wet ramp: Pegasus, Tyto, Pelican, Talos, Chiron, Zephyr and Bronte. Each name is a door to that aircraft's lab at cashio.us/nx, and the card says how large a lab is and how long it takes to build before anyone opens one.

The starship. The Starship lab runs on the page: twelve requests travel between the ship and its cloud relay, and a lever cuts the link. It uses the same rules as the full room, it asks nothing of any AI service, and it is fetched only when a visitor comes near it.

What moved. The Studios card left Worlds and its films stay in the Cinema. The Principles engine and Flight heritage are one line under the hangar.

The new film. The Cashio Arms Atlas in one minute plays in the screening room and from a button on the Atlas card: 114 exhibits, sound effects and no talking. A desk gets the wide cut at about 13 MB and a phone held upright gets its own cut at about 6 MB. Both are served from this site, with captions and every line on the page, and nothing is fetched before a visitor presses play. The Atlas card now says how long a sheet takes to build.

The scale. At the last station a scale weighs what a ton of error messages looks like, at one error to a page.

The polish. Bit no longer talks over somebody who is reading: his line waits for open sky and stops when a card comes under it. The opening keeps real time on a slow device. A finger that scrolls past a card no longer fetches the page behind it. The Ship's log shows this release and folds the last edition away, and the Roadster card lists three things to do.

The record. The scheduler, its jobs, the local model setting and the practice restore were read again by the fleet's own agent, whose answer is identified by `sourceProposalSha256`. A new part, Since the last record, gives three dated changes: one guest restored from an encrypted offsite copy, spending ceilings on the guarded paid routes, and the share of enabled jobs on the local lane.

The New Year. Fireworks burst behind the gate and the last shell writes 2027 around the heart of gold, with a countdown before midnight, a hat for Bit, and words for E.V.E. It is a guest layer that is fetched only in season, by the visitor's own calendar, and takes itself down on Thu Jan 7, 2027. Motion off means no fireworks, and sound stays by invitation. `docs/v46/new-year.md` says how it comes out.

The share picture. A link to the site now shows the gate, the signature and the headline, at `/v46/share-defiant.jpg`, made from the page itself by `scripts/build-v46-share-card.mjs`.

The code. V46 lives in `src/v46`. V45 Heart of Gold is preserved at `/v45/` with its own code in `src/v45`, its page in `v45/index.html` and its receipt byte for byte at `public/v45/site-release.json`. The holiday layer stays with V45, where its season has ended.

Gates, named because they changed. `tests/v46-defiant.test.mjs` and `tests/v46-runtime.test.mjs` cover the new front door, and the V45 suites now read `/v45/`.

Rollback is the previous production commit `59e46a95988677106190ce2a2188e965bcea8ce4`.

## V45.10.0 · Heart of Gold · 12-17-2026

Deck the Hulls: a holiday layer that takes itself down, and three small fixes from a nine category rating made on December 17, 2026. The record stays the read only observation of December 11, 2026. The look is the same.

The holiday layer. From now through Fri Dec 25, 2026 the lit bays on the ring take turns at red, green and gold, snow drifts past the gate, Bit wears a cap and has five seasonal lines, and E.V.E. answers `holiday`, `snow`, `list` and `lights`. A knock on the gate adds one bell for a visitor who has turned sound on. The record is never dressed up: a dark bay stays dark on the ring and on the page, and every count is the record's.

How it comes down. `src/v45/holiday-season.js` holds two dates and one function. `main.js` asks it once, after the sky is made, and fetches `holiday.js` only in season, by the visitor's own calendar. On Sat Dec 26, 2026 nothing is fetched and the page is exactly the page without the layer, with no release needed. A visitor can switch the lights off sooner from Bit's panel, the stations sheet on a phone, the command palette or E.V.E.; the choice is kept in this browser under `cashio-holiday`. Paused or reduced motion holds the colours and the flakes still. `docs/v45/deck-the-hulls.md` lists every file and seam for the cleanup.

What it costs. The layer is one script and one stylesheet fetched after the first frame, under 7 KB before compression together, and one more draw in the sky. The link preview image is unchanged, because other sites keep it long past the 26th.

Small type has a floor. On a phone 109 labels were set under 12px at the Standard text size, the smallest at 9.6px, and 63 were still under it at Large. On a stacked page each is now three quarters of a rem: 12px at Standard, 13.5px at Large, 15px at Larger. On a wider screen each keeps its designed size and stops at 12px.

Bit has a lane. On a stacked page copy ran under Bit, and a sentence could end behind his glass. A soft edge along the bottom of the screen now takes the copy before it reaches him. It waits until the page has left the gate, takes no clicks, and goes away in the clean view.

The paperwork. `PRIVACY.md` described a film that left the homepage and named a storage key the homepage no longer uses. It now names the current film, says it plays with sound once Play is pressed, and lists every preference the homepage keeps in the browser. The receipt link under the record reads Earlier recovery receipt, since the record beside it cites a later drill.

Gates, named because they changed. `tests/v45-holiday.test.mjs` is new: the season's two edges, the lazy fetch, the rule that a dark bay is never dressed, and the copy rule for the layer's words. `tests/v45-runtime.test.mjs` gained a browser test that moves the page's calendar into the season and past it. The page's module list in `tests/v45-heart-of-gold.test.mjs` gained `holiday-season`, with a budget for the layer's two files. The pinned receipt version and dates moved to this release.

Rollback is the previous production commit `b39e2e6dc41f4008004bdd119c754e7314aba7db`.

## V45.9.0 · Heart of Gold · 12-11-2026

Four lines of the record that were sealed are open, and the record is a new one: the read only observation of December 11, 2026. The look is the same.

What opened. Whether the job scheduler is on, how many jobs are scheduled, the main local model's context window, and a practice restore. Each line shows its value beside its name and opens on a sentence that says what was read and what that does not prove. The values were read by the fleet's own agent under a written order that allowed counts, dates, yes or no and kinds only. Its answer was checked for arithmetic, dates and private details before any of it was used, and `sourceProposalSha256` is the SHA-256 of that answer as it was written. The base counts and the quorum flag were read again the same evening with the fleet's public observation tool.

What stayed sealed. Six lines. Public lane counts and routing stay sealed by the release gate that has always held them: a routing test ran, not every lane answered from its own route, and an unverified route withholds both lane counts. Their reasons now say that a test ran. Full recovery stays sealed too: a drill restored one whole guest, started it in quarantine, checked it and removed it, and one guest is not the fleet. The record carries the drill's date as `backup.guestRecoveryDrill` and leaves `backup.fullSystemRecovery` null. The private model catalog, the software versions and what runs on each server stay private as before.

How the page says it. `scripts/v44-status.mjs` knows which lines a record can open (`OPENED`) and builds each sentence from the record's own values, so no figure is typed. A line is open or sealed, never both and never neither, and the build stops on a record that breaks that. `openedList()` feeds the page, the record the page carries and E.V.E., which answers `open` with the same lines and no longer says that no restore rehearsal was run when the record holds one. The first time the Evidence station comes up, the hatching on each opened line wipes off and leaves the line; with motion off the lines simply stand open.

The earlier editions follow the record. The V44 edition's terminal and the V43 reading edition said in fixed words that the scheduler, the local model and a restore were not measured. They now say the record's value when it has one and the old sentence when it does not (`src/v40/evidence.ts`, `src/v44/eve.ts`).

The dark bay's story is told again for this record, after a check that the one stopped container is still the idle spare.

Gates, named because they changed. `checkStatus()` gained the rules above. The pinned expectations that follow the record moved with it: the receipt and record dates, the scheduler, local model and restore values in `tests/flight-experience.test.mjs`, the V43 edition's scheduler line in `tests/release-gates.test.mjs` and its restore sentence in `tests/preview-runtime.test.mjs`. `checkObservation()` in `scripts/refresh-record.mjs` now looks at an observation's date before anything inside it, so an old one is still refused as old. The rule that an unverified route withholds both lane counts was not touched.

Rollback is the previous production commit `2f572ff44e3d02432cfed5552087634e2e5c327a`.

## V45.8.0 · Heart of Gold · 12-11-2026

Every recommendation of the nine category rating of Fri Dec 11, 2026: nine fixes and six new moves. The look is the same and the record is the one of December 10, 2026.

The sky stays clear of the words. On a desk a world or the far gate fades when it would sit behind a heading, a panel or the bridge (`survey()` and `behindWords()` in `sky.js`, measured outside the frame). On a phone or a tablet the dark that keeps the words readable now belongs to each station and scrolls with it, and the sky shows clear only in the window at the top of a station. The station's model lives in that window: it comes up the screen with it, rests, and leaves with it (`ride.js`, plain arithmetic on the scroll with its own unit tests). Labels and worlds keep inside the window, Worlds has a taller window and a farther camera so all four worlds and the far gate fit, and while no window is on the screen nothing is drawn at all. At laptop widths the page's column ends before Bit begins, the Helm's lanes sit clear of its panel, and on wide screens the bridge's flight plan is a list of links and the left rail stands down.

Things are said once. The screening room's list keeps the one other film; the film on the screen, the Arms Atlas and the Roadster each have one home. The hero says what a bay is, the bridge names the lights instead of repeating the counts, and the Ship's log keeps December with a link to everything before it.

The ring opens to the keyboard. The heart's label is a real button that follows the heart, so a click, a tap or the Enter key presses it. At Evidence a card steps through the lights one at a time with the arrow keys, says each slot and state aloud, and flares the light on the ring (`sky.light()`, `sky.darkLights()`). The dark bay tells its story there: it is an idle spare, switched off on purpose, confirmed read only from the server's own configuration on December 11, 2026, with no name, number or address published. The story is typed against the record of December 10, 2026, and a test fails if a newer record would inherit it. The ten withheld items stand as a wall of sealed lines, each a native `details` that opens on its reason (`{{status.withheldWall}}` in `scripts/v44-status.mjs`).

Three more moves. Bit offers sound once, at the first touch of the gate, and keeps the answer; the header switch is still the way to change it. At the workshop, Send a request runs one gold packet from You to Hermes, to Zeus or Apollo in turn, and home for review, in the drawing and in the sky together (`sendLeg()` in `util.js` keeps the two in step); with motion off the trip is told instead of shown, and it says it is an illustration. The film opens through a ring of blue light, the rest of the screening room steps back while it runs, and it ends on an encore and two doors: board the starship, or see the latest record.

Under the hood. A sky that runs slow for a second and a half drops to a softer step and does not climb back (`pace.js`); how far it drops follows how slow it ran. On a renderer that could draw two frames a second, a cloud browser drawing in software at 2880 by 1800, the sky reached its softest step ten seconds after it started and then drew ten frames a second. The stylesheet is seventeen ordered parts under `src/v45/css/`; the split left the built stylesheet byte for byte the one the single file produced, and the rules added after the review came later. Eight files pass a strict type project of their own (`tsconfig.v45.strict.json`, run by `npm run check:v45:types`): `sound.js`, `ride.js` and `pace.js`, which touch nothing on the page, and `util.js`, `shell.js`, `record.js`, `sky-kit.js` and `sky-streaks.js`. `main.js` was one file of 1,888 lines and is now the frame and the boot, with each part of the page in a file beside it: fourteen of them, moved by whole statements, no function body changed. `sky.js` was one function of 1,946 lines and now builds its scene from eleven builder files and keeps the frame. The sky's move was checked by drawing it with motion off at 48 states and five screen sizes, before and after: 240 pictures, byte for byte the same. `scripts/refresh-record.mjs` (`npm run record:refresh`) prepares a record refresh from one observation file: it checks it, refuses private details, keeps the record it replaces, installs the new one and moves every date and count that must follow. It publishes nothing and schedules nothing.

Gates, named because they changed. The safety job's time limit is 45 minutes, up from 35: at 35 one run was cancelled and the same commit passed in 34 on a rerun. The Roadster idle drawing check lets a frame that is already queued run before it starts counting, for at most three seconds: on the release runner one ran 400 ms after it was asked for and was counted as idle drawing; the assertion itself is unchanged. The tests that pinned the screening room's list and the film's end card follow the new content. The source policy test reads every script of the front door instead of a list of three, reads the page's files and the sky's files as one text each in load order, and fails if either list drifts; its check that the renderer loads after the page now looks for the awaited import itself. The test of a request's round trip polled for stages that last half a second to a second, and on the release runner a poll fell either side of one: it now writes each stage down as it happens and checks the whole sequence, which is stricter. The front door's browser tests went from eleven to twenty four, and the unit tests gained three files.

After the review. Three outside reviewers read the branch before it was offered for approval, and two of their findings were faults. The Evidence card needed the sky: on a machine with no WebGL it never appeared. It now lives in `lights.js`, counts its slots from the record, and steps, speaks and tells the dark bay's story with no sky at all. Skip to content scrolled the page and left the keyboard in the header: it now moves focus into the page. A reviewer asked what a screen reader is handed, and reading that from the browser found a third fault: the dark bay's story appeared and was never spoken. The card now says it once. Two things seen on a wide screen are also fixed: a world fades before it reaches the bridge, in flight as well as at rest, and at the last station the Ship's log runs under the bio and the contact card instead of leaving half the screen empty. With motion off the sky held the arrival's frame for the whole page, its gate behind every later station and its labels printed over their words; it now stands at the still of the station on the screen and cuts to the next. That one is older than this release. A station link, the stations sheet and the number keys moved the page and left the keyboard where it was: the station now takes the focus. Each fault has a browser test.

Review: the light card no longer needs the dark bay's story to be on the page. The record refresh takes a story that belongs to an earlier record out, and the card would have stopped at the first light after one. It now says the plain state when there is no story, and a browser test takes the story out and steps every bay.

Rollback is the previous production commit `b2bdcec08399ea5da0e13adb1065b510fc93d3cc`.

## V45.7.0 · Heart of Gold · 12-10-2026

A touchable gate, the fixes from a nine category review of 45.6, and a fresh record. A drag on the hoop turns it (`sky.spinBy`, with a coast and a spring back to rest, so the lights always return to the record's own places). Every bay, hatch and rim beacon answers the pointer or a tap with a tag that gives a slot number and a state and nothing else (`sky.pickLight`). The hero's count climbs in step with its bays, and Bit points at the heart of gold once after sixteen quiet seconds at the gate. With motion on, a world card ends its flight inside the room (`/rooms/<id>/interactive/`, warmed on hover or focus); with motion paused, in a preview or from a saved file the arrival card remains. Share this route draws a 1200 by 630 card on a canvas and offers it to the Web Share sheet, then falls back to sharing or copying the link. Bit's line sits under the header as a Comms transmission, next to Bit at the gate, and stays in the Comms instrument on the bridge layout. Layout: the gate's frame clears the hoop's outer wall and the header, drops its corners and stops above the headline on stacked pages; wide only header chips keep `inline-flex`; on wide screens the workshop and last station offsets are measured from the panels and the bridge instead of fixed; labels never show behind the bridge. Phones: the main action is on the first screen with Bit beside it and each station opens on a shorter sky. Record: `status.json` and its two copies carry the read only observation of December 10, 2026 (20 of 21 containers, 2 of 3 virtual machines, 2 hosts, quorate, 301 snapshots listed, 23 of 23 latest verified); the record of December 4 is archived as `public/evidence/status-2026-12-04.json`. Person microdata returns to the profile. E.V.E.'s log is taller on a desk. Lazy images decode off the main thread and, where the browser can compile in parallel, the sky compiles its materials once after load. The live page's own JavaScript (`src/v45`) now has a type check of its own, `npm run check:v45:types` through `tsconfig.v45.json`; the 23 findings from its first run are fixed, and a test in the artifact suite runs the check so the gate chain holds it. The build script itself is pinned by two release gates and is unchanged.

Rollback is the previous production commit `e7188336fb26bd8e9014cffec0323f926d228abc`.

Frame rate fix · 12-10-2026: scrolling now holds the screen's full frame rate. Measured on Doug's RTX 3080 at 3440 by 1440 and 90 percent zoom, the live page scrolled at 79 to 82 frames per second on a 144 hertz screen, with single frames of 49 to 160 ms at some stations. Two lines caused all of it. Every frame wrote the scroll progress and the rail position as custom properties on the root, which restyles every element of the page, and then read Bit's place with `getBoundingClientRect`, which made the browser do that restyle on the spot: 8.3 ms of a 6.9 ms frame, on 2,042 of 2,044 frames. Now `measure()` reads Bit's place and the page's height when a station, the page around the stations, Bit, the window or its visible part changes size, when the pointer changes kind and when the page comes back into view, with no timer, and `frame()` writes `--p`, `--rail` and `--veil` on the one element that uses each, only when the value changes. With the same two changes patched into the live page in his browser, the same scroll ran at 144 frames per second with no frame over 21 ms. A browser test counts layout reads during a scroll and fails against the shipped build (94 reads in 90 frames). A second one grows the page outside main, on a desk and on a phone, and checks the progress bar still tells the truth. Three independent reviews before merge asked for exact triggers in place of a timer, and those are the triggers listed above. Nothing a visitor sees is different. The compile warm up from this release stays, though it was not the cause, and draft pull request 250 covers the preserved V44 edition only.

Rollback for the frame rate fix is `98bf5bf6a6f21f048e33c1062b08e46341448456`.

Storm page · 12-10-2026: the storm page at `/storm/` now asks search engines not to list it, with a robots `noindex` tag in its head. The page stays up at the same address and nothing on it changes. It was never in the sitemap and no page of the site links to it. `tests/storm-security.test.mjs` holds the tag on the authored page and on the page as published. The Cloudflare mirror picks the tag up the next time its workflow can deploy; that workflow still stops at its credentials check.

Rollback for the storm page change is `ba84210fde392d7725b0eafd76ace12adba7c6d5`.

## V45.6.0 · Heart of Gold · 12-06-2026

A consistency pass across every page a visitor can reach from the front door. The Studios worlds (the Lensing Observatory, the Celestial Forge and the film player) and the starship's first flight, when they open over a room, now use the front door's controls: cut corners, a pearl primary action, blue for what is chosen and the front door's panel edges, with focus drawn inside each control. Over a room their faces resolve to Oxanium and Exo 2 (`public/v45/room-faces.css`), where they had fallen back to the older faces. The V43 edition, where the same scenes open, keeps its own look. The workspace page (`/cashio.html`) and the page that says an address is off the chart (`/404.html`) take the V45 look from a new shared sheet, `public/v45/pages.css`: the front door's faces, a still of its sky, glass panels, cut corner controls and Bit in the corner. Their links now land on stations that exist (`/#worlds` where they pointed at `/#work` and `/#rooms`), the workspace title loses its long dash and two hyphenated phrases lose their hyphens. A text size control, Aa, now sits in the header of the front door, every interactive room, the workspace page and the off chart page: Standard, Large or Larger, one setting kept in the browser (`public/v45/text-size.js`), with the headers holding their size so every control still fits. V43 and V39 now say in their footers that they are earlier editions, kept as they shipped, with a link to the current site, as V44 already did, and V37's note calls itself an earlier front door. The new site audit passes on the front door, the rooms, the workspace page, the off chart page and V43; the one finding left on V39, the skip link overlapping the mark while it has focus, was already there and stays with that archive.

## V45.5.0 · Heart of Gold · 12-05-2026

The Cashio Arms Atlas card in the hangar catches up with the atlas itself. It now counts 106 general arrangement sheets from 20 countries and three joint programs (it said 99 from 14), and says that the newest sheets bring Argus, a guide that lights up every control on the page and walks a visitor through it. The reel's thumbnail badge reads 106 sheets, and Bit's line about the atlas next door counts a hundred and six drawings. The ship's log gains the entry. A layout fix rides along: on screens wide enough to set a hangar card's picture beside its words, a card whose words ran taller than the picture let the picture grow wider than its column and cover the first letters of each line (live on the atlas card since 45.3). `.hangar .th` now keeps the column's width and crops the picture to fit. Nothing else on the page changes, and the pictures stay the crops of Doug's own screenshot.

Rollback is the previous production commit `76b889611d1bf07ca8f452fa253bba9fe65c4edf`.

## V45.4.0 · Heart of Gold · 12-05-2026

The four rooms (Starship lab, Principles Engine, the Studios and Flight heritage) now look like the front door. One shared stylesheet, `src/v45/rooms.css`, loads last on every room page, interactive and reading editions alike: each room sits on a still of the front door's own sky taken at its world's stop, the room becomes one glass panel with the front door's cut corners, and the header carries the front door's colors, chips and column, full width and lined up with the panel. Bit now keeps every interactive room company in the bottom right corner with three lines per room, drawn by the same code as the front door's Bit (`src/v45/bit-draw.js`), resting while motion is paused or the tab is hidden; the reading editions show a still of him. On phones the header no longer runs the wordmark into the way back, and an empty band above the header is gone. Every word, control, link and film in the rooms is unchanged. The Lensing Observatory and the Celestial Forge still open in the V43 edition.

## V45.3.0 · Heart of Gold · 12-05-2026

The screening room features the new film, and the Cashio Arms Atlas joins the hangar. At Doug's request the Heart of Gold trailer and the first trailer leave the screening room, along with their notes and word lists; their files stay in the repo. The studio shorts give their place in the reel to the Cashio Arms Atlas, the Argus Drafting Room's register of general arrangement sheets, and the link to enter the Studios for the full collection stays. The Atlas also gets a card in the hangar beside Roadster Studio, with a picture made from Doug's own screenshot. With one film, the endcard offers Encore and a way to the Atlas in place of the next film and the button nobody should press; the improbability drive is still on the page. Sound: every cue now plays through one gentle limiter, so a voice line and its tones together never clip, and the jump's fold cue is raised to match the landing (it is mastered 5.9 dB quieter than the warp). Rollback is the previous production commit `469cf725f27cb9ee2b7323d02916053090c26a79`.

## V45.2.0 · Heart of Gold · 12-04-2026

The record, refreshed on December 4, 2026. Doug asked for the fleet figures to be current instead of twelve days old, and Omnius ran a fresh read only observation at 6:12 PM Central from a task order written for it. It found 19 running containers out of 21 (two stopped), 2 running virtual machines out of 3, 2 hosts answering with the cluster quorate, and 298 snapshots listed with 23 of 23 latest snapshots verified. The figures were checked against his evidence log and their arithmetic before publishing. Quorum was measured, so its withheld reason is gone and the tests now expect it measured. His method notes named the hypervisor's own tools, which the record itself says are private, so the published methods describe each check without naming them. The evidence log stays private, and the record of November 22 is archived beside the earlier ones.

A new film opens the screening room: House Cashio: So Long, and Thanks for All the RAM, two minutes about how the lab got built. Doug asked for an intro about building the lab, funny and humble, with what he learned and what the lab can do, in the IT Crowd and Douglas Adams register, and for a little of his journey. It starts in 1996 with his first Sun workstation, passes the green screens, Windows and the cloud (somebody else's computer), and thirty years of help desks and their first law, then the lab: two hosts, twenty one containers and a small crew of AI agents who argue politely. His method is discover, build, break (mostly break), and E.V.E. adds verify, improve, document and demonstrate. The lessons are a backup is a rumor until you restore it, quality picks the model and cost only breaks a tie, and the machines can think but you still decide. The figures are the fresh record, read by E.V.E., including the restore rehearsal still pending. Bit says yes twice and no once; the title is followed by a rating of DP, don't panic. The voices and new effects are ElevenLabs, the picture is this page's own sky filmed a frame at a time, and the score is synthesized for it. Heart of Gold and the first trailer stay beside it, and the page prints the new film's words line for line with its captions.

The dev toolchain's flagged packages are patched: `minimatch` moves to 11.0.10 through the existing override, `cross-spawn` to 7.1.2 and `ws` to 8.23.1, and `npm audit` reports none. They are build and test tools only; nothing in the published site changes because of them.

Rollback is the previous production commit `9d0a54330bd6658091459e61798d217676fabfc6`.

## V45.1.0 · Heart of Gold · 12-03-2026

The trailer, recut. Doug watched House Cashio: Heart of Gold, liked all of it except the improbability drive, and asked for Bit to speak like a small 1982 computer that only says yes or no, with the heart of gold in place of the drive and new music and effects close to the rest. He approved the recut on Thu Dec 3, 2026.

From 0:37 to 0:53 the film is new. E.V.E. says do not press it; Bit says yes and presses it. The heart of gold engages: a gold flash, a shockwave ring, gold dust, the gate turning gold and a heartbeat trace across the screen, while the narrator says "Heart of Gold... engaged!" E.V.E. then asks Bit whether it is real gold (no) and whether it is a real heart (yes), a checklist ticks each answer, and she closes on the record not changing. In the workshop scene Bit no longer shouts icosahedron; he says no, and the correction is written above the struck word. The rating card now reads "Contains mild sentiment and a robot who only says yes or no."

Bit's voice is an ElevenLabs take run through an original synthesizer vocoder, high, robotic and crushed to an early 1980s sample rate. The narrator and E.V.E. keep their voices; E.V.E.'s last line is her original take. The polka is gone: the new cue keeps the score's key, chords and instruments, moves to the major with a sequenced synth arpeggio, and its heartbeat lands on the same beats as the heart on screen. The new effects are ElevenLabs too. The rest of the film and its score are unchanged.

The film keeps its addresses with a version query (`?v=recut-20261203`), so no cached copy of the first cut is shown; the poster, the reel thumbnail, the captions and the words printed on the page were made again from the recut, and Bit's reviews of both films lost their teapot. The improbability drive on the page itself, the gate's heart and its button, is unchanged. Rollback for this round is the previous production commit `35f2a419623fd2e3df1615a5f518d530c3c6ecbf`.

## V45.0.0 · Heart of Gold · 12-02-2026

Named for the ship in Douglas Adams's _The Hitchhiker's Guide to the Galaxy_ that runs on improbability. Doug asked for a nine category review of V44 Navigator and then for a redesign, radical if it earned it, with tens in every category and the wow factor most of all. He reviewed three preview rounds and approved this one on Wed Dec 2, 2026.

The front door is rebuilt as one flight. A live WebGL sky sits under the page (`src/v45/sky.js`, Three.js loaded after the page paints) and the camera is a function of the scroll: from the transit gate at the arrival, through the ring, past the four worlds and the far gate, down to the workshop where Zeus, Apollo and Hermes stand as towers and a crystal, along the helm's lanes, and back out to the ring for the evidence. The ring is the record. Each bay on it is a container in `status.json`, lit if it was running when counted, and the hatches and rim beacons are the virtual machines and the verified snapshots; the page and the sky draw the same dark bays from the same figures (`darkSlots` in `src/v45/util.js`). The fleet powers on bay by bay on arrival. The gate's film ripples under the pointer and when a ship passes through.

The gate has a heart. At its center a small gold heart beats twice and rests. Press it, or the gold button in the ship's log, and the improbability drive runs for six seconds: the sky turns once, the lights go every color, Bit turns gold and the odds count down, and then everything is exactly where the record left it. With motion paused it says so and leaves the page still.

The screening room opens on a new film, House Cashio: Heart of Gold, 72 seconds, filmed one frame at a time in this page's own sky. The narrator, E.V.E. and Bit are ElevenLabs voices speaking an original script, and the sound effects are ElevenLabs too; the score is synthesized for it. Every line is on screen and in the caption file, which adds speakers and sound descriptions. The first trailer stays one tap away, still muted with captions on, and the reel now shows real previews for The Sovereign, the studio shorts and the Roadster Studio. When a film ends Bit gives a short review with an encore, the other film, and a button nobody should press.

Everything else carries over in the new design: the seven stations, the helm and its shared routes (a link from either edition opens the same route), E.V.E. reading the dated record, Bit in the corner, a bridge of instruments on wide screens, a command palette and clean view, sound effects only and off until asked for, and one switch for motion. Old bookmarks keep working: station aliases land on their station and other editions' deep links open those editions, by the same rules as before (`src/v44/legacy.ts`).

V44 Navigator is preserved at `/v44/` with its receipt at `/v44/site-release.json`, out of the index, and its own browser tests now run there. The passage between a world card and its room now belongs to that edition and the interactive rooms; the new front door makes its own jump and takes no part.

The page keeps the site's strict policy: its own files only, one script and one stylesheet, no inline code or styles and no data images. The figures are filled from `public/status.json` at build time by `scripts/v44-status.mjs`, which now fills both editions, each naming its own release. The record is the same dated observation of November 22, 2026: 20 running containers out of 21, 2 running virtual machines out of 3, 2 hosts reporting running guests, and 23 of 23 latest snapshots verified out of 277 listed. A release does not re-date it.

What could not be proven here. The sandbox has no GPU and cannot listen. The sky was measured in software and the film's sound was mixed by measurement; its voices and its look on a real screen need Doug's eyes and ears. Rollback is the previous production commit `8e70b73c7ea0a0a88012897de75e2ea2c51e8b9b`.

## V44.5.0 · Navigator · 11-22-2026

Named for the Guild Navigators of _Dune_, who steer a ship through folded space. Doug looked at Holtzman on his own screen and said it was fine and left him without the wow he had hoped for. That was fair: Holtzman was safe polish, and it was never scored for wow. He said go on the two largest ideas, so this release is a swing at the front door's best moment and at how the page sits on his screen.

The jump. Opening a world card used to cut to the room with a short morph. Now it is travel. The page falls away, the sky flies the camera to the far gate and through it in that world's own color (blue for the starship, amber for the principles, violet for the studios, red for the heritage), the view folds into that light, and the room opens out of the same light on the far side, behind a ring that crosses the screen. It takes just over a second. Choosing a card, with a pointer or by focus, lights the far gate in that world's color first, so the gate reads as the door to the worlds before anyone uses it. The room is fetched while the camera flies. Back from the room, by its own link or the browser's button, lands on the page as it was. With motion paused or reduced a card is a plain link, and a new tab or window is left to the browser. Where the sky is a painting (no GPU to speak of) the page draws a plainer version: one ring of the world's light, then the fold.

The bridge. On a screen at least twice as wide as it is tall, from 2400 pixels, the page no longer sits as a column in the middle of an empty sky. It reads on the left, and the right is a window: the gate stands in it at the arrival, unobstructed, and past the gate the far gate hangs large in it, where a chosen world lights it and a jump flies to it. Seen that large the far gate shows a segmented hull and a row of ports. The column keeps the width it had. Bit moves to the corner of the window.

The arrival, finished on Sat Nov 21, 2026. Begin the transit now lights the gate's warp for the whole flight down to the screening room instead of only scrolling there. The sky leans further after the pointer, so the stars, the gate and the sun read at different depths. Beside the transit button the arrival offers a second way in, straight to the helm, the most hands on thing aboard. On touch screens the helm's switches and the badge links are a full 44 pixels tall.

The live sky now starts past the gate as well as at it. A visit that began mid page, such as a reload, used to keep the painting until the visitor returned to the top, which would have left the jump on its plainer version for no good reason. Mid flight, between the two, the painting still holds.

The approach, added on Sun Nov 22, 2026. The gate now carries a pilot's marks. Four corners hold it in a lock, a small ring marks the point a pilot flies through, and a tag reads the gate's range and closing speed. Scrolling toward the gate counts the range down and reads the closing speed from how fast you scroll; the corners grow with the gate and fall away as the camera passes through. A first visit arrives instead of simply loading: the painting drifts closer out of the dark while the marks find the gate and read Acquiring, then Locked once the gate opens, and only then does the live scene take over and send its light front round the ring. The gate also answers a knock. Click or tap the gate itself and a light front races round the ring while the marks flash and count the knocks. Knock forty two times and the gate answers the way the Guide would. With motion paused or reduced the marks stand still and the gate stays quiet. Every control on the page works without them, and they are hidden from screen readers along with the rest of the sky.

The record, refreshed on November 22, 2026 from new read only checks of the cluster and the backup store: 20 running containers out of 21, 2 running virtual machines out of 3, 2 hosts reporting running guests, and 23 of 23 latest snapshots verified out of 277 listed. The November 6, 2026 record is archived unchanged at `/evidence/status-2026-11-06.json` and joins the list of earlier records.

A narrow world card now tightens the tracking of its tag instead of breaking it onto a second line, so the four titles in a row line up at laptop widths.

What could not be proven here. The sandbox has no GPU. The shader's frames were rendered directly and the page was stepped through a jump on a held clock, which shows the wiring and the look, but nothing here has seen the jump at full speed on a real screen. Its pace, 1050 milliseconds, is a judgment that needs Doug's eyes.

Housekeeping on Sun Nov 22, 2026. The merge carried a stray link named node_modules that pointed at a build machine's folder. Nothing from it reached the site, but the deploy replaces it while installing packages, so the live build stamp read as built from a changed tree. The link is gone, the ignore rule now covers a link as well as a folder, and a test fails if the repository ever tracks a link or anything named node_modules again.

## V44.4.0 · Holtzman · 11-13-2026

Named for the effect in _Dune_ that folds space, because pages now fold into one another. Doug asked what else would push the site toward a ten and then authorized a gloves off pass. This release is what that pass found worth building.

The passage. A world card on the front door and its room share a view transition name, so in browsers that carry a view across a page change the chosen card opens into its room and the room folds back into its card on return. The stylesheets do the work. One small script in the head of the front door and of each interactive room, `public/passage.js`, makes the browser finish those stylesheets before it starts the page, because a browser that starts the page first drops the passage now and then, and it keeps a paused visitor still on arrival. Measured in headless Chrome on the release build: 80 passages into the four interactive rooms and 60 back to the front door, and none was dropped. Before the script the front door lost 3 of 40 and an interactive room about one in three. A reading edition stays free of script and, since the review round below, takes no part in the passage: it simply opens. Paused motion and the system's reduced motion setting hold the passage still.

The rooms. The four rooms and their reading editions were still set in the older edition's faces, a wide display face and a different text face, which was the largest remaining difference between them and the front door. They are now set in the front door's own Oxanium and Exo 2, and they preload those faces instead of the old ones. The faces carry names of this site's own inside the rooms, because the film and flight scenes that open over a room register the name Oxanium as an alias for the old face.

The gate. Three small ships use it: two come through toward the viewer and one leaves through it. Each starts as a point inside the opening and sweeps past in front of the near hull, which gives the gate its scale. The posters are painted again.

The widest screens. Above 3200 pixels the page takes one more step, to a 2040 pixel frame and 22 pixel text, so on an ultrawide at full width it no longer sits as a narrow column in a sea of sky.

The share card. The card shown when the site is shared had the same fault the contact card had: the signature's black ground showed as a box on the card. The card now keeps only what is lighter than itself, and its line is set in Oxanium.

Looked at and left alone. Depth on the world cards already existed. Hover previews in the cinema were judged not worth their weight for a list of three films. Porting the six experiments from the V43 archive is a rebuild of seven interfaces and deserves a release of its own.

Review round · 11-13-2026: the first build that reached the site offered a passage to every page a visitor left the front door or a room for, and most pages take no part: the archives, the films, the reading editions. Nothing looked wrong, but the browser reported an error in the console of each such page on arrival, and the Public Site Safety run on main caught it on an old command deck bookmark (it had passed on the pull request, because the error is intermittent in that browser). The passage is now kept to the pages that take part. `public/passage.js` ends an offer toward any page except the front door and the interactive rooms before it starts, and answers for the promise an ended passage rejects. A reading edition no longer opts in, because it runs no script and so could not end an offer of its own; the rules moved from the shared room stylesheet to `src/v40/room-passage.css`, which only an interactive room loads. Measured on this build in headless Chrome: 94 departures from the front door and two rooms through every link to another page of the site, with no error; 60 passages into the four interactive rooms and 40 back, none dropped. The built site is tested so that no page can opt in without the script, and the front door's browser test follows links to the archives and fails on any console error. `npm run check:v36:runtime`, the check that caught this, is part of `npm run verify` but was not run locally before the release; it was run for this round and passes.

## V44.3.0 · Heighliner · 11-12-2026

Named for the Guild ships of _Dune_ that fold space, because this release belongs to the gate. Doug reported that on his ultrawide screen the ring looked low in resolution and was hard to read as anything more than some sort of space ring. Two causes were found and both are fixed. First, the gate was drawn as a flat band whose edges were softened over about five pixels. It is now a hoop with real depth: a lit deck, the inner wall of the far side washed by the gate's own light with a conduit and one emitter on every segment, and the outer wall of the near side in shadow with two rows of ports and a cold line of sky light along its lower edge. Four clamps brace the hoop under its red beacons, a recessed channel carries running lights that chase around the deck, the outer plates split once more, and the energy lip rides the deck's inner edge all the way round. Every edge is now one pixel sharp at any size. Second, the live gate's backing store was held to 2.1 million pixels and could never rise, because a frame that arrives on a 60 Hz display's own beat says nothing of the room left; on a 3440 by 1440 panel the gate was drawn at about 42 percent of the screen's pixels and stretched. The gate now asks the GPU: a frame is timed now and then, and while it is cheap the backing store climbs a step at a time to the screen's own pixels, up to a native 4K screen. A step the device cannot carry is taken back and not tried again. A paused or idle gate sharpens itself the same way. The gate is also paced in the display's own beats, which ends a fault where a 75 Hz display read as slow and was stepped down to the smallest backing store. The posters are painted again from the new gate, at twice their size and averaged down, with 3840 pixel wide posters added for 4K and ultrawide screens.

Doug also reported being sent to a different version of the site with its menu on the other side. That was the preserved V43 edition, whose film player the rooms borrowed: a film chosen in a room opened V43, and closing it left the visitor on V43's home page with its left rail. An interactive room now opens the cinema, the lensing observatory, the signature forge and the first flight over itself, and closing one returns to the same spot in the same room; the browser's Back does the same. A reading edition runs no script, so its links still open the preserved player, and closing it now returns the visitor to the room they came from. The preserved edition says that it is an archive and points to the current site from its first line and from the foot of its rail. The rooms carry the front door's own mark and wordmark and no longer call themselves V43. The Helm's link to the six other experiments says that it opens the V43 archive.

Polish round · 11-12-2026: Doug asked that the cAshIo signature on the contact card show only the letters and their symbols instead of looking cut out and pasted on. The card had hidden the artwork's painted black ground with a blend and an oval mask, which left a visible oval and cut the outer orbit. The card now uses a clear signature: the approved artwork with its ground made transparent by `scripts/build-signature-clear.py`, every other pixel keeping its light and the letters staying solid, so the letters, the orbits and their glow sit directly on the card. Laid over black it reproduces the approved artwork; nothing is repainted or generated, and the kit's manifest, provenance and guide record it. The gate's outer wall takes a solid hull tone, lit from the deck above and darker toward the keel, so it no longer reads as a pane of sky, and the posters are painted again to match.

The Sovereign, Argus Cut · 11-13-2026: Doug asked for the two minute parody to be funnier, with less happening on screen at once. The film on this page and its YouTube link are replaced with a new cut of the same two minutes, same picture and same score. One joke holds the screen at a time: a caption sets up and a card pays off, where before a card, a sticker and a caption could all speak at once. Eight of the ten stickers and two of the eight cards are gone, ten caption lines that repeated a joke are cut, and new lines are written in: the documentation that calls a step intuitive, a five minute estimate that comes back later, and a first user who would like dark mode. The captions track follows the new lines. The earlier cut's files stay in the repository and its YouTube upload stays up, so the change can be undone by restoring the previous manifest. Doug ordered publication on 11-13-2026.

## V44.2.0 · Bitmaxing · 11-12-2026

Named by Doug for Bit, the copilot in the corner. Bit now looks toward the visitor's pointer: its body leans, its ring tips and its lit core sits a little that way (a mouse or pen only; touch leaves it facing forward). It blinks now and then. While E.V.E. is typing an answer Bit thinks along: the ring wobbles, a second ring crosses it and the moon hurries, and it brightens when she finishes. A tap makes Bit swell and settle and throws a few sparks; a lane chosen at the Helm, a film or a joke throws more. The moon leaves a short wake along its ring. Bit's card opens from its corner and each new line rises into place. Elsewhere: the Helm resolves its lane's name out of noise, left to right, when the decision changes, with the words set at once for anyone not watching; the four worlds arrive one after another; the screen's play button sends out a ring of light every few seconds while it waits on view; the call to action's arrow nods on hover. The release identity, title, footer, receipt and E.V.E.'s version answer follow the new name. Pause and reduced motion leave every one of these still and complete, and nothing here makes a request. Bit is this site's own drawing and behaviour. `npm run test:v44` gains Bit's thinking and the lane's decode (43 tests). Rollback for this round is the previous production commit `d31f5cf453c547c0ec95c1af055d98146076ad5a`.

## V44.1.0 · Mentat · 11-12-2026

A rendered nine category review of the live Drummer front door, and what it found. Named for the human computers of _Dune_: after the Butlerian Jihad, people trained to do the thinking themselves. The composition, the seven stations and the Drummer contract are unchanged. On screens with room, the arrival now says who is speaking before the first scroll: in IT since 1996, over twenty years in cybersecurity, 21 Claude Academy badges, under the lede and above the call to action; short screens and phones leave those facts to the Doug station so the call to action keeps the first screen. The dated record says how old it is in the visitor's own words ("today", "yesterday", "6 days ago") beside its date, worked out in the browser from the printed date with no request. Windows high contrast and other forced color palettes now show what a fill alone used to say: the chosen work, a switch that is on, the current station, and the call to action as a bordered button; cut corners become whole rectangles there. With motion on, a line of light crosses "You still decide." once as the page arrives, and a world's picture pushes in when it is chosen; Pause and reduced motion leave both still. `npm run test:v44` gains the facts, the record's age and a forced color check. The footer's updated date moves to Thu Nov 12, 2026; the observation record keeps its own date of November 6, 2026. The page title now says what the site is before it names the release, `Doug Cashio · cAshIo · Local AI workshop · V44 Mentat`, and the release checker holds it to that. The footer names the release and the front door it is built on. Doug approved publication on 11-12-2026; rollback for this round is the previous production commit `9ea478929687cc32063a986903997584c035d557`.

Bit and the maps · 11-12-2026: Bit is redrawn. It is now a glass icosahedron in platinum around a lit core, with far facets seen through near ones, a glint on the facet that faces the light, one ring and one small red moon, drawn at four times its old resolution. It turns for a few seconds after any scroll, pointer or key and then rests; it turns faster when watched, opens its facets in a small rhythm while it speaks, spins once in approval of a lane or a film, and goes red and nearly still while a request is held for a person. A small light on the badge says Bit has a remark about what the visitor just did, a thin band of its own light traces the badge while it is awake, and its card shows the same model large enough to watch. The Workshop's system map and the Helm's route map are redrawn in the page's own hull plates on a faint drafting grid: Hermes stands in its own light inside a slow dashed ring with one mark like a clock hand, Zeus and Apollo each carry a small meter and two lamps (drawn, not measured), marks run along the wires, packets leave a short trail and one warmer mark rides the return line back to the person. At the Helm the chosen lane lights its plate and its wire carries running marks, and a held request sends a slow red ring out from the gate. The maps move only while they are on screen. The record's figures count up to their printed values once, on arrival. Pause and reduced motion leave every one of these still and complete. `npm run test:v44` gains Bit's remark light and card portrait and the maps' on screen motion (42 tests).

## V44.0.0 · Drummer · 11-05-2026

Observation refresh · November 6, 2026: fresh read only checks report 20 running containers out of 21, 2 running virtual machines out of 3, and 2 hosts reporting running guests. The backup source listed 200 snapshots and reported successful integrity verification for 23 of 23 latest reported guest snapshots. Preserve the November 5, 2026 observation unchanged and update the current record, evidence pointer, homepage sitemap, supporting documentation and displayed date. No application health, new backup creation, restore or offsite recovery result is claimed. The V44 presentation, release dates and historical records remain unchanged.

A ground up rebuild of the front door, named for Camina Drummer of _The Expanse_. One generative transit gate, rendered live on a real GPU with a painted poster for software rendering, ignites once per visit; scrolling flies through the ring and the sky continues behind seven stations. Thirteen sections become seven, the laptop scroll drops from 13 screens to 9 and the phone scroll from 16 to 12. Station navigation replaces the side rail so ultrawide screens keep one composition. The trailer play button no longer covers the poster's rating line. Text has a 12.5 pixel floor, labels read at 14 pixels on touch screens and touch targets meet 44 pixels. Focus rings sit inside every cut corner control, the header turns solid once the page scrolls, and every arrival from 320 by 568 to 3822 by 1600 keeps its call to action in the first screen. The trailer poster shows its art without letterbox bars, the three silent clips play as one studio shorts reel, the helm draws its route, and each station ends with a way on. `npm run test:v44` checks all of this in Chrome.

The helm keeps the Odyssey routing rule and runs it in the browser. E.V.E. reads the record without a network request. Bit, Pause, reduced motion, the skip link and silent playback until asked remain. Evidence figures are printed from `status.json` at build time from the observation of November 5, 2026; the November 4, 2026 record is archived unchanged. Pause is one setting across the front door, the rooms and the preserved edition. Old deep links open the matching place in V43, and the room reading editions return to the worlds station without JavaScript. V43 Centauri is preserved at `/v43/`. Doug approved publication on 11-05-2026.

Review round four · 11-05-2026: on phones the helm's result now follows the inputs that change it, with the route map below, and choosing a film brings the screen into view under the header. The trailer keeps its 2.39 frame while it plays, and its captions sit in the lower fifth, clear of the title cards. Each station lights the deep sky in its own color, on the live gate and on the painted poster. Links to headings and fields on the page stay on the page instead of opening V43. The Workshop states its design in two sentences and leaves the limits to Evidence; the example brief says what a brief is; the archive note no longer names a release. E.V.E. opens with her own reading and stays quiet until the visitor types. The header chips keep one line, the inline stations start at 1240 pixels, the gate readout steps aside for Bit on short laptop screens, and tablets in portrait lower the ring toward the copy. The phone station sheet is a navigation landmark, focus finishes any fade at once, and the readout reads Open until a live ignition. The helm keeps the Odyssey rule and words it in this edition's voice. `main.ts` is split into stations, plates and eggs.

Review round five · 11-05-2026: the painted posters are painted again from the shader, one per composition (landscape, ultrawide, portrait and short phones), and the live gate now projects the poster's own layout, so the live scene fades in exactly over its painting at every size. The gate arrives lit; on a first visit a light front races once around the ring, and the poster flares. The arrival's words read from the first paint. Station light on the poster crossfades still layers. Labels read at 14 pixels on every screen, the station kickers carry a shadow over the sun's glow, and the signature fades into its card. Bit's card closes from the keyboard anywhere, Bit stays reachable by keyboard while it steps aside on phones, and "Open E.V.E." lands in her input. E.V.E. opens with the record's date instead of repeating its figures, and answers "helm" before the page moves. The evidence filler refuses malformed figures, the transit line follows the page's height, lanes are keyed by an id, and the stylesheet alone owns the navigation breakpoint. `npm run test:v44` adds axe at five widths, a live WebGL Pause check, Bit's keyboard close and the transit line; `npm run audit:v44` holds Lighthouse to the contract's bar.

Review round six · 11-05-2026: the trailer's note that its figures describe the lab when it was filmed now sits in view under the player. The helm says what a lane is, and screen readers hear its decision in one line. A decision at the helm reaches the sky: the far gate flares in the lane's color, red when a request is held. Plates start half lit, so reading never waits on a frame. Phones get tighter station spacing and a sharper live gate. Printing gives the words and the record on paper. Bit's card is opaque and names the station each button belongs to, so it never offers the place the visitor is at. Each text version link names its world, the screen's caption bar appears only to report a problem, the E.V.E. input has a full focus ring, and short landscape screens keep the words left of the ring. Pause holds on a return through the back forward cache in the rooms and the front door, a choice that storage refused is no longer undone, the evidence filler requires a reason for every withheld field, and the transcript reads only cue text.

Review round seven · 11-05-2026: from 761 to 1599 pixels the column leaves Bit its own corner, so Bit no longer sits on a plate, and Bit comes earlier in the tab order. On phones the helm reads in the order a decision happens: the inputs, the lane, the map that draws it, then the detail. A soft shade rises behind the arrival's words while the ring flies past. The withheld list speaks plain words, E.V.E.'s opening reads as a sentence, the map and the result both say "Held for a person", and only links that leave the site carry ↗. "Say hello" travels like the stations and lands on the card's heading. The page answers no typed shortcuts of its own; its eggs live in E.V.E. Disclosures show an open and closed mark, E.V.E. keeps her own height, the helm reads its inputs directly and follows a page restored from history, and the poster's stand in never redraws the shader. Stations breathe a little less, Bit stays out of a page without script, and the build stamps its commit so `npm run audit:v44` measures only the build of the commit it names.

Review round eight · 11-05-2026: the live scene takes over from its poster only at the gate, with a short handover, and a visitor who has already set off keeps the poster until they return; a restored context keeps the poster on a device already judged too slow. Back hands keyboard focus to the control the journey started from. On phones the helm's map comes into view when a decision lands below the screen, and its steps keep the card's margin. Bit sits after the page content in the tab order, and on touch screens "Open E.V.E." lands on her console rather than raising the keyboard. Evidence speaks plain words ("Checked without changing anything", "The published record", "Recovery receipt, Sat Oct 3, 2026"), the film note says the trailer's numbers are from when it was filmed, and quorum is described as what it is. E.V.E.'s quick commands sit in one row on phones, small captions read at 14 pixels, the call to action stays on one line at 320, and the audit runner always cleans up after itself.

Release · 11-05-2026: Doug approved publication. The branch carries main's platinum icon correction (red above blue, cache version `c-red-top-20261105`) onto the front door and the preserved V43 edition, and the November 5, 2026 observation. Under the LinkedIn, GitHub and Credly links, the Doug station folds the 20 Anthropic courses Doug completed in Sep and Oct 2026 into one disclosure, grouped as Claude, Claude Code, Building with Claude and AI Fluency; the Claude 101 badge links to its public verify page. V43's last production receipt is preserved at `/v43/site-release.json`, and rollback is commit `b21725755cab03412fd77fe85493580d5342d105`.

Academy badges · 11-05-2026: all 21 Claude Academy course badges are verified live and each name in the Doug station opens its public verification page, Claude Platform 101 included.

Deploy fix · 11-05-2026: the Pages run caught E.V.E.'s opening readout arriving after a visitor's first answer when that command brought her into view. She now keeps the opening once a visitor has spoken, and a runtime test reproduces the old order.

Shared routes · 11-09-2026: the helm gains Share this route. It hands over a link that carries the inputs in the address (`?route=research.private#helm`), through the device's share sheet where there is one and the clipboard elsewhere, and a visitor who opens the link lands on the same decision. A link the helm did not write opens the helm as it ships. Nothing is sent anywhere by the page. The Doug station now describes Doug to search engines in schema.org Person microdata on the words already on the page (name, role and the LinkedIn, GitHub and Credly profiles), with no inline script, so the strict policy is unchanged. The footer's updated date moves to Mon Nov 9, 2026; the observation record keeps its own date of November 6, 2026.

Trailer cut · 11-09-2026: House Cashio: The Trailer no longer carries stale lines. The count card and the narration now say 21 containers and 3 virtual machines, the documented inventory in the November 6, 2026 record, and the title card says Now showing instead of naming a month. The October scene source was not kept, so the lines were replaced in the finished film: the old glyphs were painted out and redrawn in the film's own type and motion, and each old narration line was removed and voiced again with the same Kokoro voice. Everything else is the October picture and sound. Captions, the transcript under the player, the film description in the Studios and `docs/house-cashio-trailer.md` follow. The front door requests the films and captions with a version stamp so a cached copy of the old cut is never paired with the new words.

Portrait · 11-10-2026: the Doug station now shows Doug. A round portrait sits at the head of the bio inside a thin ring split red over blue, the same split as the C mark, with his name beside it. The photo is the one he supplied, served from this site at two sizes with a text description, and it joins the Person microdata as the image. The footer's updated date moves to Tue Nov 10, 2026; the observation record keeps November 6, 2026.

## V43.0.0 · Centauri · 11-05-2026

Observation refresh · November 5, 2026: new read only checks report 20 running containers out of 21, 2 running virtual machines out of 3, and 2 hosts reporting running guests. The backup source listed 181 snapshots and reported successful integrity verification for 23 of 23 latest reported guest snapshots. Preserve the November 4, 2026 observation unchanged and update the current record, evidence pointer, supporting documentation and displayed date. The homepage sitemap and current release update date already identify November 5, 2026. No application health, new backup creation, restore or offsite recovery result is claimed. The V43 presentation, release dates and historical records remain unchanged.

C icon correction · 11-05-2026: the simplified platinum C now has a red upper terminal and blue lower terminal across browser favicons, headers and phone icons. Versioned icon and manifest URLs avoid stale browser caches; the root ICO fallback contains the same approved artwork. The wordmark remains red A and blue I. The signature, historical artwork, page content and interactive behavior are unchanged.

Prepared 11-04-2026. Branding corrected 11-05-2026. The publication date records this revision; the observation and historical release dates remain unchanged.

The approved platinum cAshIo identity uses sculpted lettering, electric blue and a restrained laser-red counterpoint. The original planetary artwork, typefaces, cut corners, content, media, bookmarks and historical editions remain. The full signature sits within an instrument plaque; compact wordmarks, icons, focus indicators and buttons share the same identity. The narrow phone header preserves readable controls without hiding them under the scrollbar. The capital A is red and the barred capital I is blue. The coordinated personal-site update extends platinum themes and current marks to older editions and reading rooms; historical content, films and the original interactive Celestial artwork remain intact.

The entrance gives the optional tour a clear promise and route expectation, with manual boarding and experiments available alongside it. Roadster inspection adds controlled reflections, a movable light, an optional finite light sweep and three model detail callouts. Its original geometry, Studio and Blueprint modes, camera controls and request-only loading remain. The expandable mission card shows the actual scene, decision and locally applied callsign, with fit and detail views and two compositions. Preview, save and share use the same current image; scenario links do not include names.

Keep the corrected 64 second orbit, steady illumination, motion pause, reduced motion and opt-in sound. Preserve the November 4, 2026 observation and its V41 source identity; this visual release does not claim new operational measurements. The V42 Omnius hearing and lore remain identified as history. The prior production receipt is preserved byte for byte at `/v42/site-release.json`, with rollback commit `d1728250e7968141c9d26be0b6ba90927521dec6`.

Current release labels derive from the receipt. The Node core suite executes files serially because legacy command-deck fixtures use real wall-clock timers; assertions and production timing remain unchanged.

## V42.0.0 · Omnius, Overruled · 11-02-2026

Observation refresh · November 4, 2026: new read only checks report 19 running containers out of 20, 2 running virtual machines out of 3, and 2 hosts reporting running guests. The backup source listed 161 snapshots and reported successful integrity verification for 22 of 22 latest reported guest snapshots. Preserve the November 2 observation unchanged and update the current record, evidence pointer, sitemap and displayed date. Virtual machine labels follow the observed count. No application health, new backup creation, restore or offsite recovery result is claimed.

Cinematic flight and keepsakes · 11-03-2026: the optional tour gives the starship the stage with one caption, progress and compact Pause and Close controls. Pausing or taking command restores the instruments. The finale freezes the actual scene into a mission card, with portrait and landscape PNGs, native sharing where supported and clear save and copy fallbacks. The same scenario drives the card, counters and link. Roadster Studio now has a visible editorial showcase in the main journey. Preserve the original art, fonts, gold and cyan identity, manual and reduced motion modes, and classic archive experience. No new runtime dependency or media asset.

First Flight entrance · 11-03-2026: a prominent gold invitation starts the optional thirty second tour; ordinary boarding remains visitor paced. Larger reading text, experiment results and controls improve legibility. Save and copy actions keep their labels on phones. The workshop illustrations gain shaded facets, illuminated bases and a finite light trace that respects Pause and reduced motion. The original artwork, identity and existing destinations remain. The tour button reads “Play the 30 second tour”, matching the site’s other mentions of the tour.

Homepage films · 11-03-2026: the Eagle film leaves the homepage again, as asked on October 26, 2026. Portal Arrival, the silent Zenith short of a doorway and a ringed planet, takes the second seat in the House Cashio feature picker and the cinema stop on the guided route, using its existing posters. Eagle stays reachable from the Studios room, Mission Control and its /#film=intro link. Duration and caption notes now follow each film rather than its seat.

Screening room loops · 11-02-2026: on a desktop pointer with motion on, each short film card plays a silent three second loop on hover, cut from the film itself (15 loops, 912 KB in all, the largest 172 KB). They load only after the collection opens and nears view, never on phones, with Save Data, reduced motion or Pause, and hover no longer pulls the full film file. Measured against the existing hover playback on the same machine, the loops added no slow frames.

One finder · 11-02-2026: Plot a course now opens Mission Control, and the three guided routes (Find your world, Make something click, Enter the cinema) live inside it, so the site has one place to look. The opening freezes behind Mission Control as it already did behind the routes. The observation date now prints 9 times instead of 16, about once per chapter; the evidence chapter shows its sources in plain view instead of repeating the backup receipt in a drawer, and full recovery joins the list of what is withheld. The privacy exercise and the short film list no longer sit in a second drawer inside the first, and on phones the workshop diagrams appear with their notes, shortening the scrolled phone page by about 320 px. No figures, films or experiments were removed.

Flight instruments · 11-02-2026: an orbital track drawn in the artwork’s own space now circles the planet and follows every camera move, with a sweeping orbiter and a lock on the near moon. A once per visit systems check scans the opening and brings the instruments online, chapter titles power on with a glow and a laser line as they arrive, cards answer the pointer with holographic depth and light, and primary actions carry a band of light. Every effect is finite or pausable; Pause and reduced motion leave a complete still page, and the instruments load after the opening paints. Earlier records now list all nine dated observations, newest first. The npm lint toolchain pins minimatch 11.0.1, clearing the open Dependabot advisory. This revision remains unpublished.

Combined review preview · 11-02-2026: Argus and Chronos reviews merged into one pass. One first visit route (board the starship, cut the cloud link, pick a world) matches the hero. Boarding pushes the camera through the ring before First Flight opens, and Fold space answers with a finite light fold; Pause and reduced motion skip both. Worlds, selected work and the screening room now come before the workshop and evidence. The four world entrances share the homepage header language, the reading edition becomes a quiet secondary link, and each world gets its own social card. On screens 761 pixels and wider the launch strip is styled with the opening, cutting the desktop load shift from 0.10 to 0.01. The cinema card uses text free artwork, ultrawide screens get a wider opening, the skip link is the first stop, the decorative rail swatch is gone, and an orphaned stylesheet is removed. The Eagle poster gains sized, content addressed variants. Visible copy drops its remaining hyphens. The verified November 2, 2026 observation is unchanged. This revision remains unpublished.

Observation refresh · November 2, 2026: new read only checks confirm unchanged public aggregates: 19 of 20 containers running, 1 of 2 virtual machines running and 2 hosts reporting running guests. The backup inventory lists 122 snapshots; all 21 latest reported snapshots show successful integrity results. Archive the November 1 observation unchanged and advance the shared observation date and current evidence pointer. No new restore or offsite recovery result is claimed.

Director’s cut · 11-02-2026: two illustrated build stories explain the backup receipt and decision brief through keyboard operated diagrams, decisions, results and limits. A first-visit route connects House Cashio to the routing experiment. Refine the workshop’s desktop composition, phone reading surfaces, cinema edges and project interactions. Preserve the original moving hero, all media and the verified November 1, 2026 observation. Initial styles arrive in the page, interactive code yields network priority to the artwork, and offscreen background films load only when approached in supporting browsers.

### Preserved preview history

Readability polish · 11-01-2026: larger instrument labels and captions, horizontal desktop chapter names, clearer discovery descriptions and a phone menu that opens without focusing Search. Retain the moving hero, humor, original content and dated evidence. This revision remains unpublished.

Prepared 11-01-2026. Keep the original planetary hero and black, metallic gold and electric cyan identity. Add an optional fictional hearing, four machine proposals to overrule, finite verdict graphics, contextual flight control humor and new Bit replies. Name the release after the machine overmind from the Butlerian Jihad prequels, with a publisher reference and a clear distinction between literary lore and the original comic scene. Preserve all public content, films, captions, routes and the existing dated observation. This preview remains unpublished pending final approval.

## V42.0.0 · Signature Flight preview

Signature Flight revision · November 1, 2026: restored original planetary artwork, the cAshIo celestial identity and the original headline. Added a visible camera approach and manual close view inside the existing bounded motion owner. Black, metallic gold, electric cyan and angular instruments replace the formal spectrum treatment. This revision remains unpublished.

### Earlier Prism preview

Prism revision · November 1, 2026: a photonic sculpture and a coordinated spectrum of emerald, magenta, coral, violet and pearl. Three projected light forms gain distinct color behavior, holographic destinations use individual color accents, and original illustrations regain their full colors. All content, media and dated evidence are preserved. This revision remains unpublished.

### Earlier Aurum preview

Aurum revision · November 1, 2026: an original gold sculpture, an obsidian and ivory palette, oversized editorial typography, a floating desktop chapter dock, a larger cinema and asymmetric workshop. Holographic instruments and all current interface surfaces use warm light. Existing artwork and media files remain unchanged. Complete content and verified observations are preserved. This revision is unpublished.

### Earlier V42 preview iterations

Immersive revision · November 1, 2026: an original panoramic gateway, three perspective light forms, a finite Fold space response, and a Discovery console with three paths, twelve destinations and selectable holographic beacons. The cinema gains four selectable features and the world map gains panoramic destination artwork. House Cashio, the complete original media and dated evidence remain intact. This revision is unpublished.

Prepared November 1, 2026. A new orbital interface and interactive generative light studies with the complete existing public content. The verified November 1, 2026 observation remains unchanged. V41 First Light release metadata is archived. This candidate is unpublished and awaits final approval.

## V41.0.0 · Eagle · October 23, 2026

Observation refresh · November 1, 2026: fresh read only checks confirm 2 hosts, 19 running containers and 1 running virtual machine. The backup inventory lists 122 snapshots; 21 of 21 latest reported snapshots have successful integrity results. Preserve the October 31, 2026 observation as a dated archive and update current date labels, metadata and sitemap.

Observation refresh · October 31, 2026: fresh read only checks confirm 2 hosts, 19 running containers and 1 running virtual machine. The backup inventory lists 125 snapshots; 21 of 21 latest reported snapshots have successful integrity results. Preserve the October 28, 2026 observation as a dated archive and update current date labels, metadata and sitemap.

Observation refresh · October 28, 2026: fresh read only checks confirm 2 hosts, 19 running containers and 1 running virtual machine. The backup inventory now lists 125 snapshots; 21 of 21 latest reported snapshots have successful integrity results. Preserve the October 27, 2026 observation as a dated archive and update current date labels, metadata and sitemap.

Observation refresh · October 27, 2026: repeat the read only fleet and backup checks, preserve the October 23 export, and update the current public aggregates and sitemap. The hero, telemetry badge, evidence console and footer derive their date labels from the shared observation record. The refreshed observation confirms 2 hosts, 19 running containers, 1 running virtual machine and 21 of 21 latest reported snapshots with successful integrity results; other unmeasured fields remain withheld.

Keep the ringed planet behind the opening headline and ship invitation. Place the 36 second Eagle film below the hero as a separate, optional experience, with a Next: watch Eagle link leading to its poster. Preserve the V40 visual identity and make media wait for its turn. The October 23, 2026 static observation reports 2 hosts, 19 running containers and 1 running virtual machine. The latest reported snapshot for each of 21 guests has an integrity result of ok. Scheduler counts, model configuration and restoration figures are withheld without fresh measurements. The source of truth is `status.json`.

Released through the protected main branch and verified GitHub Pages workflow. Preserve the optional 15 second cAshIo logo reveal from the previous production revision.

Polish the Eagle invitation with a prominent play control, a restrained zoom and visible keyboard focus. Balance the four worlds into two columns at medium widths, improve the Studios label contrast, and soften card tilt. Keep starfield motion consistent across refresh rates, bound its canvas size on dense ultrawide displays, and stop it while hidden, offscreen, paused or behind the cinema.

## V40.0.1 · Reading polish · 10-05-2026

Keep the reading edition within a 320 pixel screen and make its public contact link work without JavaScript. Initialize compact navigation before rendering, preserve every original media file, and verify bookmarked scenarios after their default parameters are restored.

- At 320 pixels with JavaScript disabled, the V40 header rendered desktop navigation and ran ten pixels past the screen. Navigation state now initializes before rendering, so the reading edition fits.
- The public contact address works without JavaScript through Cloudflare's documented per address email markup and a linked reading notice.
- Browser coverage verifies reading mode at 320 and 390 pixels and a visible contact link. Preserved bookmark checks accept valid default parameters while still requiring the original selection and destination.
- Version and release metadata move to 40.0.1. Bit, the cinematic composition, all seven experiments and all 175 original media files are unchanged.

## V40 · Mostly Harmless · 10-05-2026

Released. Restore Bit with original faceted geometry, local copilot replies and keyboard navigation. Preserve the Claude cinematic design, all source artwork and films, and all seven local demonstrations. Replace the editor runtime with ordinary React and external styles under the existing security policy. Retain V39 and legacy destinations.

- Make V40 Mostly Harmless the front door. The cinematic composition, eleven sections, original art and typography, sixteen films, humor and E.V.E. remain intact.
- Bit appears in the header and desktop telemetry, answers with clearly labeled scripted dialogue, and leads visitors to working experiments, evidence and Mission Control. His original faceted geometry, accessible modal and reduced motion behavior are restored.
- Compile the original composition as React source instead of shipping the editor runtime. Keep the strict production security policy and add an external CSS reading edition for visitors without JavaScript.
- Preserve V39.8 at `/v39/` with every existing world and dated evidence. Old studio, flight and command deck bookmarks keep working, and all 27 publicly linked V39 fragments still resolve.
- Run all seven V40 demonstrations locally, including a downloadable brief. Shared experiment state is hardened with own field validation, and regression tests cover malformed shared scenarios.
- Keep the shared celestial signature out of Odyssey's startup bundle so opening the preserved studio cannot boot an unrelated page.
- Add V40 and Bit to the hosted browser gates. The tag workflow uses a pinned Node setup without package manager caching and publishes through the runner's GitHub CLI, keeping the existing tag and validation requirements.
- All 175 existing media files remain byte for byte unchanged, including 25 MP4 videos. Publication was approved on October 5, 2026.

## V39.8 · First Light

Named for an observatory's first light: the first image a telescope takes after it is built. Every fact on the front page was observed again on October 3, 2026.

- Refresh the public record to October 3, 2026 from a read only fleet probe: 2 hosts online and quorate, 20 containers and 1 virtual machine running, 49 of 56 scheduled jobs enabled, Atlas configured window 16,384 tokens, and every backup snapshot passed verification.
- Publish the October 3 backup receipt: 990 files restored on a second machine and matched to the originals, with the archive hash confirmed. No live system restore was performed.
- Archive the September 26 record and add it to Earlier records. Every date visible on the front page now reads October 2026; earlier dates live only inside the archive disclosures.

- Lead with "The machines can think. You still decide." The headline now states the site's thesis: capable tools, human judgment.
- The gold headline line catches one sweep of light after the page settles. The text color never changes, so contrast holds.
- Room cards lean toward a fine pointer and catch a soft glare where it rests. Touch and reduced motion keep the flat card.
- Section labels draw a short cyan signal line the first time they come into view.
- World art drifts slowly while its card is on screen, and pauses when it scrolls away.
- The decision brief assembles itself row by row, each number lighting gold as it lands.
- Dated archive links fold into an "Earlier records" disclosure, so the evidence box leads with the current export.
- All new motion ships in the deferred stylesheet, so the entry stylesheet keeps its 19,000 byte budget.
- Honor the Motion control for room card tilt and glare, including a saved Motion off choice and device preference changes during a visit.
- Refresh browser checks for the October 3 fleet record and 990 file receipt; add regression checks for motion toggling and saved preferences.

## V39.7 · Universal Translator

Named for the Star Trek device that lets every listener hear the same words in their own language.

- Add a reading depth switch under the workshop heading. Plain English stays the default; "Technical detail" reveals short engineer notes beside the hero, the backup proof, the decision brief and the system map. The choice is remembered on this device only.
- Rewrite the backup card in plain terms: the files were restored on a second machine and matched to the originals. The engineer note keeps the decryption, hash and file level scope.
- Replace routing jargon in visitor copy: "qualified lane" becomes "route chosen," and the trace narration says Hermes picks the route and Zeus does the computing.
- Explain the system map in one sentence: two servers compute, Hermes decides where tasks go, the operator console is where I watch and approve.
- Retitle the four worlds lede around what visitors do: fly, tinker, watch or read.
- The contact and profile lines say "speaking, mentoring and comparing notes."
- Refresh the page date, release receipt, workshop stamps and sitemap to October 3, 2026. Observations keep their own dates.

## V39.6 · The Long View

Named for one of the original short films in the Studios collection.

- Place the start of my IT career in 1996, the year Quake went truly 3D after Wolfenstein and Doom faked it with 2.5D engines.
- Move the four worlds directly under the workshop, retitled "Pick a world. Stay a while." The chapter rail follows the new order.
- Give the Studios card its own still from the Threshold film instead of repeating the hero art. Remove the unused card image.
- Wake the cAshIo signature once, quietly, when it is mostly on screen. Reduced motion keeps the still artwork and the button still works on request. Keep its ring clear of the controls.
- Count up the 902 verified backup files when the card comes into view. The authored figure stays in the markup.
- Room card art brightens and eases forward on hover and keyboard focus.
- Fold the system map on wide screens so the page stays shorter; the studies stay open.
- Room cards name every visible line, so speech input matches what is on screen.
- Refresh the page date, release receipt and workshop stamps to October 2, 2026. The backup card keeps its true September 26, 2026 verification date and every archived observation keeps its own.
- Remove hyphens and dashes from visitor copy. Aircraft designations and the Credly handle keep their real spelling.
- New refinements ship as a deferred constructable stylesheet, so the entry stylesheet stays inside its 19,000 byte budget.

## V39.5 · The Golden Path

Named for the Golden Path in Frank Herbert’s _God Emperor of Dune_. [Publisher reference](https://www.penguinrandomhouse.com/books/301811/god-emperor-of-dune-by-frank-herbert/).

- Reach films or interactive worlds directly from the Studios opening, including shared addresses and reading editions.
- Search all twenty-one original and Zenith films by title. Continue the three featured moments at your own pace; every new film waits for Play, preserves expanded view and keeps a shareable address.
- Assemble and save a decision brief from the published workbench records. The downloadable example and chosen brief keep their observation dates, sources, unknowns and human decision boundary.
- Keep the original film catalog, playback and seeking controller separate from the cinema presentation. Preserve seek fallback, cancellation, muted startup, visibility pausing and quiet-mode behavior.
- Preserve all original artwork, media and historical observations. Align the interface date and release receipt without refreshing the underlying evidence.
- Keep reading-page shortcuts on their own page and regenerate its sitemap without duplicate entries. Patch the build-time brace expansion dependency to 5.0.12.

## V39.4 · Heart of Gold

Named for the starship in Douglas Adams’s _The Hitchhiker’s Guide to the Galaxy_ novels. The workshop’s tagline is original: “Small lab. Big universe. No panic.”

- Give the original orbital workshop a new, original tagline and make Bit visibly named on desktop and in the phone menu. His decision colors update as still frames with reduced motion; unavailable canvas drawing no longer interrupts navigation.
- Feature the dated backup repair with an original archive illustration and distinguish its 902 verified files from a live system restore. Add a build note and generated receipt for the smaller entry stylesheet.
- Simplify primary navigation, shorten the route to mobile experiment controls, announce results, return focus to the chosen inputs, and cancel obsolete copilot replies when inputs change.
- Let the menu finish its browser-history return before a rapid next action, so closing Bit and immediately choosing an experiment preserves the destination and keyboard focus.
- Keep archived deep links aligned while their markup and fonts arrive. Retire startup observers when the visitor takes control or the app activates; retain the existing first-frame assertions.
- Make flight pause/resume and phone scrolling cues visible. Load unchanged room styling only when needed, including the static reading editions.
- Preserve original artwork, media, fonts, dated evidence, quiet startup, reduced motion, compatibility routes and the 19,000 byte entry stylesheet budget. Align package and front-door release metadata at 39.4.0 while retaining the historical V37.17 receipt.

## V39.3 · Zenith

- The opening leads directly to a working experiment, with a native section link when scripts are unavailable.
- Lensing pause is visible beside the artwork and remains operable by keyboard.
- The desktop arrival film is 54.9 percent smaller. Its original sequence, silent playback and archived source are preserved.
- Short phone experiment copy and spacing bring the inputs closer to the title.
- Preserved deck startup diagnostics now include font readiness and initial geometry. Its earlier intermittent CI failure remains unconfirmed; the original assertions stay in force.

## V39.2 · Zenith

- Opening and decisions: the first screen names the hobby lab and human authority. The orbit effect lives in Mission Control Extras and returns home through the existing navigation, including from a room. Motion and type controls keep accessible names; contact becomes a text link. The privacy prediction uses plain words and leaves the separate experiment unchanged until the visitor follows its link. Routing results lead with a plain description and retain their working names. Mission Control wraps keyboard focus, the console answers simple questions about named systems, the DSH card carries its actual dates, and phone map choices bring their updated cards into view. The flight shortcut says "Skip to the ending". The glossary remains folded. Bit keeps its existing responses to visitor actions.
- Type checked front door: `tsconfig.helios.json` turns on `allowJs`, `checkJs` and `noUnusedLocals` for `src/helios`, and `npm run build` runs it after the main program. `dom.js` types `$` and `$$` as HTML elements and adds `closestTarget` for event delegation; `helios-globals.d.ts` declares the window hooks (`__fold`, `__heroPause`, `__prepareHero`, `FLEET`, `Bit`), the `helios-motion`, `helios-overlay` and `helios-room-ready` events and `navigator.connection`. Dialog, input, image and video elements are cast where their members are used, the island modules are awaited on their own branches, and the `toast` argument that `setupNavigation` never read is removed.
- One home per style rule: `zenith.css` is folded into the stylesheets that own its components (hero into `arrival.css`, header, rail and sticky panels into `journey.css`, Mission Control, type controls and the flight jump into `navigation.css`, the routing law, profile and glossary into `invitation.css`, the starship plate into `rooms.css`, evidence links and E.V.E. chips into `workbench.css`, the atlas caption and engine into `scenes.css`, the wordmark, targets and ultrawide frame into `base.css`, the running text wordmark into `typography.css`, colour utilities into `utilities.css`). `refinements.css` is split: its experiment rules are `instruments.css` and its page frame, header, hero, signature plate and motion rules join `base.css`, in their former cascade order. The three target size blocks become one. Declarations a later rule always overrode are removed: the heading weight, spacing and line height in `base.css`, the fixed hero canvas placement, a hero status width, a duplicate sticky rule, a hero label spacing, and Bit's float and pop animations with the class toggle that only served them. An `!important` opacity on the experiment steps, which had cancelled their staggered fade, is removed, so the steps fade in as a route runs. Three unused studio label classes are gone. The entry stylesheet is 18,979 of 19,000 bytes gzip. The colour utilities keep `!important` and say why; every other remaining `!important` is a motion or reduced motion kill switch, the `hidden` attribute, or a Readable type override.
- Names in code: `zenith.js` becomes `page-motion.js` (hero depth, solid header, rail label), `flight-jump.js` (module warming and the warp) and `type-styles.js`. The warp, flight arrival, rail label and hero animation class names drop the release codename, and the V38 comments in the front door read as current. The Cockpit type style documents why its families carry a Z suffix.
- E.V.E.: `about` and `contact` answer in the page's own words, listed under help as page commands and reached by "who is Doug", "hire", "email" and "say hello"; they are neither evidence nor lore. A mistyped command names the closest listed command, as in "unknown command: fleets. Did you mean fleet? Try help."
- Glossary: the cAshIo entry says the name is Cashio with the AI in capitals. The footer reads "V39.2 · Directed by Doug Cashio · September 26, 2026". A separately verified September 26 refresh records 49 enabled jobs in 56 retained definitions and clarifies the primary local configuration. Backup integrity keeps its September 24 date and routing remains unverified. The previous export is preserved.

* Saved review work: privacy invitations reach the decision itself, revealed feedback stays on screen with focus on the answer, Motion keeps a stable accessible name, and the glossary opens only when requested. Desktop links retain a minimum target size, E.V.E. has less empty space, the Principles action names the Lensing Observatory, and the saved mission card blends the original signature correctly. The arrival film does not preload before it is eligible to play.
* Independent review repair: E.V.E. completes a partial command once with Tab, then lets Tab move forward. Shift+Tab always moves backward. Runtime coverage checks both directions at phone and desktop widths.

* Review improvements: expose the existing reading editions from the room directory and each room, return to the selected experiment tab with one action, and keep the still arrival artwork on 3G connections. Extend the existing browser checks for each behavior.

* Dated proof: add a redacted DeepSeek Harness console snapshot receipt and build story, with three authentic receipt fields and an explicit file readability boundary. Preserve earlier observations and their dates.
* Release timing: with owner approval, increase only the Public Site Safety job limit from ten to twenty minutes. Keep every assertion, budget and release gate.

## V39.1 · Zenith

- Deploy fix: the page test waits for Mission Control's history step to finish before it opens `#flight=permission`, so a late step back no longer undoes that navigation. A replay went from 1 miss in 15 to none in 15. The site is unchanged.
- Plain names: the seven browser studies are now Experiments in the header, chapter rail, Mission Control and section label, so they no longer sit beside the Studios room under a near twin name. The "What runs here" note and the system map introduce Zeus and Apollo, my two servers, HERMES, my scheduler, Atlas, a local model, and DSH, my operator console, in the sentence where each first appears. The footer reads "V39.1 · Directed by Doug Cashio · September 26, 2026"; the flight label reads First Flight; the Lensing and Forge labels read The Studios; the Principles instrument drops its old codename. The glossary drops House Cashio. The V37 archive keeps its original labels.
- A calmer first screen: Bit's orbit becomes a small text action under the hero note, the scroll cue gives way on screens 1100 pixels and wider, and the header's Let's talk is an outline button beside the gold Board the starship. The orbit shows at one stronger opacity on every visit. Three uppercase labels are removed, and the system map's inspection card stays beside the map while it scrolls on desktop. Narrow phones set the four room links two by two.
- Accessibility: an open room is titled by a real h1, and the home page keeps a single h1. The Trace button reads Tracing… with its pressed state while a trace runs, then Trace again. Flight toggles no longer end in the up arrow the site reserves for links that leave it. Back then Forward in quick succession restores the page and its focus; a step away and back inside one frame no longer leaves focus where the step away put it.
- Review fixes: the hero now says what I do by day. Mission Control finds the Starship lab by its name and lists Board the starship first for "flight", and finds E.V.E. for its lore words such as 42 and Dune. The headline clears the status chip between 901 and 1100 pixels, the E.V.E. hint fits a 320 pixel phone, the section rail gains Four more rooms and its dots touch so no click falls between them, room cards take their spoken names from their visible titles, and the Light up the orbit focus ring hugs its words. The studio scenes declare the same faces as the flight, so Lensing, the Forge and the films keep their type whichever opens first, and an open scene names the browser tab. Short phones give the flight's chapter text more room, and the phone film strip fades at its edge to show it scrolls. Without JavaScript, the home page hides the controls that need it and shows each room's link to its reading edition. The film and type style rules live in stylesheet files instead of script strings.
- Code and delivery: the home page's Content Security Policy drops `'unsafe-inline'` from `style-src`. The film, type style, flight and studio styles are constructable stylesheets, and the experiments set their geometry through classes and CSS custom properties instead of style attributes. The Starship reading edition carries its example bar widths in one style block its policy admits by hash. The pre-paint entry script documents why it redirects old addresses (GitHub Pages cannot send HTTP redirects). The utility stylesheet documents its naming scale; `.m-top-4`, `.m-top-6` and an unused grid class are removed. The home signature uses the Celestial Forge's own full size celestial file and the Studios card uses the same set, so the artwork downloads once. The entry stylesheet no longer declares the bold JetBrains face; mono labels use the regular weight. Evidence observations and their dates are unchanged; the export and the interface record the September 26, 2026 publication.

## V39.0 · Zenith

- Third review round: a study link, a study shortcut or the study Next button now lands on that study's instrument with its title focused, instead of the section introduction above it. On phones, Trace a request brings the system map on screen so the trace can be watched. Back from a room returns focus to that room's card. Room cards keep their short link names and now describe themselves to screen readers. The Motion button's name states the setting while its pressed state carries the toggle. The glossary adds cAshIo and House Cashio (in the words of the cAshIo page) and Zenith. The capital I in cAshIo carries its serifs on the cAshIo page and on the saved mission card, so the name never reads as "cAshlo". The phone flight fades its chapter text at the bottom edge to show that it scrolls. The hidden E.V.E. command for The Expanse is now expanse.
- Plain names first: wide screens open the glossary under the introduction, E.V.E. answers plain questions such as "who are you", "what is your name" and "hello" with its marked lore, the fifth study is labelled Zeus and Apollo as in the glossary, and the hero record chip says it is my lab. Mission Control lists its destinations before the type styles, so phones see them without scrolling past the style buttons. "Just show me" becomes a text link, so it no longer looks like a third prediction. A disclosure the visitor closes while the page is still loading stays closed.
- Second review round: keyboard focus, section jumps and scripted scrolls all stop below the fixed header, so a focused control is never hidden under it. Phone room tabs wrap onto a second line instead of clipping the current room, the ultrawide room bar lines up with the room heading, and on phones the version history opens in place instead of covering the colophon. The privacy test scores only the first prediction; a changed answer reads "Now you have it." Route steps show as a hollow preview until the request is routed. Selecting a system on the map announces one short line instead of the whole card, study sliders are named by their label and speak their units, and the E.V.E. input has a descriptive name. The arrival film waits until the page has loaded and the browser is idle. The phone flight gives the ship a third of the screen. The signature button reads "Energize again" while lit, and E.V.E. no longer puts the archived record's future expiry in the past tense.
- Wide screens (1100 pixels and up) open the studies workbench and the system map by default, so the flagship experiments show without a click; their seven study cards replace the shortcut row there. Phones keep both folded. The disclosures are titled "The workbench" and "The system map", and the sample request no longer carries the R-01 code.
- Review round: in the Zenith flight a relay choice carried from an earlier chapter no longer replaces that chapter's own title, and the ship is labelled Explorer 01. Mission Control lists "Board the starship" under that name and finds it for "flight". The reading editions keep their closing links at the end, after the full lists. The arrival film plays on a first visit only; returning visitors start from the still artwork with its gentle light. The At a glance card links the build story. Bit's notes step aside sooner, secondary labels no longer stack above headings, the footer release line keeps its date whole, film lengths read as timecodes, the ultrawide room bar matches the content width, and E.V.E. describes cluster agreement and the archived expiry in plain words. The 404 headline is "Off the chart."
- One click, fewer names: choosing a prediction in the privacy test reveals the answer, and the privacy test has one name everywhere. The "What runs here" paragraph now names only E.V.E. and Bit; the machines are introduced on the system map. Up arrows mark only links that leave the site. Esc closes Mission Control at once, and a tap on Menu shows the destinations without raising the phone keyboard. Record columns carry dates rather than release numbers. E.V.E. lines use sentence case, answer a few more lore commands and deal surprises from a deck. System map labels sit on a backing so route lines never cross their words. The reading editions list all four aviation lessons and all three principles. The system map counters ship their real values, and the sitemap drops the superseded Grid stub. The chapter rail waits until the reader leaves the opening screen, the evidence record lists the latest observation first, and the Readable type style also enlarges body text and drops all caps. Code tidy: 31 layout and type declarations drop `!important` (54 to 23) (only motion, state and colour utility overrides keep it), the display type class is named `.display` instead of `.syne`, and three dead study rules are removed; a computed style comparison across 36 page states found no visual change.
- Clarity pass: one name for each place (Start here, Studies, System map, Rooms, Evidence) across the header, chapter rail and Mission Control. A short "What runs here" paragraph introduces each system name once, in context. Studies lead with the task and keep their working names as a smaller label. The evidence record leads with three plain facts, dates the scheduler audit and labels its columns by release; observed dates show their age. Room cards carry derivative thumbnails of each room's existing artwork. The profile explains why two handles use the first name. A Zenith 404 page replaces the V35 one. Back closes Mission Control, section jumps land just under the header, E.V.E. answers the server names and never repeats a surprise twice in a row, and the Lensing title reads as two words. The current export is also served at /evidence/status.json. Evidence dates and privacy withholdings are unchanged.
- Direct section and room-story addresses retain visible heading focus after the browser’s initial fragment or reload restoration; an already focused control is respected. The build-story room is selected before its first paint. Forward to the fragment-free home also restores hero focus, while scene exits retain their original launcher.
- Give the home page a shorter path to the creative rooms. The Starship lab holds its build story, the Principles room holds its philosophy, and each E.V.E. fact names its own observation date. Tablet navigation uses Mission Control before labels wrap. Phone flights use a chapter chooser and give more height to the scene and explanation.
- Keep the Aa visible words and accessible name in agreement in every type style. After Finish, flight guidance names the controls that remain available.
- Remove the home city from the preserved archive pages and their shared console replies; retain the original version labels and observation dates.
- Further unpublished refinements: shorten the personal introduction, routing explanation and repeated caveats; keep the seven studies and system map behind native disclosures that shared links open automatically. Preserve every experiment and the complete evidence boundary.
- Repair phone fleet captions, map labels and chapter names without reducing the 14 pixel label floor. Give the Aa control an accessible name that includes its visible label. Keep Replay flight on a full row after Finish.
- Serve the complete entry stylesheet as a fingerprinted asset under the existing 19 KB gzip budget, and split the lab, principles, heritage and signature controllers out of the entry module. Keep the existing asset paths and cache settings.
- Unpublished candidate refinements: a shorter opening, system names explained at first use, and clearer separation between a routing rule, a browser demonstration and an observed result.
- Relay choices persist through the first three flight chapters. The final chapter announces its separate permission scenario; Finish describes the visible outcome. The archived V37 recap keeps its original behavior.
- E.V.E. keeps rapid replies grouped and clears pending reply timers. Surprise commands no longer mutate the stored response text.
- The cAshIo introduction shares Zenith's local fonts and content width. The original artwork now has a 276 KB WebP derivative and the 20 second film has an 817 KB 720p derivative. Originals remain available; playback remains on demand and muted, with captions and offscreen pausing.
- A shorter home page: the Starship lab, Principles Engine, The Studios and Flight heritage open as their own pages from a new "four more rooms" row, Mission Control and the chapter rail (Starship and Studios also stay in the header), each with its own title, a way back and links to the other three.
- An open invitation: open to speaking, advising and comparing notes, beside the at a glance cards and in the contact section.
- Tighter operational security: the page, E.V.E. and the current export no longer name the hypervisor, split guest counts by host or publish backup coverage counts. Integrity results and aggregate totals stay. Private provider assignments, catalog and per-host counts, service names and spending are also withheld in the archives; their original observation dates stay intact.
- Say what the site is: a hobby lab and proof of work, built after hours. The V35 command deck and V37 front door carry archive labels. V37 links to the latest site, and the May command center archive points straight home. The V35 label adds no tab stop to cinema mode.
- Operational security, round two: the search engine data drops the home city and legal name, the operator console is described by role with its provider and skill counts withheld, and the console archive line reads V35.
- Functional labels in Zenith use a 14 pixel minimum. The narrow flight footer wraps into readable rows, and the wide opening keeps its identity below navigation.
- Review fixes: the last flight chapter fits beside the stage on short desktop screens, phone chapter tabs use the same names as desktop, the default recap sets "If you say yes" beside "If you say no" and keeps its exits in view, Mission Control keeps one height while you search, body notes move to 15 pixels, E.V.E. keeps its key hints in help, and five repeated disclaimers are cut to one plain line each. The current export names its release, V39.0 Zenith, and the sitemap drops the noindexed archive.
- Lead with plain language: hardware I own, a dated proof chip in the hero, and a workshop statement with three ways in. The repair note moves into the build story.
- Publish the routing law in place of the July 21 to 22 cost sample. Spend stays withheld until it is measured again, in the page, the evidence boundary and E.V.E.
- Give the first frame life after the arrival film: pointer depth on the artwork, a breathing sun and twinkling stars, all paused by the Motion control, reduced motion, hidden tabs and open scenes.
- Board the starship with a short warp that covers loading; the flight settles in, the loader appears only when loading is slow, and the flight module warms on visitor intent.
- Add labelled lore commands and clear to E.V.E. without changing any evidence reply.
- Restore the serifed I in the wordmark, fix the phone starship card collision, give touch links 44 pixel targets, scale the hero on ultrawide screens and add a designed share card.
- Zenith refinements: a lighter Pac-Man era introduction, the Zenith name in the footer and flight, an Aa type switch (Signature, Cockpit, Readable), one date across the page from a fresh read only fleet observation on September 24, 2026, a simpler evidence introduction, E.V.E. command chips with history, completion and a surprise, a Douglas Adams contact and footer, a flight recap that tells the final chapter, a contact exit from the flight, and header fixes from 320 to 1100 pixels.
- Proof over codenames: three at a glance cards (security for the MSP channel, private AI you can inspect, work in the open) with career, record and source links, a glossary of the names on the page, calmer routing labels, brighter secondary text, a wider final flight shot, archived exports and legacy decks that withhold the old hypervisor version, and 89 inline colour styles moved to utility classes.
- After launch: add an at a glance strip (role, career since 1996, what I build, career and certification links), withhold exact hypervisor, kernel and model versions from the page, E.V.E. and the September 18 export, restore word spacing in larger touch links, name study source links in plain words and let Bit's note step aside sooner.
- Final polish: every label reaches 12 pixels outside the smallest diagram marks, the header turns solid once the page scrolls, the chapter rail follows the main navigation in tab order, Bit's note steps aside when the reader scrolls, the scroll cue sits on the centre line, the atlas readout stays beside the map on desktop and header, hero and chapters share one frame on ultrawide screens.
- Serve the hero from the existing AVIF set, drop the unseen film poster and remove the dead custom cursor. The Helios inline style budget moves to 19 KB gzip as inline style attributes move into the stylesheet; the whole page still gets smaller.

## V38.9 — A decision you can see

- Illustrate the public research route and private decision boundary with authored vectors and a finite, interruptible signal. Keep a complete still explanation.
- Reset stale prediction feedback, announce new results, shorten phone copy and keep both prediction choices on one row at 320 pixels.
- Refine aviation lessons in the first person and link the selected aircraft to its historical source.
- Give the signature a bounded orbital response, clean up interrupted animations and retire superseded style declarations while retaining the existing stylesheet budget.
- Preserve original artwork, typography, studios, quiet startup, routing rules, evidence dates and compatibility entries. Verify both polish passes before the owner-authorized public release.

## V38.8 — A guided invitation

- Make Board the starship the primary invitation, retain the privacy test beside it, and bring the documented engineering story immediately after the opening.
- Offer Explore, Try and Understand starting routes in Mission Control while preserving its complete searchable directory, keyboard navigation and fixed search/Close controls.
- Reframe the original orbital artwork for phones and bring both opening actions and the next section into reach.
- Separate studies, privacy, atlas and evidence-console behavior into focused modules; version existing artwork and fonts with byte-preserving content-derived URLs.
- Preserve the palette, typography, original studios, quiet startup, motion controls, bounded models, dated evidence and V37.17 compatibility experience. Align the interface date and publication records for 09-21-2026.

## V38.7 — A clearer way through the workshop

- Keep Mission Control search and Close visible as destinations scroll, including on narrow phones. Refine spacing, search affordances and focus feedback with the existing visual identity.
- Match search words in any order, announce the result count, provide a clear-search action and add the Starship build story as a destination.
- Give enabled, manually paused and device-reduced motion distinct icons so the compact phone control accurately reflects its state.
- Verify keyboard scrolling, search recovery, heading focus, short-screen layouts, motion preferences and existing scenes before the authorized public release.

## V38.6 — An opening at your pace

- Keep the original orbital artwork visible. Let the opening light settle, and reserve the finite particle animation for an explicit request.
- Make Try one decision the primary invitation; start the Helios flight at rest with optional Play tour. Keep the archived flight behavior unchanged.
- Remember manual motion preferences in the browser while honoring system reduced motion. Retain usable controls when browser storage is unavailable.
- Refine phone composition, headline sizing, concise controls and spacing. Connect the starship build story to the unchanged twelve-request model, immutable source and tests, with its assumptions visible.
- Preserve root navigation, original studios, quiet startup and dated evidence. Verify motion preference changes, cancellation, narrow layouts, keyboard journeys and optional tour playback.

## V38.5 — Helios at home

- Serve the current experience directly at cashio.us. Normalize older V38 addresses and release markers while keeping their section and scene; preserve the V37.17 archive explicitly in Version history.
- Bring Celestial Forge, Lensing Observatory, all five films and the Sanctuary into Helios as optional studios, with original artwork, matching typography, shared links, cancellation and context restoration.
- Add a Studios gallery, finite light reflections, a trace progress line and faceted request tokens. Pause the portfolio behind overlays and preserve reduced motion, quiet startup and all dated evidence.
- Verify root and archive routing, Back/Forward, keyboard focus, studio loading failure/cancellation, narrow layouts, accessibility, model outcomes and the production artifact.

## V38.4 — Connect Helios requests and improve reading flow

## V38.3 — Polish Helios navigation and harden starship startup

- Render the paused starship after its canvas is revealed.

## V38.2 — Refine Helios orbital instruments and typography

## V38.1 — Polish Helios V38.1 and restore the House Cashio signature

## V38 — Helios

- Publish the V38 Helios homepage at `/v38/` as a standalone single file page: WebGL ignition ring, GSAP and Lenis motion, Bit the co-pilot, the seven study switchboard with the routing instrument, the system atlas with DSH beside HERMES, the starship request schematic, the flight heritage hangar, and E.V.E. with fleet, kernel, backups, atlas, dsh, hermes, routes, archive and cost.
- Make `/v38/` the front door: a plain visit to the root moves there from the legacy route script. Fragments and queries keep the V37.17 experience at the root, so every 3D scene deep link and `/?v=37.17` still work.
- Ship `public/v38/status.json`, the September 18, 2026 read only observation collected through the DeepSeek Harness: 20 LXC guests (per-host counts withheld), 1 QEMU guest, a private hypervisor (identity and version withheld), quorate, routing withheld as unknown.
- Vendor gsap 3.15.0, lenis 1.3.25 and three 0.185.1 under `public/v38/vendor/` for the same origin script policy; the public repository guard exempts those files from the email domain rule so their license banners stay intact. Commit `d64249a` (#130).

## V37.17 — Continuum

- Polish the first minute: introduce local AI and security work, a short exploration path, an explicit routing consequence, and the shipped interface without an extra disclosure.
- After a phone visitor changes the cloud or permission boundary, the primary action becomes See my decision; Test a private request restores the private HERMES example without executing it.
- Keep the twelve-request routing model; show all three short-phone recap totals together; let chapter labels wrap under increased text spacing.
- Stabilize interaction callbacks and memoize instruments so unchanged scene content is not recreated when navigation changes.
- Preserve cAshIo orbital identity, opt-in sound, scene pauses, reduced motion, artwork, media, seven studies, archived command deck, and evidence dates. Commit `3511a0f` (#126).

## V37.16 — Continuum

- Editorial refinement: remove the minor settings-link process block (duplicate screenshot, navigation link, unused stylesheet) while keeping the main personal introduction.
- Lead the smart-routing story with problem, decision, and historical result; gold Try the routing demo loads the public draft example and focuses Run, leaving execution explicit.
- Preserve original artwork, Bit, typography, colors, lighting, seven studies, legacy command deck, reduced motion, and opt-in audio. Commit `62df475` (#124).

## V37.15 — Continuum

- Fit the full boarding action on a 320×568 phone; completed flights show readable Save mission card and Copy this scenario controls.
- Shared locally generated HDR reflection lighting, tuned materials, and camera framing refine the ship and Lensing Observatory without new remote assets.
- Put the real build story before the study library; operator section adds a factual three-step account of the published V37.11 settings-link improvement.
- Software labels advance to V37.15; historical screenshot versions and infrastructure observation dates retain their original meaning. Commit `515e9ea` (#123).

## V37.14 — Continuum

- First Flight explains the visitor's actual decision and leads to one next action: test a private request.
- Refine completion feedback, motion-off replay, narrow phone controls, and laptop spacing; sourced HERMES demonstration capture plus a brief Bit response for human review.
- Consolidate shared menu and evidence-panel styles. Preserve artwork, palette, typography, Bit, films, legacy routes, opt-in audio, and dated evidence. Commit `a8aff1e` (#121).

## V37.13 — Perspective

- Meet one privacy decision before the seven-study browser; each study leads to a specific next question.
- Keep First Flight primary; observatory links preserve lighting, atmosphere, and viewpoint as a paused scene.
- Split page content, modal coordination, studies, and planet rendering into focused modules; optional study code loads on selection.
- Preserve original artwork, palette, typography, Bit, films, sound policy, legacy routes, and dated evidence. Commit `1f35f59` (#120).

## V37.12 — Continuum

- Bring the mobile flight invitation forward and preserve the original artwork, Bit, palette, fonts, films, and legacy routes.
- Refine ship materials and lighting; export an illustrated mission card with the selected settings and actual demonstration outcome.
- Restore the July V31 provider-usage observation of $0.26/day with its 21–22 July sample dates, exclusions and original source links; share that record between the story and both E.V.E. consoles.
- Explain all seven study takeaways and distinguish requests held for privacy permission from requests waiting for a connection.
- Improve tablet shading, utility text, graph labels, signature instruction space and Mission Control readability; serve the correct smaller phone artwork candidate.
- Add accessible scene-loading cancellation and recoverable failures with launcher focus restoration.
- Document the separately authorized Cloudflare analytics disable and browser-local mission-card downloads.

## V37.11 — Continuum

- Make First Flight the primary invitation, extend its blackout chapter, and keep essential phone controls reachable with manual motion-off chapters.
- Explain all seven study rules and boundaries, support reproducible settings links, and compare HERMES public and private request handling through explicit visitor actions.
- Publish the reviewed 7 September fleet observation and a real audit comparison while preserving its timestamps, unverified routing, and unchanged August archive.
- Improve artwork contrast, accessible names, keyboard focus, phone labels, and WebKit mission-share contrast while stabilizing Bit's alignment.
- Consolidate shared evidence, console data, and E.V.E. styles; fix command destinations and unusual-input recovery without changing the established artwork, films, or legacy routes.
- Synchronize browser checks with restored study settings and pass destination values as structured browser-protocol arguments.

## V37.10 — Continuum

- Connect the Sanctuary film to an original 3D chamber with selectable monoliths and core, camera and light controls, and a finite six-second awakening.
- Refine ship reflections, armor seams, gold edges, and cyan engine light without increasing geometry or rendering costs; refresh its responsive stills.
- Prioritize First Flight on phones and disclose Atmosphere controls, preserving the existing film, signature, and observatory entries.
- Add a source-backed build story, distinguish Lensing Observatory from Principles Engine, and offer a clearer contact draft.
- Load Mission Control panel styles on request, with cancellation and retry, while preserving the initial CSS limits, motion preferences, dated evidence, and legacy routes.

## V37.9 — Sanctuary

- Replace the eight-second sanctuary approach with The inner light, a new fifteen-second film with a deliberate cinematic arc.
- Add actual film-frame chapter thumbnails, timestamps and current-chapter feedback while retaining paused seeking and explicit playback.
- Fix small native keyboard timeline steps being discarded, and protect Home, End and arrow-key scrubbing with a persistent browser regression.
- Preserve the other four films, Vector opening and ship, motion controls, reduced-motion behavior, navigation and dated public evidence.

## V37.8 — Vector

- Strengthen the carrier's machined hull, recessed machinery, material contrast and directional lighting within bounded geometry and rendering costs.
- Add a real propulsion throttle and continuous hull inspection, with immediate manual responses under paused and reduced motion. Preserve the twelve-request model and existing flight controls.
- Bring the original Lightwake film into the opening on explicit request, with finite silent playback, pause, replay, still restoration, and visibility/overlay suspension.
- Tighten the phone cockpit around its scene, essential controls and outcomes; disclose precision camera controls and secondary explanations.
- Refresh ship stills from the final rendered geometry. Preserve the animated Cashio identity, five-film cinema, world workshop, seven studies, dated evidence and legacy routes.

## V37.7 — Parallax

- Shape the real observatory atmosphere with cloud, aurora, and sun controls; save the current rendered perspective as a PNG, including while motion is paused.
- Trace a finite illustrative request through human intent, orchestration, owned compute, and human review, with manual steps and explicit pause.
- Enter the computing sanctuary through Within the light, an original eight-second film. Five film choices, frame landmarks, and a focused handoff to the studies connect cinema to interaction.
- Compress repeated study-gallery navigation on phones, retain illustrated keyboard-accessible choices, and give the animated navbar logo a seamless opaque backdrop across page sections.
- Keep the 195 KB raw / 42 KB gzip initial stylesheet limits, existing rendering budget, lazy media, reduced motion, legacy routes, and dated evidence.

## V37.6 — Lightwake

- Direct Dawn, Eclipse, and Ion atmosphere controls in the opening, with illustrated entry points for film, signature, and flight.
- An original eight-second film with three frame landmarks, deliberate playback, and a handoff into the interactive world. All earlier films and links remain available.
- Richer machined orbital surfaces, inset fasteners, atmospheric scattering, and coherent resonance fronts within the existing rendering budget.
- Seven distinct study illustrations, clearer selection, and Previous/Next controls; a deeper principles engine with state-specific lighting and usable narrow-phone controls.
- Preserve animated Cashio identity, keyboard and touch interaction, global pause, reduced motion, hidden-page suspension, and the dated public archive.

## V37.5 — CELESTIAL FORGE · 09-06-2026

- Introduce the Cashio signature in champagne gold and electric cyan, with responsive WebP artwork, registered vector motion, and an optional eight-second animated GIF.
- Turn the signature viewer into Celestial Forge: a projected orbital light field responds to pointer movement, touch drag, tap ignition, six letter selections, three light treatments, and adjustable field strength.
- Add The signature awakens, an original six-second film, with a scrubbable timeline, three frame landmarks, and an explicit handoff between cinema and interactive artwork.
- Preserve both earlier films and shared links; keep all playback silent, finite, and visitor initiated. Support frame seeking on progressive hosts through a bounded same-origin media copy that is released when the film changes or closes.
- Contain zoomed artwork within its viewing window, preserve original launchers across cinema round trips, and retain keyboard, touch, pause, hidden-page suspension, and static reduced-motion controls.
- Promote software identity to 37.5.0 while preserving the Lensing Observatory, First Flight, all seven studies, dated evidence, and legacy Command Deck routes.

## V37.4 — LENSING: GATEWAKE · 09-06-2026

- Add The gate awakens, an original six-second shot with gold-core activation and planetary auroras, optimized to a 1.65 MB silent 1080p film.
- Connect the optional cinema to the actual interactive world through Enter this world, preserving the original film and its shared link.
- Refine gate materials and geometry, add deliberate gate ignition and polar auroras, and introduce a finite observatory entrance.
- Preserve poster-first playback, keyboard and touch controls, immediate reduced-motion views, hidden-page suspension, and strict rendering budgets.
- Publish consistent 37.4.0 metadata while retaining the original starship, animated Cashio identity, all seven studies, dated evidence and legacy routes.

## V37.3 — LENSING · 09-06-2026

- Open an interactive orbital observatory with machined titanium, champagne inlays, cyan courier engines, and three light treatments and camera views.
- Add a finite, visitor-controlled 24-second journey with pause, manual chapters, hidden-tab suspension, and immediate reduced-motion views.
- Include Orbital arrival, an optional five-second film with a poster-first viewer, explicit playback, and an optimized local 1080p asset.
- Refine project navigation, study illustrations, scene captions, and responsive hero composition while preserving the animated Cashio identity.
- Publish consistent 37.3.0 metadata and preserve the original starship, all seven studies, V35 evidence, and Command Deck bookmarks.

## V37 — LIGHTFOLD · 09-05-2026

- Add First Flight: four guided starship chapters with cinematic camera framing, controllable routing scenarios, and exact shared links.
- Animate twelve persistent request tokens between detailed routing bays, showing the consequences of connection and permission decisions.
- Reveal onboard AI through layered ship armor, service bays, and a progressive section plane, with matching responsive fallback art.
- Preserve the owner’s Cashio artwork in the Living Circuit viewer with six-letter exploration, touch and keyboard controls, and deliberate circuit pulses.
- Align the orbital instrument before the lightfold transition; refine the operator insignia and seven interactive studies.
- Deliver the first view directly in prerendered HTML and preserve system reduced motion, global pause, opt-in audio, and offscreen suspension.
- Promote software metadata to 37.0.0 while retaining the V35 archive, its original observation dates, and legacy command-deck bookmarks.

## V36 — THE HUMAN RECKONING · 4 September 2026

- Promote the approved Sovereign Starship experience to the main homepage, preserving the V35 command deck and existing deck bookmarks.
- Add original orbital artwork, a real interactive 3D ship, seven explanatory studies, animated Cashio branding, and accessible motion controls.
- Separate V36 software identity from the unchanged, dated V35 public evidence.
- Add production entrypoint, redirect, prerender, and V36 browser checks to the release gates.
- Original release name inspired by the Butlerian Jihad in Frank Herbert’s _Dune_ and the principle of human command.

This file records the canonical public release line for cashio.us. Visible dates use MM-DD-YYYY. Unpublished prototype numbering is intentionally omitted; Git history retains those experiments without presenting them as releases.

## [v35] — 08-30-2026

Release name: "ALL TENS." A quality pass against the nine category audit of the live V34 build. No published figure changes: the dated export, the fleet counts and the routing inventory are exactly as verified on 28 August 2026, because no fresh measurement was taken.

### Changed

- The hero opens with one plain sentence before any operator shorthand, and the dated figure is stated once rather than repeated across the chrome.
- The header deck chip follows the deck the scroll has reached instead of the deck that was pressed, so the chrome and the content cannot disagree during a glide.
- The collapsed command rail previews each deck name and tag on hover, and the phone rail carries all nine decks on a scrolling strip.
- The corner heads up display stays anchored above the phone deck rail instead of jumping to the top of the screen, and the flight control moved out of the hero.
- The viewscreen stage arrives instead of appearing: the camera opens tight with the lens wide and pulls back into the conn while the plate dissolves through it.
- Bit offers the console once, after a quiet moment on the first deck.

### Added

- A branded 404 page, and archive markers at /grid.html and /index-v44.html so superseded release URLs stay reachable.
- A link to the source repository on the contact deck.
- Twenty console responses that are not listed in help, at console depth only.

### Performance

- Airframe one shots ship as Opus in WebM with the PCM originals kept as a fallback: 443 KB down to 24 KB. Provenance and the audio gates are unchanged.
- The four JPEG fallbacks behind the AVIF and WebP plates were re-encoded, saving 165 KB.

### Code

- The 1,801 line untyped viewscreen stage is now six typed modules under src/lib/stage, inside strict TypeScript and eslint with zero warnings. The release gates read the stage as a directory and tolerate formatter reflow.

### Boundaries

- Every published figure, date and boundary is carried forward unchanged. The stopped guest remains unnamed. Audio remains off until a visitor arms it.

### Polish — 09-02-2026

A visual pass on the live V35 build. No published figure changes: every count, date and boundary is exactly as verified on 28 August 2026.

- The viewscreen targeting frame (heading tape, scope, corner brackets, scan line and status banner) now stands down once the visitor leaves the snapshot deck and returns for the 30-second flight, so no headline, tile or lane list is drawn over on decks two through nine. Phones drop the corner brackets entirely.
- The Grid deck replaces twelve placeholder tiles with a fleet map: two host rings holding the nineteen documented guest slots (the stopped guest marked), the quorum core, and the seven observed role families on curved routes with packets in flight. Selecting a role family traces its route; roles are never attributed to a host. Phones get a portrait layout; reduced motion gets a still map.
- The hero status banner clears the airframe dossier at 1440 by 900, and the operator deck's leash list and signature yield the corner dossier like the rest of the deck copy.
- The withheld figures on the Iron deck read as an evidence rule with five held items rather than a red warning block, and the routing and iron ledes explain what to do on the deck in plain language.
- Displays wider than 1920 pixels center the decks instead of pinning them to the far left.

## [v34] — 08-28-2026

Release name: "MACH ONE." This preservation pass makes the public truth easier to read without broadening what it publishes.

### Changed

- Added the LinkedIn executive still (EXECUTIVE → ARM THE STILL): a 1.91:1 LCARS plate of the dated export, dismissed with Escape / EXIT STILL.
- Restaged viewscreen HUD, Hermes article-01 schematic, and acquisition bloom so the first five seconds read as a command console without changing palette, type, Bit, or nine decks.
- First-paint E.V.E. log height follows the viewport so `#deck=eve` canonical landing survives the Pages layout-runtime gate.

### Changed

- Replaced undated health language with a read-only, dated 28 August aggregate export: 18/19 guests running, per-host counts withheld, and two online quorate hosts on a private hypervisor (identity and version withheld).
- Kept routing as a separate 21 August inventory: ten public lanes. The private catalog count remains withheld; the two inventories count different objects.
- Reframed Executive mode around Route Control, Evidence Boundary, and Human Authority; labeled Build Proof and Cashio Operating Lessons.

### Boundaries

- The stopped guest remains unnamed. No raw guest, storage, utilization, network, provider, or access-path detail is added.
- Contact wording and the Black Box Receipt remain unchanged; audio, motion, archive, and privacy boundaries remain intact.

## [v33] — 08-24-2026

Release name: "MACH ONE." This release preserves the V32 command-deck identity while making its proof journey easier to enter, share, read, and operate.

### Changed

- Added canonical deck and Deck 06 article hashes with back/forward restoration and deterministic fallbacks.
- Added the visible four-beat 30-second flight, exact owner-operator identity line, and dated Black Box Receipt.
- Strengthened dialog focus, control naming, mobile safe-area clearance, lazy images, and post-paint viewscreen loading.
- Split command chrome, navigation, shared deck primitives, flight control, and receipt UI into focused React modules.
- Added warning-free lint, deterministic formatting checks, and fail-closed PR and Pages release gates.
- Preserved the owner-verified 21 August 2026 snapshot and validity policy through 20 September 2026.

### Boundaries

- No redesign, new infrastructure claims, tracking, analytics, production API calls, private topology, credentials, automatic audio, or WebGL renderer rewrite.
- `/command.html` remains the noindexed historical archive; `/lab.html` continues to redirect to the current root console.

## [v32] — 08-23-2026

Release name: "MACH ONE." The public site moves to a Vite 6 + React 19 GitHub Pages artifact while preserving the dated, public-safe ZeusApollo truth contract.

### Changed

- Extended viewscreen warp with stronger bloom and an FOV kick on every airframe change.
- Added moving scan bands to the command, rack, operator, and fold plates.
- Increased deck reveal blur and travel; accelerated the ROUTE shimmer.
- Rebuilt Seven Test Articles as a flight-test recorder with a traversing proof route, deliberate target acquisition, staged article readouts, responsive controls, and a complete reduced-motion state.
- Replaced Falcon 9 with Burt Rutan's Scaled Composites Proteus, including a dedicated tandem-wing, twin-boom procedural airframe and intentional silence rather than an invented or generic turbofan recording.
- Added a credited NASA/ESPO Proteus flight-test evidence plate, a restrained recognition pose, factual Model 281 specifications, and clearer flight-test lineage copy.
- Corrected the static export's validity boundary so “through 20 September 2026” remains inclusive through the end of that Chicago calendar day.
- Made the corner airframe/Bit HUD compress when its full state would cover marked controls, and closed Hail with a concise human-command mission stamp.
- Kept airframe audio off by default and explicit-selection-only, with intentional silence for real aircraft lacking a verified source and three original non-franchise transitions.
- Updated the owner-confirmed multimodal and adversarial lane labels to Gemini 3.7 Flash and Grok 4.6; Sonar Pro remains the research lane.
- Kept the 21 August 2026 snapshot at 19 of 19 containers, two hosts quorate, ten public lanes; private catalog count withheld.
- Kept GitHub Pages deployment in `.github/workflows/pages.yml` with Vite base `/`.

### Boundaries

- No loading or ENGAGE gate, Request a Review flow, tracking, analytics, cookies, production API calls, private addresses, ports, credentials, live-looking counters, score bed, passive-scroll audio, first-gesture blast, or licensed franchise stems.
- `/command.html` remains an explicitly marked May 2026 historical archive; `/lab.html` redirects to the current console.

## [v31] — 08-10-2026

Release name: "The Grid." The front page was rebuilt around a Dyson-swarm viewscreen and reset to the owner-verified 08-10-2026 public architecture snapshot: 19 of 19 containers running, two hosts online, cluster quorate, ten public capability lanes; private catalog count withheld.

### Added

- A self-hosted WebGL viewscreen and nine-waypoint deck flight.
- E.V.E., the local read-only Evaluation Verification Engine.
- Interactive Lineage and fleet-ring controls with keyboard operation.
- Release guards for withdrawn figures and public/private boundaries.

### Boundaries

- Effects audio remained opt-in and browser-local.
- `command.html` remained the noindexed May 2026 archive.
- Unmeasured operating, backup, DNS, and maintenance figures were omitted rather than presented stale.

## [v30] — 07-22-2026

- Introduced the quality-first routing view, verified public-safe topology, Fleet Card, local console, and seven featured public-safe projects.
- Standardized release surfaces around one status object and retained restrictive content security, reduced motion, keyboard support, and static public data.

## [v28] — 07-02-2026

- Added the initial seven-lane routing view, downloadable Fleet Card, public telemetry boundaries, and automated repository safety review.

## [v21.2a] — May 2026

- Preserved only as the clearly labeled, noindexed `command.html` historical archive. It does not describe the current fleet.
