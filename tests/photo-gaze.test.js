import test from "node:test";
import assert from "node:assert/strict";
import {installPhotoGaze} from "../dist/photo-gaze.js";

function fixture() {
  const root = new EventTarget(), view = new EventTarget(), preference = new EventTarget();
  let nextFrame;
  root.defaultView = view;
  view.matchMedia = () => preference;
  view.requestAnimationFrame = callback => { nextFrame = callback; return 17; };
  view.cancelAnimationFrame = () => { nextFrame = undefined; };
  const values = new Map();
  const photo = {
    isConnected: true, contains: node => node === root,
    getBoundingClientRect: () => ({left: 10, top: 25, width: 400, height: 220}),
    style: {setProperty:(k,v)=>values.set(k,v), removeProperty:k=>values.delete(k)},
    setAttribute:k=>values.set(k, true), removeAttribute:k=>values.delete(k),
  };
  root.closest = () => photo;
  const uninstall = installPhotoGaze(root);
  const fire = (name, options={}) => {
    const event = Object.assign(new Event(name, {cancelable:true}), options);
    root.dispatchEvent(event);
    return event;
  };
  return {view, preference, photo, values, fire, paint:()=>nextFrame?.(), uninstall};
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
