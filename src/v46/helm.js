// The Helm: choose a kind of work and a boundary, and the route answers in the panel and in the sky.
import { decodeRoute, route, shareHref } from "../v44/route.ts";
import { $, $$, state } from "./util.js";
import { sfx } from "./sound.js";
import { sky, toast, motionOn } from "./shell.js";
import { REC, cap, DARK_CHIPS } from "./record.js";
import { BIT_LANES, bitSay } from "./bit.js";

/* ---------- the helm: the live site's own rule, unchanged ---------- */
const HELM_EXAMPLES = {
  draft: "a first draft of a project update.",
  research: "what changed in a public standard, with the sources cited.",
  analyze: "compare two backup plans and the risks each one leaves.",
};
const CODE_LABEL = { HOLD: "Held for a person", EVIDENCE: "Evidence required", QUALIFIED: "Suggested lane" };
(() => {
  const form = $("[data-helm]"),
    result = $("[data-helm-result]"),
    map = $("[data-route-map]");
  const laneEl = $("[data-helm-lane]"),
    codeEl = $("[data-helm-code]"),
    detailEl = $("[data-helm-detail]"),
    stepsEl = $("[data-helm-steps]"),
    sayEl = $("[data-helm-say]"),
    exEl = $("[data-helm-example]");
  const read = () => ({
    intent: form.querySelector("input[name=intent]:checked")?.value || "draft",
    privateData: form.privateData.checked,
    sources: form.sources.checked,
  });
  let raf = 0;
  const NOISE = "ABCDEFGHKLMNPRSTVXYZ";
  const decode = (text) => {
    cancelAnimationFrame(raf);
    if (!motionOn()) {
      laneEl.textContent = text;
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const shown = Math.floor(((now - start) / 380) * (text.length + 1));
      if (shown >= text.length || !motionOn()) {
        laneEl.textContent = text;
        return;
      }
      laneEl.textContent =
        text.slice(0, shown) +
        [...text.slice(shown)]
          .map((ch) => (ch === " " ? " " : NOISE[Math.floor(Math.random() * NOISE.length)]))
          .join("");
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const update = (announce) => {
    const input = read(),
      r = route(input);
    exEl.textContent = HELM_EXAMPLES[input.intent];
    codeEl.textContent = CODE_LABEL[r.code];
    detailEl.textContent = r.detail;
    result.dataset.code = r.code;
    stepsEl.replaceChildren(...r.steps.map((s) => Object.assign(document.createElement("li"), { textContent: s })));
    map.dataset.lane = r.id;
    const changed = state.lane !== r.id;
    state.lane = r.id;
    if (sky) sky.dirty();
    if (!announce) {
      laneEl.textContent = r.lane;
      return;
    }
    decode(r.lane);
    sayEl.textContent = `${r.lane}. ${CODE_LABEL[r.code]}.`;
    if (changed) {
      r.id === "hold" ? sfx.hold() : sfx.route();
      bitSay(BIT_LANES[r.id]);
      state.energy = Math.max(state.energy, 0.5);
    }
  };
  // A shared link carries its inputs in the address; the controls take them before the first reading.
  const shared = decodeRoute(new URLSearchParams(location.search).get("route"));
  if (shared) {
    $$("input[name=intent]", form).forEach((input) => {
      input.checked = input.value === shared.intent;
    });
    form.privateData.checked = shared.privateData;
    form.sources.checked = shared.sources;
  }
  form.addEventListener("change", () => update(true));
  form.addEventListener("submit", (e) => e.preventDefault());
  /*
   * A postcard to send: the visitor's own route, drawn here on a card with the page's line. Nothing is fetched and
   * nothing leaves the page until the visitor shares it through their own device.
   */
  function routeCard(input, r) {
    const card = document.createElement("canvas");
    card.width = 1200;
    card.height = 630;
    const g = card.getContext("2d"),
      wash = g.createLinearGradient(0, 0, 1200, 630);
    wash.addColorStop(0, "#05070c");
    wash.addColorStop(1, "#0e1a36");
    g.fillStyle = wash;
    g.fillRect(0, 0, 1200, 630);
    g.fillStyle = "rgba(226,230,238,0.5)";
    for (let i = 0; i < 90; i++) g.fillRect((i * 337) % 1200, (i * 191) % 630, i % 7 ? 1.5 : 2.5, i % 7 ? 1.5 : 2.5);
    // the gate: a dark hoop, its lit inner edge, and one light per container in the record, the stopped ones dark
    g.save();
    g.translate(955, 300);
    g.rotate(-0.52);
    g.scale(1, 0.64);
    g.lineWidth = 30;
    g.strokeStyle = "#141a29";
    g.beginPath();
    g.arc(0, 0, 232, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(226,230,238,0.8)";
    g.beginPath();
    g.arc(0, 0, 248, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 9;
    g.strokeStyle = "#4d8dff";
    g.shadowColor = "#4d8dff";
    g.shadowBlur = 34;
    g.beginPath();
    g.arc(0, 0, 214, -2.7, 0.6);
    g.stroke();
    g.shadowBlur = 0;
    for (let i = 0; i < REC.containers[1]; i++) {
      const a = 1.15 + i * 0.052;
      g.fillStyle = DARK_CHIPS.has(i) ? "#ff3d55" : "#ffe9c2";
      g.fillRect(Math.cos(a) * 232 - 4, Math.sin(a) * 232 - 6, 8, 12);
    }
    g.restore();
    const asked = [cap(input.intent), input.privateData && "private information", input.sources && "sources required"]
      .filter(Boolean)
      .join(" · ");
    g.fillStyle = "#d9b877";
    g.font = '500 22px "JetBrains Mono", monospace';
    g.fillText("CASHIO.US  ·  THE HELM", 70, 96);
    g.fillStyle = "#9aa6bd";
    g.font = '500 26px "Exo 2", sans-serif';
    g.fillText(`I asked for: ${asked}`, 70, 196);
    g.fillText("The helm chose:", 70, 262);
    g.fillStyle = "#ffffff";
    g.font = '700 84px "Oxanium", sans-serif';
    g.fillText(r.lane, 70, 356);
    g.fillStyle = "#e2e6ee";
    g.font = '600 34px "Oxanium", sans-serif';
    g.fillText("The machines can think.", 70, 470);
    g.fillStyle = "#7fb0ff";
    g.fillText("You still decide.", 70, 514);
    g.fillStyle = "#9aa6bd";
    g.font = '500 20px "JetBrains Mono", monospace';
    g.fillText("Route your own at cashio.us", 70, 572);
    return card;
  }
  $("[data-share]").addEventListener("click", async () => {
    const input = read(),
      r = route(input),
      link = shareHref(input, location.href),
      title = "My route at the helm",
      text = `I asked the helm at cashio.us to route a task. It chose: ${r.lane}.`;
    try {
      const blob = await new Promise((done) => routeCard(input, r).toBlob(done, "image/png"));
      const file = blob && new File([blob], "cashio_route.png", { type: "image/png" });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text, url: link });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title, text, url: link });
        return;
      }
    } catch (err) {
      // closing the share sheet is an answer, not a failure
      if (err && /** @type {any} */ (err).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toast("Route link copied. It opens the helm on this decision.");
    } catch {
      toast(link, 7000);
    }
  });
  update(false);
  return { update };
})();
