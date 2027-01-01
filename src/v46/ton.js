// The scale: real error messages, from the machines they came from, one page at a time. A page is 5 lb over 500.
import { $ } from "./util.js";
import { motionOn } from "./shell.js";
import { tone } from "./sound.js";
import { bitSay } from "./bit.js";

const PAGE_LB = 5 / 500,
  KG = 0.45359237;
const SLIPS = [
  ["Keyboard error or no keyboard present. Press F1 to continue.", "PC BIOS. Optimistic to the end."],
  ["PC LOAD LETTER", "Laser printer. It wanted paper. It could have said paper."],
  ["Abort, Retry, Fail?", "MS-DOS. The three stages of help desk."],
  ["CPF9999 Function check.", "AS/400. The machine is fine. The program is not. Probably mine."],
  ["lp0 on fire", "Unix. The printer was not on fire. Usually."],
  ["NTLDR is missing", "Windows NT. Somebody left a floppy in the drive."],
  ["IRQL_NOT_LESS_OR_EQUAL", "Windows, in blue. Still not sure what it was less than."],
  ["Error: The operation completed successfully.", "Windows. My personal favorite."],
  ["Permission denied (publickey).", "SSH. Correct. Deserved."],
  ["No space left on device", "Every server I have ever loved."],
  ["CrashLoopBackOff", "Containers. At least it keeps trying. So do I."],
  ["It is always DNS", "Not an error message. It just always was."],
];
const box = $("[data-ton]"),
  msg = $("[data-ton-msg]"),
  from = $("[data-ton-from]"),
  lb = $("[data-ton-lb]"),
  kg = $("[data-ton-kg]"),
  slip = $("[data-ton-slip]");
let n = 0;
$("[data-ton-more]").addEventListener("click", () => {
  const [m, f] = SLIPS[n % SLIPS.length];
  n += 1;
  msg.textContent = m;
  from.textContent = f;
  const w = 2000 + n * PAGE_LB;
  lb.textContent = w.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  kg.textContent = `${(w * KG).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`;
  tone(180, 0.09, "triangle", 0.05, 0.6);
  if (motionOn())
    for (const el of [slip, box.querySelector(".dial"), box.querySelector(".stack")]) {
      el.classList.remove("drop");
      void el.offsetWidth;
      el.classList.add("drop");
    }
  if (n === 5) bitSay("Five already. You have the job if you want it.");
  if (n === SLIPS.length) bitSay("That is all twelve. Welcome to IT.");
});
