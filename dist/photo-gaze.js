/** Pan the photograph inside an image link while the link stays in place. */
export function installPhotoGaze(root = document) {
  const view = root.ownerDocument?.defaultView || root.defaultView;
  const reduceMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
  let active = null;
  let frame = null;
  let pointerX = 0;
  let pointerY = 0;

  function clear() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    if (!active) return;
    active.removeAttribute("data-looking");
    active.style.removeProperty("--gaze-x");
    active.style.removeProperty("--gaze-y");
    active = null;
  }

  function offset(position, start, size, limit) {
    const fraction = Math.max(-1, Math.min(1, 2 * (position - start) / size - 1));
    return (-fraction * limit).toFixed(2) + "px";
  }

  function draw() {
    frame = null;
    if (!active?.isConnected || reduceMotion.matches) return clear();
    const rect = active.getBoundingClientRect();
    if (!rect.width || !rect.height) return clear();
    active.style.setProperty("--gaze-x", offset(pointerX, rect.left, rect.width, Math.min(9, rect.width * .025)));
    active.style.setProperty("--gaze-y", offset(pointerY, rect.top, rect.height, Math.min(7, rect.height * .025)));
    active.setAttribute("data-looking", "");
  }

  function move(event) {
    if (reduceMotion.matches || event.pointerType === "touch" || event.buttons) return clear();
    const target = event.target.closest?.("[data-gaze]");
    if (target !== active) clear();
    if (!target) return;
    active = target;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame === null) frame = view.requestAnimationFrame(draw);
  }

  function leave(event) {
    if (active && !active.contains(event.relatedTarget)) clear();
  }

  root.addEventListener("pointermove", move, {passive:true});
  root.addEventListener("pointerout", leave, {passive:true});
  root.addEventListener("pointerdown", clear, {passive:true});
  root.addEventListener("pointercancel", clear, {passive:true});
  view.addEventListener("hashchange", clear);
  view.addEventListener("blur", clear);
  reduceMotion.addEventListener("change", clear);
  return () => {
    clear();
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerout", leave);
    root.removeEventListener("pointerdown", clear);
    root.removeEventListener("pointercancel", clear);
    view.removeEventListener("hashchange", clear);
    view.removeEventListener("blur", clear);
    reduceMotion.removeEventListener("change", clear);
  };
}
