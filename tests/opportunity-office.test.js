import test from "node:test";
import assert from "node:assert/strict";
import {boardPage, boardRoute, officeScene} from "../dist/opportunity-office.js";

const events = Array.from({length: 10}, (_, i) => ({id: "event-" + (i + 1)}));

test("bulletin board pages preserve the sorted, filtered records and expose every note once", () => {
  const ordered = [...events].reverse();
  const pages = [1, 2].map(page => boardPage(ordered, page));
  assert.deepEqual(pages.map(page => page.notes.length), [6, 4]);
  assert.deepEqual(pages.flatMap(page => page.notes), ordered);
  assert.equal(boardPage(ordered.slice(0, 7), "99").page, 2);
  assert.equal(boardPage(ordered, "bad").page, 1);
  assert.equal(boardRoute(2), "#/explore/board/2");
});

test("desk objects and board navigation remain accessible with partial and empty results", () => {
  const renderNote = e => `<a href="#/event/${e.id}">${e.id}</a>`;
  const last = officeScene(boardPage(events, 2), renderNote, false);
  assert.match(last, /7–10 of 10 fictional opportunities/);
  assert.match(last, /href="#\/explore" data-board-turn="-1"/);
  assert.doesNotMatch(last, /data-board-turn="1"/);
  const empty = officeScene(boardPage([], 4), renderNote, true);
  assert.match(empty, /No saved matches/);
  assert.match(empty, /href="#\/explore\/calendar"/);
  assert.match(empty, /href="#\/explore\/map"/);
  assert.doesNotMatch(empty, /aria-label="Bulletin board pages"/);
  assert.match(empty, /aria-label="Open the opportunity calendar"/);
  assert.match(empty, /aria-label="Open the opportunity map"/);
  assert.doesNotMatch(empty, />Calendar<|>Map</);
});
