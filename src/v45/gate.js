// What the gate does when it is touched: a knock, a crossing, passing traffic, and the improbability drive.
import { $, $$, root, state } from "./util.js";
import { sfx, tone } from "./sound.js";
import { G, sky, toast, motionOn } from "./shell.js";
import { offerSound, bit, bitSay, bitCheer, bitPanel } from "./bit.js";

/* ---------- the gate answers a knock ---------- */
export function knock(angle) {
  state.knocks += 1;
  state.energy = 1;
  state.knockAngle = angle ?? Math.random() * Math.PI * 2;
  sfx.knock();
  if (sky) sky.dirty();
  if (offerSound("You knocked and the gate answered, quietly. Want to hear it?")) return;
  if (state.knocks === 1 || state.knocks % 5 === 0)
    bitSay(
      state.knocks === 1
        ? "You knocked. The gate answered. Manners all round."
        : `Knock number ${state.knocks}. The gate is keeping count. So am I.`,
    );
}

export function onGateCross(inbound) {
  sfx.land();
  state.warpKick = Math.max(state.warpKick, 0.75);
  if (inbound && !bit.said.has("cross")) {
    bit.said.add("cross");
    bitSay("Through the gate. Mind the step. There is no step.");
  }
}

export function onTraffic() {
  tone(150, 1.1, "sine", 0.022, 2.4);
  if (!bit.said.has("traffic")) {
    bit.said.add("traffic");
    bitSay("Traffic. Something small just came through the gate. It did not signal.");
  }
}

/* ---------- the improbability drive: one unlikely moment, then exactly the record again ---------- */
export let improbTl = null,
  improbCount = 0;
const oddsEl = $("[data-odds]"),
  oddsN = $("[data-odds-n]");
const IMPROB_LINES = [
  "For a moment I was a teapot. I would rather not discuss it.",
  "I was briefly a very small moon. The paperwork was enormous.",
  "I appear to have been a bowl of soup. Minestrone, if it matters.",
];
export function improbable() {
  if (improbTl) return;
  const line = IMPROB_LINES[improbCount++ % IMPROB_LINES.length];
  if (!motionOn() || !G) {
    toast("Improbability drive engaged. With motion paused, nothing unlikely can be seen. Probably.", 5200);
    bitSay(line);
    sfx.normal();
    return;
  }
  root.classList.add("improbable");
  oddsEl.hidden = false;
  state.improbK = 0.0001;
  sfx.improb();
  bitCheer();
  toast("Improbability drive engaged. Please keep arms, legs and expectations inside the page.", 4200);
  improbTl = G.to(state, {
    improbK: 1,
    duration: 6,
    ease: "none",
    onUpdate() {
      const k = state.improbK;
      state.improb = Math.sin(Math.PI * k) ** 0.6;
      const txt = `${Math.max(1, Math.round(10 ** (9 * (1 - k) ** 1.6))).toLocaleString("en-US")} to 1 against`;
      if (oddsN.textContent !== txt) oddsN.textContent = txt;
    },
    onComplete() {
      improbTl = null;
      state.improb = 0;
      state.improbK = 0;
      root.classList.remove("improbable");
      oddsEl.hidden = true;
      if (sky) sky.dirty();
      toast("Normality restored. The record did not change. I checked the date.", 4600);
      bitSay(line);
      sfx.normal();
    },
  });
}
$$("[data-improb]").forEach((b) =>
  b.addEventListener("click", () => {
    const d = b.closest(".bit-panel"),
      sheet = b.closest("dialog");
    if (d) bitPanel(false);
    if (sheet && sheet.open) sheet.close();
    improbable();
  }),
);
