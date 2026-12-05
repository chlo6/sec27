import test from "node:test";
import assert from "node:assert/strict";
import {installRoomCamera} from "../dist/room-camera.js";

function fixture(target = "board") {
  const view = new EventTarget();
  const motion = new EventTarget();
  const frames = [];
  view.location = {hash: "#/explore"};
  view.innerWidth = 800;
  view.innerHeight = 600;
  view.setTimeout = setTimeout;
  view.clearTimeout = clearTimeout;
  view.matchMedia = () => motion;
  view.requestAnimationFrame = callback => frames.push(callback);
  view.getComputedStyle = element => element.style || {getPropertyValue: () => ""};
  const picture = {
    complete: true, naturalWidth: 750, currentSrc: "/volunteer-center.webp",
    getBoundingClientRect: () => ({left: 20, top: 72, width: 750, height: 400}),
    style: {objectFit: "cover", objectPosition: "50% 72%"},
  };
  const scene = {querySelector: () => picture, style: {borderRadius: "8px"}};
  const href = target === "board" ? "#/explore/board" : "#/explore/calendar";
  const link = {dataset: {roomTarget: target}, closest: () => scene, hasAttribute: () => false, getAttribute: () => href};
  const doc = new EventTarget();
  doc.defaultView = view;
  doc.body = {append: shot => {doc.overlay = shot;}};
  doc.createElement = () => Object.assign(new EventTarget(), {
    dataset: {}, style: {setProperty(name, value) {this[name] = value;}},
    setAttribute(name, value) {this[name] = value;}, append(child) {this.child = child;},
    remove() {if (this === doc.overlay) doc.overlay = null;},
  });
  doc.closest = () => link;
  const teardown = installRoomCamera(doc);
  const click = (properties = {}) => {
    const event = Object.assign(new Event("click", {cancelable: true}), {button: 0}, properties);
    doc.dispatchEvent(event);
    return event;
  };
  return {doc, view, motion, click, frames, picture, teardown, href};
}

test("each room hotspot animates its own focal point and does not intercept the link", () => {
  for (const [target, origin] of [["board", "48% 31%"], ["desk", "50% 77%"]]) {
    const f = fixture(target);
    assert.equal(f.click().defaultPrevented, false);
    const overlay = f.doc.overlay;
    assert.equal(overlay.child.src, f.picture.currentSrc);
    assert.equal(overlay.child.style.transformOrigin, origin);
    assert.equal(overlay.child.style.objectPosition, f.picture.style.objectPosition);
    assert.equal(overlay.inert, true);
    assert.equal(overlay["aria-hidden"], "true");
    f.view.location.hash = f.href;
    f.frames.shift()();
    assert.equal(f.doc.overlay, overlay);
    f.view.location.hash = "#/explore";
    f.view.dispatchEvent(new Event("hashchange"));
    assert.equal(f.doc.overlay, null);
    f.teardown();
  }
});

test("reduced motion, modified clicks, missing images, and same-view activations skip the overlay", () => {
  const f = fixture();
  f.motion.matches = true;
  f.click();
  assert.ok(!f.doc.overlay);
  f.motion.matches = false;
  f.click({ctrlKey: true});
  assert.ok(!f.doc.overlay);
  f.picture.complete = false;
  f.click();
  assert.ok(!f.doc.overlay);
  f.picture.complete = true;
  f.view.location.hash = f.href;
  f.click();
  assert.ok(!f.doc.overlay);
  f.teardown();
});

test("an interrupted navigation or a changed motion preference clears the camera", () => {
  const f = fixture();
  f.click();
  f.frames.shift()();
  assert.equal(f.doc.overlay, null);
  f.click();
  f.motion.dispatchEvent(new Event("change"));
  assert.equal(f.doc.overlay, null);
  f.teardown();
  f.click();
  assert.equal(f.doc.overlay, null);
});
