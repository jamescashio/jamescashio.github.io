# cAshIo V45 · Heart of Gold

**Heart of Gold · Human in command** is V45, named for the ship in Douglas Adams's _The Hitchhiker's Guide to the Galaxy_ that runs on improbability. It rebuilds the front door as one flight through a live sky: the camera follows the scroll from the transit gate, through the ring, past the four worlds and the far gate, down to the workshop, the helm and the evidence. The ring is the dated record in light: one bay per container, lit if it was running when counted, with hatches for the virtual machines and rim beacons for the verified snapshots. The gate has a heart that beats and can be pressed, which runs the improbability drive for six seconds and leaves everything where the record left it. The screening room opens on House Cashio: Heart of Gold, a new 72 second trailer filmed in this page's own sky, with voices and sound effects made with ElevenLabs. Prepared and approved by Doug on Wed Dec 2, 2026. Heart of Gold 45.1 recut the trailer on Thu Dec 3, 2026: the heart of gold engages where the improbability drive used to, and Bit says only yes or no. Heart of Gold 45.2 brings the record up to Fri Dec 4, 2026, and the screening room opens on a new film, House Cashio: So Long, and Thanks for All the RAM, about how the lab got built. Heart of Gold 45.3 on Sat Dec 5, 2026 makes that film the only one in the screening room and adds the Cashio Arms Atlas to the reel and the hangar. Heart of Gold 45.4, the same day, gives the four rooms the front door's sky, glass and header, and puts Bit in each of them. Heart of Gold 45.5, that evening, brings the Cashio Arms Atlas card up to 106 sheets from 20 countries and mentions Argus, the guide on its newest sheets. Heart of Gold 45.6, on Sun Dec 6, 2026, carries the V45 look to the Studios worlds and the starship flight over the rooms, to the workspace page and to the page for addresses off the chart, and adds one text size control across all of them.

