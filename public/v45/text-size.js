/*
 * cAshIo text size. One setting for the front door, the rooms, the workspace page and the page that says an
 * address is off the chart: Standard, Large or Larger, kept in this browser. Loaded in the head so a page
 * opens at the chosen size; a button marked data-text-size-toggle steps through the sizes.
 */
(() => {
  const key = "cashio-text-size";
  const sizes = ["standard", "large", "larger"];
  const names = { standard: "Standard", large: "Large", larger: "Larger" };
  const root = document.documentElement;
  let size = "standard";
  try {
    const saved = localStorage.getItem(key);
    if (sizes.includes(saved)) size = saved;
  } catch {
    // Private windows may refuse storage; the page still changes size for this visit.
  }
  let status = null;
  const apply = (say) => {
    if (size === "standard") root.removeAttribute("data-text-size");
    else root.setAttribute("data-text-size", size);
    for (const button of document.querySelectorAll("[data-text-size-toggle]")) {
      button.setAttribute(
        "aria-label",
        `Text size: ${names[size]}. Press for ${names[sizes[(sizes.indexOf(size) + 1) % sizes.length]]}.`,
      );
      button.dataset.size = size;
    }
    if (!say || !document.body) return;
    if (!status) {
      status = document.createElement("p");
      status.setAttribute("role", "status");
      Object.assign(status.style, {
        position: "absolute",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        clip: "rect(0 0 0 0)",
        whiteSpace: "nowrap",
      });
      document.body.append(status);
    }
    status.textContent = `${names[size]} text`;
  };
  apply(false);
  document.addEventListener("DOMContentLoaded", () => apply(false));
  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-text-size-toggle]") : null;
    if (!button) return;
    size = sizes[(sizes.indexOf(size) + 1) % sizes.length];
    try {
      localStorage.setItem(key, size);
    } catch {
      // Kept for this visit only.
    }
    apply(true);
    window.dispatchEvent(new CustomEvent("cashio-text-size", { detail: size }));
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== key) return;
    size = sizes.includes(event.newValue) ? event.newValue : "standard";
    apply(false);
  });
})();
