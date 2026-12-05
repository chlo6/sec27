import test from "node:test";
import assert from "node:assert/strict";
import { seedState } from "../dist/state.js";
import { act, eligibility } from "../dist/domain.js";
import { studentJourney } from "../dist/student-journey.js";

const maya = state => state.users.find(user => user.id === "stu-1");
const setup = "#/event/evt-garden/sh-garden-setup";

test("the student's journey follows the same shift through readiness, check-in, checkout and verification", () => {
  const state = seedState();
  const scene = () => studentJourney(state, maya(state));
  const change = (role, request) => {
    state.role = role;
    const result = act(state, request);
    assert.equal(result.ok, true, result.message);
  };

  assert.equal(scene().href, setup);
  assert.equal(scene().context, "Confirmed shift");
  assert.equal(scene().action, "View shift details");
  assert.match(scene().detail, /Sat, Oct 17.*PT · /);
  change("student", { type: "ready", signupId: "sg-1" });
  assert.equal(scene().context, "Ready for your shift");
  assert.equal(scene().stage, 2);
  state.clock = "2026-10-17T08:00";
  assert.equal(scene().action, "Open check-in");
  change("organizer", { type: "check-in", signupId: "sg-1" });
  assert.equal(scene().context, "Checked in");
  state.clock = "2026-10-17T10:00";
  assert.equal(scene().context, "Checkout needed");
  change("organizer", { type: "check-out", signupId: "sg-1" });
  assert.equal(scene().context, "Hours under review");
  assert.equal(scene().href, "#/hours");
  const timeCard = state.hours.find(hour => hour.signupId === "sg-1");
  change("organizer", { type: "verify-hour", hourId: timeCard.id });
  assert.equal(scene().title, "2 hours verified");
  assert.equal(scene().stage, 3);
  assert.match(scene().href, /^#\/event\//);

  state.clock = "2026-10-18T08:00";
  assert.equal(scene().context, "Signup requested");
  assert.equal(scene().href, "#/event/evt-math/sh-math");
});

test("offers take priority over future shifts, but live attendance takes priority over offers", () => {
  const state = seedState();
  const offer = state.signups.find(r => r.id === "sg-2");
  offer.status = "offered";
  assert.equal(studentJourney(state, maya(state)).context, "Waitlist offer");
  state.clock = "2026-10-17T09:59";
  assert.equal(studentJourney(state, maya(state)).action, "Open check-in");
  state.clock = "2026-10-17T10:00";
  assert.equal(studentJourney(state, maya(state)).href, "#/event/evt-math/sh-math");
  offer.status = "waitlist";
  assert.equal(studentJourney(state, maya(state)).context, "On the waitlist");
});

test("first-time students see one published need with an available eligible shift; rendering never changes records", () => {
  const state = seedState();
  state.signups = state.signups.filter(r => r.studentId !== "stu-1");
  state.hours = state.hours.filter(h => h.studentId !== "stu-1");
  const student = maya(state);
  const before = JSON.stringify(state);
  const scene = studentJourney(state, student);
  assert.equal(scene.context, "A community need");
  const [, , eventId, shiftId] = scene.href.split("/");
  const event = state.events.find(e => e.id === eventId);
  const shift = event.shifts.find(sh => sh.id === shiftId);
  assert.equal(eligibility(state, event, shift, student), "");
  assert.ok(shift.capacity > shift.filled);
  assert.ok(state.stories.some(story => story.status === "published" && story.eventIds.includes(eventId)));
  assert.equal(JSON.stringify(state), before);

  state.stories.forEach(story => { story.status = "hidden"; });
  assert.equal(studentJourney(state, student).href, "#/explore");
});

test("other students' signups, canceled events and expired requests never become the next step", () => {
  const state = seedState();
  const jordan = state.users.find(u => u.id === "stu-2");
  assert.equal(studentJourney(state, jordan).href, "#/event/evt-garden/sh-garden-main");
  state.events.find(e => e.id === "evt-garden").status = "canceled";
  state.clock = "2026-11-30T09:00";
  assert.equal(studentJourney(state, jordan).title, "5 hours verified");
  assert.equal(studentJourney(state, jordan).href, "#/explore");
});