The previous front door is preserved unchanged as [V44 Navigator at /v44/](https://cashio.us/v44/), with its receipt at `public/v44/site-release.json`. Rollback to it is the previous production commit `8e70b73c7ea0a0a88012897de75e2ea2c51e8b9b`. The current receipt is `public/v40/site-release.json`; the `v40` path is a compatibility path, not the version label. See [the Heart of Gold release contract](docs/v45/heart-of-gold.md).

**Navigator** was V44.5, named for the Guild Navigators of _Dune_: opening a world card was a jump through the far gate, and wide screens became a bridge. **Holtzman** (V44.4) folded pages into one another, **Heighliner** (V44.3) rebuilt the gate with depth, **Bitmaxing** (V44.2) and **Mentat** (V44.1) redrew Bit and answered a scorecard, and **Drummer** (V44) rebuilt the front door from the ground up. Their notes are in `CHANGELOG.md` and `docs/v44/drummer.md`.

## The seven stations

| Station     | What a visitor does                                                                         |
| ----------- | ------------------------------------------------------------------------------------------- |
| 01 Arrival  | Watches the gate open, then begins the transit                                              |
| 02 Cinema   | Plays House Cashio: Heart of Gold or the first trailer; previews link to the rest           |
| 03 Worlds   | Enters the starship lab, principles engine, Studios, flight heritage or the Roadster hangar |
| 04 Workshop | Reads the system map of the design and an example decision brief                            |
| 05 Helm     | Steers an illustration of the routing rule and watches its route map, in the browser        |
| 06 Evidence | Reads the dated record and asks E.V.E. about it                                             |
| 07 Doug     | Meets Doug and says hello                                                                   |

The six further experiments, the 30 second tour, mission cards, the Omnius hearing and the Roadster inspection remain in V43 Centauri.

## Current evidence

The verified record is the read only observation of **December 10, 2026**, made at 5:02 PM Central with the fleet's own public observation tool, which reconciles the cluster and backup inventories and redacts its output at the source. `status.json`, `public/status.json` and `public/evidence/status.json` are identical public aggregates. They report 20 running containers out of 21, 2 running virtual machines out of 3, and 2 hosts answering with the cluster quorate. The backup source listed 301 snapshots and reported successful integrity verification for 23 of 23 latest reported guest snapshots. The tool names the hypervisor's own interfaces, which the record itself keeps private, so the published methods describe each check without naming them. The record of December 4, 2026 is kept beside the earlier ones in `public/evidence/`.

Both editions print these figures at build time from `public/status.json`, the export they ship beside, through `scripts/v44-status.mjs`, so the pages and the record cannot disagree, and the build fails if a figure is missing, is not a whole count, or exceeds the inventory it belongs to. The V45 sky reads the same figures from the page to light the ring. The pages make no network requests of their own beyond their own sound files, fetched only after a visitor turns sound on. These inventory and integrity readings do not establish application health, a restore rehearsal, offsite recovery or current AI routing. Unmeasured fields remain null with their reasons. Earlier records are preserved unchanged under `/evidence/`.

## Source ownership

| Concern                                            | Source                                                         |
| -------------------------------------------------- | -------------------------------------------------------------- |
| Front door markup and copy                         | `index.html`                                                   |
| Evidence figures filled from the record            | `scripts/v44-status.mjs`                                       |
| The sky: gate, ring, worlds, workshop and the jump | `src/v45/sky.js`                                               |
| Page: stations, Bit, E.V.E., helm, cinema, sound   | `src/v45/main.js`                                              |
| Shared state and the record's dark lights          | `src/v45/util.js`                                              |
| Styles                                             | `src/v45/heart-of-gold.css`                                    |
| Helm rule, shared routes and old bookmarks         | `src/v44/route.ts`, `src/v44/legacy.ts` (shared by both)       |
| The new film and its sources                       | `public/v45/heart-of-gold.*`, `public/v45/provenance.json`     |
| Voiced cues                                        | `public/sfx/v45/*.mp3`, `public/sfx/v45/provenance.json`       |
| Browser gate for the front door                    | `tests/v45-runtime.test.mjs`, `npm run test:v45`               |
| Build checks for the front door                    | `tests/v45-heart-of-gold.test.mjs`, in `npm run test:artifact` |
| Preserved V44 Navigator entry and receipt          | `v44/index.html`, `src/v44/`, `public/v44/site-release.json`   |
| Browser gate for the V44 edition                   | `tests/v44-runtime.test.mjs`, `npm run test:v44`               |
| Preserved V43 Centauri entry and receipt           | `v43/index.html`, `public/v43/site-release.json`               |

## Performance and motion

The page paints first and the sky follows: Three.js loads in its own chunk after the page, and a browser without WebGL keeps the painted poster of the gate. One animation loop drives the scroll, the page and the sky. The camera is a function of the scroll; the sky rests when nothing moves, stops when the tab is hidden, and dims while a film plays. Pause and the reduced motion preference leave a complete still page where every control still works. Sound is effects only and off until the visitor turns it on; there is no ambient audio. The new film plays with its sound when a visitor presses play; the first trailer starts muted with captions on.

## Verification

Run `npm run verify`. `tests/v45-heart-of-gold.test.mjs` covers the built front door: its title and station order, the receipt and the preserved V44 receipt byte for byte, every figure against `status.json`, the strict policy (one script, one stylesheet, nothing inline), the six sound files it may fetch, the film and its captions against the words printed on the page, images, links that resolve inside the build, and copy without hyphens or dashes. `npm run test:v45` opens it in Chrome: the sky goes live or the poster stands in, the chips match the record, old bookmarks and shared helm routes land, the new film plays with sound and ends on Bit's review, the first trailer still plays, the improbability drive leaves the record as it was, E.V.E. answers from the record, reduced motion holds still, nothing scrolls sideways from 320 to 3822 pixels, and axe finds no WCAG 2.2 AA violation on a desk or a phone. The V44 edition keeps its own suites at `/v44/` (`tests/v44-drummer.test.mjs`, `tests/v44-artifact.test.mjs`, `npm run test:v44`).

## History and publication

V43 Centauri, V42 Omnius, Overruled, V41 First Light, V39.8, V37.17, V35 and the May 2026 command center keep their own receipts, dates and evidence. Publication requires Doug's approval, the protected repository checks and a look at the ordinary live desktop and phone site.
