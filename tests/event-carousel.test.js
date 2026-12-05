import test from 'node:test';
import assert from 'node:assert/strict';
import {DEMO_EVENTS} from '../dist/data.js';
import {upcomingEvents, eventCarousel, eventArt} from '../dist/event-carousel.js';

const CLOCK = '2026-10-10T08:00';

test('lists active events with a future shift, soonest first', () => {
  const events = structuredClone(DEMO_EVENTS);
  events.find(e => e.id === 'evt-math').status = 'canceled';
  const ids = upcomingEvents(events, CLOCK).map(i => i.event.id);
  assert.ok(!ids.includes('evt-math'));
  assert.equal(ids[0], 'evt-garden');
  const dates = upcomingEvents(events, CLOCK).map(i => i.event.date);
  assert.deepEqual(dates, [...dates].sort());
});

test('drops events whose shifts have all started', () => {
  const ids = upcomingEvents(DEMO_EVENTS, '2026-10-17T13:30').map(i => i.event.id);
  assert.ok(!ids.includes('evt-garden'));
});

test('renders each event once for assistive tech plus one hidden copy for the loop', () => {
  const html = eventCarousel(DEMO_EVENTS, CLOCK);
  const count = upcomingEvents(DEMO_EVENTS, CLOCK).length;
  assert.equal((html.match(/class="ec-card"/g) || []).length, count * 2);
  assert.equal((html.match(/aria-hidden="true" tabindex="-1"/g) || []).length, count);
  for (const e of DEMO_EVENTS) assert.ok(html.includes(`href="#/event/${e.id}"`));
  assert.match(html, /animation-duration:\d+s/);
  assert.match(html, /data-carousel-toggle/);
});

test('renders nothing when no events are upcoming', () => {
  assert.equal(eventCarousel(DEMO_EVENTS, '2027-01-01T00:00'), '');
});

test('every event, including community events, has its own illustration file', async () => {
  const {access} = await import('node:fs/promises');
  for (const e of [...DEMO_EVENTS, ...['creek','books','market','repair'].map(n => ({id: `evt-${n}`}))]) await access(new URL(`../dist/${eventArt(e)}`, import.meta.url));
});

test('student home page shows the carousel before the next-shift card', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../dist/portal.js', import.meta.url), 'utf8');
  const view = src.slice(src.indexOf('function dashboardView'));
  assert.ok(view.indexOf('eventCarousel(') > -1 && view.indexOf('eventCarousel(') < view.indexOf('journey-sheet'));
});
