// E.V.E., the terminal at the Doug station, and the small surprises it knows.
import { $, $$, state } from "./util.js";
import { sfx } from "./sound.js";
import { motionOn } from "./shell.js";
import { REC } from "./record.js";
import { bit, bitCheer } from "./bit.js";
import { setFind } from "./evidence.js";
import { knock, improbable } from "./gate.js";
import { goTo } from "./nav.js";

/* ---------- E.V.E.: a real terminal over the printed record ---------- */
const EGGS = new Map(
  Object.entries({
    drummer: "Captain on deck. Steady hands, clear orders, and nobody gets left behind.",
    42: "Correct. You have not told me the question, though.",
    towel: "Towel located. Panic level holding at zero.",
    spice: "The tokens must flow. Your data must not.",
    butlerian: "The old rule still holds: machines do not get the final say. Neither do I.",
    yeager:
      "Tue Oct 14, 1947. Mach 1 with two cracked ribs and a broom handle to latch the hatch. Test what you trust.",
    rutan: "Burt Rutan built light and tested honestly. Then he flew it anyway.",
    kelly:
      "Kelly Johnson ran the Skunk Works with a small team and short reports. I am trying to learn the second part.",
    tron: "I am on the users’ side. It is in my job description, under other duties as assigned.",
    sudo: "Nice try. The human is in command, and that human is not the terminal.",
    hotsauce: "Spicy. Carry on.",
    hello: "Hello. Don’t panic.",
    bit: "Bit is in the corner, rehearsing jokes about triangles.",
    teapot: "You are not a teapot. I checked.",
    icosahedron: "Twenty faces, twelve corners, thirty edges and an opinion for each.",
    triangle: "He prefers icosahedron. He will tell you so.",
    cloud: "No clouds were harmed. One was unsubscribed.",
    navigator: "A Navigator sees the safe path through folded space. You still choose where to go.",
    "kobayashi maru": "A test of character, not a no win scenario. I logged the attempt and the date.",
    "open the pod bay doors": "Happily. I only ask a person first. It is a thing I do.",
    hal: "Calm chassis, better manners. The doors open when a person says so.",
    "make it so": "Aye. Subject to the usual gates.",
    expanse: "Remember the Cant. Also remember to check the date on the record.",
    ds9: "The station holds. So does the snapshot count. The Defiant is parked outside.",
    dune: "Fear is the mind killer. Stale data is a close second.",
    "dont panic": "Excellent policy. Towel status: located.",
    "don’t panic": "Excellent policy. Towel status: located.",
    "don't panic": "Excellent policy. Towel status: located.",
    sound: "The speaker switch is in the header. I only do words.",
    coffee: "Mostly harmless. Bit drinks it anyway, which explains a great deal.",
    tea: "The dispenser tried. What arrived was warm, confident and not tea.",
    marvin: "A robot with a brain that size would find this console beneath it. I find it roomy.",
    zaphod: "Two heads are not better than one. Ask anyone who has had to brief both.",
    vogon: "No poetry will be read on this deck. That is a promise and a safety rule.",
    normality: "Normal is a setting. I keep it next to the towel.",
    gold: "The heart at the center of the gate. It beats twice, rests, and is up to something.",
  }),
);
/** Words a guest layer teaches the terminal for as long as it stays: a word, and what to say back. */
/** @type {Map<string, () => string>} */
export const EVE_MORE = new Map();
export const eve = (() => {
  const box = $("[data-eve]"),
    log = $("[data-eve-log]"),
    form = $("[data-eve-form]"),
    input = $("#eve-in");
  let queue = Promise.resolve(),
    spoke = false;
  const type = (p, text) =>
    new Promise((done) => {
      if (!motionOn()) {
        p.textContent = text;
        return done();
      }
      let i = 0;
      state.thinking = 1;
      const step = () => {
        if (!motionOn()) {
          p.textContent = text;
          state.thinking = 0;
          return done();
        }
        i = Math.min(text.length, i + 4);
        p.textContent = text.slice(0, i);
        log.scrollTop = log.scrollHeight;
        if (i < text.length) setTimeout(step, 12);
        else {
          state.thinking = 0;
          bit.look.glow = 0.7;
          done();
        }
      };
      step();
    });
  const say = (text, cls) => {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    log.appendChild(p);
    while (log.children.length > 60) log.firstElementChild.remove();
    if (cls) {
      p.textContent = text;
      log.scrollTop = log.scrollHeight;
      return;
    }
    queue = queue.then(() => type(p, text));
  };
  const run = (raw, byVisitor = true) => {
    const cmd = String(raw).trim().toLowerCase().slice(0, 40);
    if (!cmd) return;
    if (byVisitor) {
      spoke = true;
      log.setAttribute("aria-live", "polite");
      say(cmd, "you");
      sfx.tap();
    }
    if (cmd === "clear") {
      log.replaceChildren();
      return;
    }
    if (cmd === "help") {
      say(
        "Commands: status, backups, open, limits, sources, law, version, whoami, helm, fleet, knock, zoom, improbability, clear.",
      );
      say("There are other words I answer to. Curiosity is encouraged.");
      return;
    }
    if (cmd === "zoom") {
      state.warpKick = 1;
      sfx.land();
      return say("Engaging. Hold on to something that is not a houseplant.");
    }
    if (cmd === "helm") {
      say("Helm is yours. Try the private toggle.");
      return goTo("helm");
    }
    if (cmd === "fleet" || cmd === "ring") {
      setFind("bays");
      return say("Look outside. Every lit bay on the ring is a container that was running when it was counted.");
    }
    if (cmd === "knock") {
      knock();
      return say("Knocked. The gate answers every time, and it keeps count.");
    }
    if (cmd === "admiral") {
      knock();
      bitCheer();
      return say("Welcome back, Admiral. The record is where you left it.");
    }
    if (cmd === "improbability" || cmd === "improbable" || cmd === "heart of gold" || cmd === "drive") {
      improbable();
      return say("Improbability drive engaged. The record will be exactly as you left it. That part is certain.");
    }
    if (cmd === "whoami") return say("A visitor with the helm. I keep the receipts.");
    if (cmd === "sources")
      return say(
        "This record: /status.json. Earlier dated records live under /evidence/. Nothing here calls a private service.",
      );
    if (cmd === "version")
      return say(
        `${REC.release.version} ${REC.release.name}, updated ${REC.release.updated}. The previous edition, V45 Heart of Gold, is kept at /v45/.`,
      );
    if (cmd === "cat" || cmd === "meow" || cmd === "gracie") {
      sfx.meow();
      return say("The cat was not consulted. Again.");
    }
    const more = EVE_MORE.get(cmd);
    if (more) return say(more());
    const egg = EGGS.get(cmd);
    if (egg) return say(egg);
    if (cmd === "opening")
      return say(
        REC.opened.length
          ? `Record of ${REC.day} loaded. ${REC.opened.length} ${REC.opened.length === 1 ? "line is" : "lines are"} open and ${REC.withheld.length} are withheld, each with its reason. Ask me for status, backups, open or limits.`
          : `Record of ${REC.day} loaded. ${REC.withheld.length} items are withheld, each with its reason. Ask me for status, backups or limits.`,
      );
    if (cmd === "status")
      return say(
        `Observed ${REC.day}. ${REC.containers[0]} of ${REC.containers[1]} containers running, ${REC.vms[0]} of ${REC.vms[1]} virtual machines, ${REC.hosts} hosts reporting. Inventory, not application health.`,
      );
    if (cmd === "backups")
      return say(
        `${REC.snaps[0]} of ${REC.snaps[1]} latest reported snapshots passed their integrity check, from ${REC.snaps[2]} listed. ${
          // The record says whether a practice restore was read; the terminal never claims one on its own.
          REC.opened.find(({ key }) => key === "backup.restoredFiles")?.said ??
          "No new restore rehearsal was run, so full recovery is unproven."
        }`,
      );
    if (cmd === "open" || cmd === "opened") {
      if (!REC.opened.length)
        return say("Nothing is open on this record. Every limit is listed under What is withheld, and why.");
      say(
        `Open on this record: ${REC.opened.length} ${REC.opened.length === 1 ? "line" : "lines"}, listed under What is open.`,
      );
      REC.opened.forEach(({ label, said }) => say(`· ${label}: ${said}`));
      return;
    }
    if (cmd === "law") return say(REC.law);
    if (cmd === "limits" || cmd === "withheld") {
      say(
        `Withheld or unmeasured: ${REC.withheld.length} items, all listed under What is withheld, and why. The first four:`,
      );
      REC.withheld.slice(0, 4).forEach(({ label, reason }) => say(`· ${label}: ${reason}`));
      return;
    }
    say("Unknown command. Type help. I will not judge, and if I do, I will publish the date.");
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    run(input.value);
    input.value = "";
  });
  $$("[data-eve-cmd]", box).forEach((b) => b.addEventListener("click", () => run(b.dataset.eveCmd)));
  return { run, focus: () => input.focus({ preventScroll: true }), opened: false, spoke: () => spoke };
})();
