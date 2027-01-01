# cAshIo V46 · Defiant

**Defiant · Human in command** is V46, named for the ship docked at _Deep Space Nine_: a small prototype with far too much engine, a borrowed cloak and a hull number that starts with NX. The gate arrives cloaked and drops it while a visitor watches. The camera then follows the scroll through the ring, past the worlds, down to the workshop, the helm and the evidence. Worlds leads with a Roadster to spin and the Arms Atlas, opens NX Aeronautics Lab under them with seven concept aircraft, and flies the starship lab on the page. The ring is the dated record in light: one bay per container, hatches for the virtual machines and rim beacons for the verified snapshots.

The previous front door is preserved as [V45 Heart of Gold at /v45/](https://cashio.us/v45/), with its receipt at `public/v45/site-release.json`. Rollback to it is the previous production commit `59e46a95988677106190ce2a2188e965bcea8ce4`. The current receipt is `public/v40/site-release.json`; the `v40` path is a compatibility path, not the version label. See [the Heart of Gold release contract](docs/v45/heart-of-gold.md) for the rules both editions keep.

**Heart of Gold** was V45, named for the ship in _The Hitchhiker's Guide to the Galaxy_ that runs on improbability: it made the page one flight and gave the gate a heart. **Navigator** was V44.5, named for the Guild Navigators of _Dune_: opening a world card was a jump through the far gate, and wide screens became a bridge. **Holtzman** (V44.4) folded pages into one another, **Heighliner** (V44.3) rebuilt the gate with depth, **Bitmaxing** (V44.2) and **Mentat** (V44.1) redrew Bit and answered a scorecard, and **Drummer** (V44) rebuilt the front door from the ground up. Their notes are in `CHANGELOG.md` and `docs/v44/drummer.md`.

## The seven stations

| Station     | What a visitor does                                                                       |
| ----------- | ----------------------------------------------------------------------------------------- |
| 01 Arrival  | Watches the gate decloak, then begins the transit                                         |
| 02 Cinema   | Plays House Cashio: Heart of Gold or the first trailer; previews link to the rest         |
| 03 Worlds   | Spins the Roadster, opens the Atlas, meets seven aircraft, cuts the starship’s cloud link |
| 04 Workshop | Reads the system map of the design and an example decision brief                          |
| 05 Helm     | Steers an illustration of the routing rule and watches its route map, in the browser      |
| 06 Evidence | Reads the dated record and asks E.V.E. about it                                           |
| 07 Doug     | Meets Doug and says hello                                                                 |

The six further experiments, the 30 second tour, mission cards, the Omnius hearing and the Roadster inspection remain in V43 Centauri.

## Current evidence

The verified record is the read only observation of **December 31, 2026**, made at 12:03 PM Central with the fleet's own public observation tool, which reconciles the cluster and backup inventories and redacts its output at the source. `status.json`, `public/status.json` and `public/evidence/status.json` are identical public aggregates. They report 20 running containers out of 21, 2 running virtual machines out of 3, and 2 hosts answering with the cluster quorate. The backup source listed 302 snapshots and reported successful integrity verification for 23 of 23 latest reported guest snapshots. The tool names the hypervisor's own interfaces, which the record itself keeps private, so the published methods describe each check without naming them. The record also opens four lines that earlier ones kept sealed: whether the job scheduler was running, how many jobs it keeps and how many are switched on, the main local model's context window, and how many files a scheduled restore check brought back. The README types none of those figures; the page prints them from the record. Those four were read by the fleet's own agent under a written order that allowed counts, dates, yes or no and kinds only, and `sourceProposalSha256` is the SHA-256 of its answer as written. The record it replaced is kept beside the earlier ones in `public/evidence/`.

Every edition from V44 on prints these figures at build time from `public/status.json`, the export they ship beside, through `scripts/v44-status.mjs`, so the pages and the record cannot disagree, and the build fails if a figure is missing, is not a whole count, or exceeds the inventory it belongs to. The sky reads the same figures from the page to light the ring. The pages make no network requests of their own beyond their own sound files, fetched only after a visitor turns sound on. These readings do not establish application health, recovery of the whole fleet, offsite recovery or current AI routing: a routing test ran and not every lane answered from its own route, and the recovery drill on record restored one guest. Unmeasured fields remain null with their reasons. Earlier records are preserved unchanged under `/evidence/`.

## Source ownership

| Concern                                        | Source                                                                                                                                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Front door markup and copy                     | `index.html`                                                                                                                                                                                  |
| Evidence figures filled from the record        | `scripts/v44-status.mjs`                                                                                                                                                                      |
| The sky: the scene put together, and its frame | `src/v46/sky.js`                                                                                                                                                                              |
| The sky's parts, built in order                | `src/v46/sky-kit.js`, `sky-paint.js`, `sky-backdrop.js`, `sky-ring.js`, `sky-traffic.js`, `sky-fleet.js`, `sky-planets.js`, `sky-workshop.js`, `sky-streaks.js`, `sky-lens.js`, `sky-pick.js` |
| Page: the frame and the boot                   | `src/v46/main.js`                                                                                                                                                                             |
| Page: each part in a file of its own           | `src/v46/shell.js`, `record.js`, `bit.js`, `motion.js`, `eve.js`, `helm.js`, `evidence.js`, `lights.js`, `send.js`, `cinema.js`, `rooms.js`, `gate.js`, `nav.js`, `palette.js`, `input.js`    |
| Shared state and the record's dark lights      | `src/v46/util.js`                                                                                                                                                                             |
| Styles                                         | `src/v46/defiant.css`, `src/v46/v46.css`                                                                                                                                                      |
| Helm rule, shared routes and old bookmarks     | `src/v44/route.ts`, `src/v44/legacy.ts` (shared by both)                                                                                                                                      |
| The new film and its sources                   | `public/v45/heart-of-gold.*`, `public/v45/provenance.json`                                                                                                                                    |
| Voiced cues                                    | `public/sfx/v45/*.mp3`, `public/sfx/v45/provenance.json`                                                                                                                                      |
| Browser gate for the front door                | `tests/v46-runtime.test.mjs`, `npm run test:v46`                                                                                                                                              |
| Build checks for the front door                | `tests/v46-defiant.test.mjs`, in `npm run test:artifact`                                                                                                                                      |
| Preserved V45 Heart of Gold entry and receipt  | `v45/index.html`, `src/v45/`, `public/v45/site-release.json`                                                                                                                                  |
| Preserved V44 Navigator entry and receipt      | `v44/index.html`, `src/v44/`, `public/v44/site-release.json`                                                                                                                                  |
| Browser gate for the V44 edition               | `tests/v44-runtime.test.mjs`, `npm run test:v44`                                                                                                                                              |
| Preserved V43 Centauri entry and receipt       | `v43/index.html`, `public/v43/site-release.json`                                                                                                                                              |

## Performance and motion

The page paints first and the sky follows: Three.js loads in its own chunk after the page, and a browser without WebGL keeps the painted poster of the gate. One animation loop drives the scroll, the page and the sky. The camera is a function of the scroll; the sky rests when nothing moves, stops when the tab is hidden, and dims while a film plays. Pause and the reduced motion preference leave a complete still page where every control still works. Sound is effects only and off until the visitor turns it on; there is no ambient audio. The new film plays with its sound when a visitor presses play; the first trailer starts muted with captions on.

## Verification

Run `npm run verify`. `tests/v46-defiant.test.mjs` covers the built front door: its title and station order, the receipt and the preserved V44 receipt byte for byte, every figure against `status.json`, the strict policy (one script, one stylesheet, nothing inline), the six sound files it may fetch, the film and its captions against the words printed on the page, images, links that resolve inside the build, and copy without hyphens or dashes. `npm run test:v45` opens it in Chrome: the sky goes live or the poster stands in, the chips match the record, old bookmarks and shared helm routes land, the new film plays with sound and ends on Bit's review, the first trailer still plays, the improbability drive leaves the record as it was, E.V.E. answers from the record, the lights can be read with no sky at all, Skip to content moves the keyboard into the page, reduced motion holds still, nothing scrolls sideways from 320 to 3822 pixels, and axe finds no WCAG 2.2 AA violation on a desk or a phone. The V44 edition keeps its own suites at `/v44/` (`tests/v44-drummer.test.mjs`, `tests/v44-artifact.test.mjs`, `npm run test:v44`).

## History and publication

V43 Centauri, V42 Omnius, Overruled, V41 First Light, V39.8, V37.17, V35 and the May 2026 command center keep their own receipts, dates and evidence. Publication requires Doug's approval, the protected repository checks and a look at the ordinary live desktop and phone site.
