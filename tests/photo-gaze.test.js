import test from "node:test";
import assert from "node:assert/strict";
import {installPhotoGaze} from "../dist/photo-gaze.js";

function fixture() {
  const root = new EventTarget(), view = new EventTarget(), preference = new EventTarget();
  let nextFrame;
  let requests = 0;
  root.defaultView = view;
  view.matchMedia = () => preference;
  view.requestAnimationFrame = callback => { requests++; nextFrame = callback; return 17; };
  view.cancelAnimationFrame = () => { nextFrame = undefined; };
  const values = new Map();
  const photo = {
    isConnected: true, contains: node => node === root,
    getBoundingClientRect: () => ({left: 10, top: 25, width: 400, height: 220}),
    style: {setProperty:(k,v)=>values.set(k,v), removeProperty:k=>values.delete(k)},
    setAttribute:k=>values.set(k, true), removeAttribute:k=>values.delete(k),
  };
  root.closest = selector => selector === "[data-gaze]" ? photo : null;
  const uninstall = installPhotoGaze(root);
  const fire = (name, options={}) => {
    const event = Object.assign(new Event(name, {cancelable:true}), options);
    root.dispatchEvent(event);
    return event;
  };
  return {root, view, preference, values, fire, requests:()=>requests,
    paint:()=>{const callback = nextFrame; nextFrame = null; callback?.();}, uninstall};
}

test("photo gaze follows mouse position without moving its link or interfering with selection", () => {
  const f = fixture();
  assert.equal(f.fire("pointermove", {pointerType:"mouse", clientX:410, clientY:25}).defaultPrevented, false);
  f.paint();
  assert.equal(f.values.get("--gaze-x"), "-9.00px");
  assert.equal(f.values.get("--gaze-y"), "5.50px");
  f.fire("pointerout", {relatedTarget:null});
  assert.equal(f.values.size, 0);
  f.uninstall();
});

test("touch, pointer drags, route changes and reduced motion leave the photo still", () => {
  const f = fixture();
  for (const options of [{pointerType:"touch"}, {pointerType:"mouse", buttons:1}]) {
    f.fire("pointermove", options); f.paint();
    assert.equal(f.values.size, 0);
  }
  function move() { f.fire("pointermove", {pointerType:"mouse", clientX:45, clientY:60}); f.paint(); }
  move();
  f.view.dispatchEvent(new Event("hashchange"));
  assert.equal(f.values.size, 0);
  move();
  f.preference.matches = true;
  f.preference.dispatchEvent(new Event("change"));
  move();
  assert.equal(f.values.size, 0);
  f.uninstall();
});

test("pointer updates inside one link share a frame and keep the photograph within its bounds", () => {
  const f = fixture();
  f.fire("pointermove", {pointerType:"mouse", clientX:40, clientY:35});
  f.fire("pointerout", {relatedTarget:f.root});
  assert.equal(f.fire("pointermove", {pointerType:"mouse", clientX:850, clientY:-40}).defaultPrevented, false);
  assert.equal(f.requests(), 1);
  f.paint();
  assert.deepEqual(Object.fromEntries(f.values), {"--gaze-x":"-9.00px", "--gaze-y":"5.50px", "data-looking":true});
  f.fire("pointerout", {relatedTarget:f.root});
  assert.equal(f.values.get("data-looking"), true);
  f.fire("pointerout", {relatedTarget:null});
  assert.equal(f.values.size, 0);
  f.uninstall();
});

test("photo gaze cancels pending frames and clears styles on input, navigation and teardown", () => {
  const f = fixture();
  const move = (options={}) => f.fire("pointermove", {pointerType:"mouse", clientX:60, clientY:80, ...options});
  for (const reset of [
    () => move({pointerType:"touch"}), () => move({buttons:1}),
    () => f.fire("pointerdown"), () => f.fire("pointercancel"),
    () => f.view.dispatchEvent(new Event("hashchange")), () => f.view.dispatchEvent(new Event("blur")),
  ]) {
    move(); f.paint();
    assert.equal(f.values.get("data-looking"), true);
    move(); reset(); f.paint();
    assert.equal(f.values.size, 0);
  }
  move(); f.paint();
  f.preference.matches = true;
  f.preference.dispatchEvent(new Event("change"));
  move(); f.paint();
  assert.equal(f.values.size, 0);
  f.preference.matches = false;
  move(); f.paint();
  f.uninstall();
  move(); f.paint();
  assert.equal(f.values.size, 0);
});
