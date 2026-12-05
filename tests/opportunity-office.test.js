import test from "node:test";
import assert from "node:assert/strict";
import {officeScene} from "../dist/opportunity-office.js";

const renderNote = event => `<article><a href="#/event/${event.id}">${event.id}</a></article>`;

test("one board shows every filtered opportunity once, preserving the supplied sort", () => {
  const events = Array.from({length: 24}, (_, i) => ({id: `event-${i + 1}`})).reverse();
  const board = officeScene(events, renderNote, false);
  assert.deepEqual([...board.matchAll(/href="#\/event\/([^"]+)"/g)].map(match => match[1]),
    events.map(event => event.id));
  assert.match(board, /24 fictional opportunities/);
  assert.doesNotMatch(board, /Previous|Next|data-board-turn|Bulletin board pages/);
});

test("the mounted calendar and map remain available for single and empty results", () => {
  for (const events of [[], [{id:"reading"}]]) {
    const board = officeScene(events, renderNote, true);
    assert.match(board, /aria-label="Opportunity bulletin board"[\s\S]*<nav class="board-tools"/);
    for (const view of ["calendar", "map"]) {
      assert.ok(board.includes(`href="#/explore/${view}" aria-label="Open the opportunity ${view}"`));
    }
    assert.doesNotMatch(board, />Calendar<|>Map<|office-desk/);
    assert.match(board, events.length ? /1 fictional opportunity</ : /No saved matches/);
  }
  assert.match(officeScene([], renderNote, false), /No matching opportunities/);
});
