import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {opportunityGallery, opportunityViewLinks} from "../dist/opportunity-gallery.js";

test("the gallery renders every matching opportunity in the supplied order without pagination", () => {
  const events = Array.from({length: 24}, (_, i) => ({
    id: "event-" + (i + 1),
    title: "Volunteer shift " + (i + 1),
    category: "Community Events"
  })).reverse();
  const gallery = opportunityGallery(events, false);
  const links = [...gallery.matchAll(/href="#\/event\/([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(links, events.map(event => event.id));
  assert.match(gallery, /24 fictional opportunities/);
  assert.match(gallery, /href="photo-credits\.html"/);
  assert.doesNotMatch(gallery, />\s*(Next|Previous)\s*</);
});

test("a gallery item links its real photo and its single escaped title to the brief", () => {
  const events = [
    {id: "evt-garden", title: "Community Garden Crew"},
    {id: "custom/1", title: "Library <Reading> & Mentoring Club for Bay Area High School Students", category: "Community Events"}
  ];
  const gallery = opportunityGallery(events, false);
  const items = [...gallery.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(match => match[1]);
  assert.equal(items.length, 2);
  const expected = [
    ["evt-garden", "garden.webp", events[0].title],
    ["custom%2F1", "community.webp", "Library &lt;Reading&gt; &amp; Mentoring Club for Bay Area High School Students"]
  ];
  for (const [index, [id, file, caption]] of expected.entries()) {
    const item = items[index];
    const link = item.match(/<a\b([^>]*)>([\s\S]*?)<\/a>/);
    assert.ok(link, "the opportunity is a link");
    assert.ok(link[1].includes('href="#/event/' + id + '"'));
    const photo = link[2].match(/<img\b[^>]*>/)?.[0];
    assert.ok(photo, "the photo is inside the link");
    const path = "assets/opportunities/originals/" + file;
    assert.ok(photo.includes('src="' + path + '"'));
    assert.match(photo, /\balt="[^"]+"/);
    const data = readFileSync(new URL("../dist/" + path, import.meta.url));
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    assert.ok(link[2].includes(caption));
    assert.equal(item.replace(/<[^>]*>/g, "").trim(), caption);
  }
});

test("saved and ordinary empty searches explain their result and single matches use singular copy", () => {
  assert.match(opportunityGallery([], true), /No saved matches/);
  assert.match(opportunityGallery([], false), /No matching opportunities/);
  assert.match(opportunityGallery([{id: "evt-garden", title: "Garden"}], false), /1 fictional opportunity</);
});

test("each Opportunities view provides the same three text links with the current view selected", () => {
  const views = [
    {key:"grid", label:"Gallery", href:"#/explore"},
    {key:"calendar", label:"Calendar", href:"#/explore/calendar"},
    {key:"map", label:"Map", href:"#/explore/map"}
  ];
  for (const current of views) {
    const nav = opportunityViewLinks(current.key);
    const links = [...nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    assert.equal(links.length, views.length);
    for (const view of views) {
      const link = links.find(([,attributes]) => attributes.includes('href="' + view.href + '"'));
      assert.ok(link);
      assert.equal(link[2].replace(/<[^>]*>/g, "").trim(), view.label);
      assert.equal(link[1].includes('aria-current="page"'), view.key === current.key);
    }
  }
});
