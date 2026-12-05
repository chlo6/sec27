/** Track the pointer inside the selected photo, keeping the link and its caption still. */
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

  function draw() {
    frame = null;
    if (!active?.isConnected || reduceMotion.matches) return clear();
    const rect = active.getBoundingClientRect();
    if (!rect.width || !rect.height) return clear();
    // Pan the photograph under a fixed frame, following the user's line of sight.
    const axis = (value, start, size) => Math.max(-1, Math.min(1, 2 * (value - start) / size - 1));
    active.style.setProperty("--gaze-x", (-axis(pointerX, rect.left, rect.width) * Math.min(9, rect.width * .025)).toFixed(2) + "px");
    active.style.setProperty("--gaze-y", (-axis(pointerY, rect.top, rect.height) * Math.min(7, rect.height * .025)).toFixed(2) + "px");
    active.setAttribute("data-looking", "");
  }

  function move(event) {
    if (reduceMotion.matches || event.pointerType === "touch" || event.buttons) return clear();
    const photo = event.target.closest?.("[data-gaze]");
    if (photo !== active) clear();
    if (!photo) return;
    active = photo;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame === null) frame = view.requestAnimationFrame(draw);
  }

  function leave(event) {
    if (active && !active.contains(event.relatedTarget)) clear();
  }

  root.addEventListener("pointermove", move, {passive:true});
  root.addEventListener("pointerout", leave, {passive:true});
  view.addEventListener("hashchange", clear);
  view.addEventListener("blur", clear);
  reduceMotion.addEventListener("change", clear);
  return () => {
    clear();
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerout", leave);
    view.removeEventListener("hashchange", clear);
    view.removeEventListener("blur", clear);
    reduceMotion.removeEventListener("change", clear);
  };
}
