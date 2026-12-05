import test from "node:test";
import assert from "node:assert/strict";
import { seedState } from "../dist/state.js";
import { staffJourney } from "../dist/staff-journey.js";

const role = (state, name) => state.users.find(user => user.role === name);

test("organizers see their own signup, then the active shift on the saved clock", () => {
  const state = seedState(), organizer = role(state, "organizer");
  const first = staffJourney(state, organizer);
  assert.equal(first.href, "#/approvals");
  assert.equal(first.detail, "1 signup request");
  assert.match(first.description, /Jordan Patel/);
  const event = state.events.find(event => event.id === "evt-garden");
  const shift = event.shifts.find(shift => shift.id === "sh-garden-setup");
  state.clock = `${event.date}T${shift.start}`;
  const current = staffJourney(state, organizer);
  assert.equal(current.href, "#/roster/evt-garden");
  assert.equal(current.stage, 2);
  assert.match(current.detail, /Setup/);
  state.signups.find(signup => signup.shiftId === shift.id).status = "withdrawn";
  assert.notEqual(staffJourney(state, organizer).stage, 2);
});

test("organizers skip canceled and expired signups and time cards owned by other staff", () => {
  const state = seedState(), organizer = role(state, "organizer");
  const event = state.events.find(event => event.id === "evt-garden");
  event.status = "canceled";
  state.hours = [{ orgId: organizer.id, status: "pending" }, { orgId: "someone-else", status: "pending" }];
  assert.equal(staffJourney(state, organizer).detail, "1 pending time card");
  event.status = "active";
  state.hours[0].status = "verified";
  state.clock = "2026-10-18T08:00";
  const planned = staffJourney(state, organizer);
  assert.equal(planned.stage, 0);
  assert.match(planned.href, /^#\/event\//);
  state.clock = "2027-01-01T08:00";
  assert.equal(staffJourney(state, organizer).href, "#/events/new");
});

test("admin follows open reports, applications, pending appeals and disputed time cards", () => {
  const state = seedState(), admin = role(state, "admin");
  assert.equal(staffJourney(state, admin).href, "#/safety");
  state.concerns[0].status = "resolved";
  assert.equal(staffJourney(state, admin).action, "Review applications");
  state.organizationApplications.forEach(application => application.status = "approved");
  state.absences = [{ status: "pending" }];
  assert.equal(staffJourney(state, admin).action, "Review absences");
  state.absences[0].status = "excused";
  state.hours = [{ status: "disputed" }];
  assert.equal(staffJourney(state, admin).action, "Review time cards");
  state.hours = [];
  state.clock = "2027-01-01T08:00";
  assert.equal(staffJourney(state, admin).href, "#/activity");
});

test("school journey uses only that school's students and verified service", () => {
  const state = seedState(), counselor = role(state, "counselor");
  const [student, other] = state.users.filter(user => user.role === "student");
  counselor.school = student.school = "Sample High";
  other.school = "Other High";
  student.requirementGoal = 10;
  state.hours = [{ studentId: student.id, hours: 7.5, status: "verified" }, { studentId: student.id, hours: 4, status: "pending" },
    { studentId: other.id, hours: 80, status: "verified" }];
  const progress = staffJourney(state, counselor);
  assert.equal(progress.detail, "1 student · 7.5 verified hours");
  assert.equal(progress.href, "#/students");
  state.hours[0].hours = 10;
  assert.equal(staffJourney(state, counselor).href, "#/reports");
  counselor.school = "";
  assert.equal(staffJourney(state, counselor).href, "#/help");
});
