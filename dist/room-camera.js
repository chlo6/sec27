const cameras = new WeakMap();
const fallbackFocus = { board: [.48, .31], desk: [.50, .77] };

function focalPoint(style, property, fallback) {
  const value = style.getPropertyValue(property).trim();
  const percent = Number.parseFloat(value);
  return value.endsWith("%") && Number.isFinite(percent)
    ? Math.min(1, Math.max(0, percent / 100)) : fallback;
}

/** Photograph the room before native navigation replaces it. The overlay has no controls. */
export function installRoomCamera(root = document) {
  if (cameras.has(root)) return cameras.get(root);
  const doc = root.ownerDocument || root;
  const view = doc.defaultView;
  const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
  let shot;
  let destination;
  let timeout;

  function clear() {
    view.clearTimeout(timeout);
    shot?.remove();
    shot = null;
    destination = null;
  }

  function enter(event) {
    clear();
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reduced.matches) return;
    const link = event.target.closest?.("a[data-room-target]");
    const scene = link?.closest(".volunteer-room-scene");
    const focus = fallbackFocus[link?.dataset.roomTarget];
    if (!scene || !focus || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const hash = link.getAttribute("href");
    if (!hash?.startsWith("#/") || hash === view.location.hash) return;
    const original = scene.querySelector("img[data-room-scenery], [data-room-scenery] img") || scene.querySelector("img");
    if (!original?.complete || !original.naturalWidth) return;
    const rect = original.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const linkStyle = view.getComputedStyle(link);
    const x = focalPoint(linkStyle, "--focus-x", focus[0]);
    const y = focalPoint(linkStyle, "--focus-y", focus[1]);
    const imageStyle = view.getComputedStyle(original);
    const image = doc.createElement("img");
    image.src = original.currentSrc || original.src;
    image.alt = "";
    image.style.left = rect.left + "px";
    image.style.top = rect.top + "px";
    image.style.width = rect.width + "px";
    image.style.height = rect.height + "px";
    image.style.objectFit = imageStyle.objectFit;
    image.style.objectPosition = imageStyle.objectPosition;
    image.style.borderRadius = view.getComputedStyle(scene).borderRadius;
    image.style.transformOrigin = `${x * 100}% ${y * 100}%`;

    shot = doc.createElement("div");
    shot.className = "room-camera-shot";
    shot.dataset.target = link.dataset.roomTarget;
    shot.inert = true;
    shot.setAttribute("aria-hidden", "true");
    shot.style.setProperty("--camera-pan-x", view.innerWidth / 2 - rect.left - x * rect.width + "px");
    shot.style.setProperty("--camera-pan-y", view.innerHeight / 2 - rect.top - y * rect.height + "px");
    shot.style.setProperty("--camera-zoom", Math.min(3.5, Math.max(2.15,
      view.innerWidth / rect.width * 1.35, view.innerHeight / rect.height)));
    shot.append(image);
    shot.addEventListener("animationend", event => {
      if (event.target === shot) clear();
    });
    destination = hash;
    doc.body.append(shot);
    const current = shot;
    view.requestAnimationFrame(() => {
      if (current === shot && view.location.hash !== destination) clear();
    });
    timeout = view.setTimeout(clear, 950);
  }

  function routeChanged() {
    if (shot && destination !== view.location.hash) clear();
  }
  root.addEventListener("click", enter);
  view.addEventListener("hashchange", routeChanged);
  view.addEventListener("pagehide", clear);
  reduced.addEventListener("change", clear);
  function teardown() {
    clear();
    root.removeEventListener("click", enter);
    view.removeEventListener("hashchange", routeChanged);
    view.removeEventListener("pagehide", clear);
    reduced.removeEventListener("change", clear);
    cameras.delete(root);
  }
  cameras.set(root, teardown);
  return teardown;
}
