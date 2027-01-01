// The command palette: every place and every switch, one keystroke away.
import { $, $$, state } from "./util.js";
import { audio, sfx } from "./sound.js";
import { store, STATIONS, STATION_NAMES, toast, motionOn } from "./shell.js";
import { WORLDS } from "./record.js";
import { setSound, bitPanel } from "./bit.js";
import { setMotion } from "./motion.js";
import { eve } from "./eve.js";
import { setFind } from "./evidence.js";
import { openWorld } from "./rooms.js";
import { knock, improbable } from "./gate.js";
import { goTo, cleanView } from "./nav.js";

/* ---------- command palette ---------- */
export const palette = (() => {
  const dlg = $("#palette"),
    input = $("#pal-in"),
    list = $("#pal-list");
  const items = [
    ...STATIONS.map((id, i) => ({
      label: `Go to ${STATION_NAMES[i]}`,
      hint: `Station 0${i + 1}`,
      run: () => goTo(id),
    })),
    ...Object.entries(WORLDS).map(([id, w]) => ({
      label: `Jump to ${w.name}`,
      hint: "World",
      run: () => {
        goTo("worlds");
        setTimeout(() => openWorld(id), motionOn() ? 1300 : 0);
      },
    })),
    { label: "Turn sound on or off", hint: "S", run: () => setSound(!audio.on) },
    { label: "Pause or resume motion", hint: "Motion", run: () => setMotion(!state.motion) },
    { label: "Clean view of the sky", hint: "P", run: () => cleanView(true) },
    {
      label: "Knock on the gate",
      hint: "Fun",
      run: () => {
        goTo("arrival");
        knock();
      },
    },
    { label: "Engage the improbability drive", hint: "Heart of Gold", run: () => improbable() },
    {
      get label() {
        return state.keys ? "Turn single key shortcuts off" : "Turn single key shortcuts on";
      },
      hint: "Keys",
      run: () => {
        state.keys = !state.keys;
        store.set("cashio-keys", state.keys ? "on" : "off");
        toast(
          state.keys
            ? "Single key shortcuts are on: slash, S, P and 1 to 7."
            : "Single key shortcuts are off. Ctrl or Cmd with K still opens commands.",
          4600,
        );
      },
    },
    {
      label: "Show the fleet on the ring",
      hint: "Evidence",
      run: () => {
        goTo("evidence");
        if (state.find !== "bays") setFind("bays");
      },
    },
    { label: "Ask E.V.E. for status", hint: "E.V.E.", run: () => askEve("status") },
    { label: "Ask E.V.E. about backups", hint: "E.V.E.", run: () => askEve("backups") },
    { label: "Talk to Bit", hint: "Copilot", run: () => bitPanel(true) },
    { label: "Say hello to Doug", hint: "Contact", run: () => goTo("hello") },
  ];
  let shown = items,
    sel = 0;
  function askEve(cmd) {
    goTo($("[data-eve]"));
    setTimeout(() => eve.run(cmd), motionOn() ? 900 : 0);
  }
  const paint = () => {
    list.replaceChildren(
      ...shown.map((it, i) => {
        const li = document.createElement("li");
        li.setAttribute("role", "presentation");
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "option");
        b.id = `pal-${i}`;
        b.setAttribute("aria-selected", String(i === sel));
        b.tabIndex = -1;
        b.innerHTML = `<span></span><small></small>`;
        b.firstChild.textContent = it.label;
        b.lastChild.textContent = it.hint;
        b.addEventListener("click", () => exec(it));
        li.appendChild(b);
        return li;
      }),
    );
    input.setAttribute("aria-activedescendant", shown.length ? `pal-${sel}` : "");
    const cur = list.querySelector("[aria-selected=true]");
    if (cur) cur.scrollIntoView({ block: "nearest" });
  };
  const exec = (it) => {
    dlg.close();
    it.run();
  };
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((it) => (it.label + " " + it.hint).toLowerCase().includes(q));
    sel = 0;
    paint();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      sel = Math.min(shown.length - 1, sel + 1);
      paint();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      sel = Math.max(0, sel - 1);
      paint();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[sel]) exec(shown[sel]);
      else {
        const q = input.value;
        dlg.close();
        askEve(q);
      }
    }
  });
  const open = () => {
    if (dlg.open) return;
    input.value = "";
    shown = items;
    sel = 0;
    paint();
    dlg.showModal();
    input.focus();
    sfx.tap();
  };
  $$("[data-open-palette]").forEach((b) =>
    b.addEventListener("click", () => {
      const d = b.closest("dialog");
      if (d) d.close();
      open();
    }),
  );
  return {
    open,
    /** One more command, from a part of the page that arrives later. @param {{ label: string, hint: string, run: () => void }} item */
    add: (item) => items.push(item),
  };
})();
