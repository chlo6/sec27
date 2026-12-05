import test from "node:test";
import assert from "node:assert/strict";
import {installPhotoGaze} from "../dist/photo-gaze.js";

function fixture(hasOffice = false) {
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
  const officeValues = new Map();
  const office = {
    ...photo, style: {setProperty:(k,v)=>officeValues.set(k,v), removeProperty:k=>officeValues.delete(k)},
  };
  root.closest = selector => selector === "[data-office-gaze]" ? (hasOffice ? office : null) : photo;
  const uninstall = installPhotoGaze(root);
  const fire = (name, options={}) => {
    const event = Object.assign(new Event(name, {cancelable:true}), options);
    root.dispatchEvent(event);
    return event;
  };
  return {root, view, preference, photo, values, office, officeValues, fire, requests:()=>requests,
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

test("crossing notes keeps a single office gaze frame, with bounded motion and clickable images", () => {
  const f = fixture(true);
  f.fire("pointermove", {pointerType:"mouse", clientX:40, clientY:35});
  f.fire("pointerout", {relatedTarget:f.root});
  assert.equal(f.fire("pointermove", {pointerType:"mouse", clientX:850, clientY:-40}).defaultPrevented, false);
  assert.equal(f.requests(), 1);
  f.paint();
  assert.deepEqual(Object.fromEntries(f.officeValues), {"--office-look-x":"-4.00px", "--office-look-y":"4.00px"});
  assert.equal(f.values.size, 0);
  f.fire("pointerout", {relatedTarget:f.root});
  assert.equal(f.officeValues.size, 2);
  f.fire("pointerout", {relatedTarget:null});
  assert.equal(f.officeValues.size, 0);
  f.uninstall();
});

test("office gaze clears pending and painted motion when input, route or motion settings change", () => {
  const f = fixture(true);
  const move = (options={}) => f.fire("pointermove", {pointerType:"mouse", clientX:60, clientY:80, ...options});
  for (const reset of [
    () => move({pointerType:"touch"}), () => move({buttons:1}),
    () => f.fire("pointerdown"), () => f.fire("pointercancel"),
    () => f.view.dispatchEvent(new Event("hashchange")), () => f.view.dispatchEvent(new Event("blur")),
  ]) {
    move(); f.paint();
    assert.equal(f.officeValues.size, 2);
    move(); reset(); f.paint();
    assert.equal(f.officeValues.size, 0);
  }
  move(); f.paint();
  f.preference.matches = true;
  f.preference.dispatchEvent(new Event("change"));
  move(); f.paint();
  assert.equal(f.officeValues.size, 0);
  f.preference.matches = false;
  move(); f.paint();
  f.uninstall();
  move(); f.paint();
  assert.equal(f.officeValues.size, 0);
});
