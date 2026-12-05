/** Pan an office scene as a unit, or pan just the photograph in a standalone link. */
export function installPhotoGaze(root = document) {
  const view = root.ownerDocument?.defaultView || root.defaultView;
  const reduceMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
  let active = null;
  let isOffice = false;
  let frame = null;
  let pointerX = 0;
  let pointerY = 0;

  function clear() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    if (!active) return;
    if (!isOffice) active.removeAttribute("data-looking");
    active.style.removeProperty(isOffice ? "--office-look-x" : "--gaze-x");
    active.style.removeProperty(isOffice ? "--office-look-y" : "--gaze-y");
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
    if (isOffice) {
      active.style.setProperty("--office-look-x", offset(pointerX, rect.left, rect.width, 4));
      active.style.setProperty("--office-look-y", offset(pointerY, rect.top, rect.height, 4));
    } else {
      active.style.setProperty("--gaze-x", offset(pointerX, rect.left, rect.width, Math.min(9, rect.width * .025)));
      active.style.setProperty("--gaze-y", offset(pointerY, rect.top, rect.height, Math.min(7, rect.height * .025)));
      active.setAttribute("data-looking", "");
    }
  }

  function move(event) {
    if (reduceMotion.matches || event.pointerType === "touch" || event.buttons) return clear();
    const office = event.target.closest?.("[data-office-gaze]");
    const target = office || event.target.closest?.("[data-gaze]");
    if (target !== active) clear();
    if (!target) return;
    active = target;
    isOffice = Boolean(office);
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
