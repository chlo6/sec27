import { recommendations } from "./domain.js";
import { wasReady } from "./game.js";
import { publishedStoriesByEvent } from "./community.js?v=14";

const stages = Object.freeze(["Choose a shift", "Prepare", "Volunteer", "Verify hours"]);
const displayDay = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const displayTime = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

function shiftStep({ event, shift }, stage, context, description, action) {
  // The app stores Pacific wall times. Format their components without converting to the browser's zone.
  const day = displayDay.format(new Date(event.date + "T12:00:00Z"));
  const time = value => displayTime.format(new Date(event.date + "T" + value + ":00Z"));
  return {
    context, title: event.title, description, action, stages, stage,
    detail: `${shift.name} · ${day} · ${time(shift.start)}–${time(shift.end)} PT`,
    href: `#/event/${event.id}/${shift.id}`,
  };
}

function personalShifts(state, student) {
  const result = [];
  for (const registration of state.signups) {
    if (registration.studentId !== student.id) continue;
    const event = state.events.find(item => item.id === registration.eventId);
    const shift = event?.shifts.find(item => item.id === registration.shiftId);
    if (event?.status !== "active" || !shift) continue;
    result.push({
      registration, event, shift,
      start: `${event.date}T${shift.start}`,
      end: `${event.date}T${shift.end}`,
    });
  }
  return result.sort((a, b) => a.start.localeCompare(b.start));
}

function nextRegistration(state, student, latestHour) {
  const shifts = personalShifts(state, student);
  const during = item => item.start <= state.clock && state.clock < item.end;
  const checkedIn = shifts.find(item => during(item) && item.registration.checkIn && !item.registration.checkOut);
  if (checkedIn) {
    return shiftStep(checkedIn, 2, "Checked in", "When you finish, ask the organizer to check you out so your time can be reviewed.", "View shift details");
  }
  const live = shifts.find(item => during(item) && item.registration.status === "approved" && !item.registration.checkIn);
  if (live) {
    return shiftStep(live, 2, "Your shift is underway", "Ask the organizer for the six-digit code when you arrive.", "Open check-in");
  }
  const awaitingCheckout = shifts.findLast(item =>
    item.event.date === state.clock.slice(0, 10) && item.start <= state.clock && item.registration.status === "attended" && item.registration.checkIn && !item.registration.checkOut);
  if (awaitingCheckout) {
    return shiftStep(awaitingCheckout, 2, "Checkout needed", "Ask the organizer to review your checkout before your hours can be verified.", "View attendance");
  }
  const upcoming = shifts.filter(item => item.start >= state.clock);
  const offer = upcoming.find(item => item.registration.status === "offered");
  if (offer) {
    return shiftStep(offer, 0, "Waitlist offer", "A place opened on your shift. Review the offer and decide whether to take it.", "Review your offer");
  }
  // Follow today's checked-out shift through review, even if a later request is pending.
  if (latestHour?.date === state.clock.slice(0, 10) && shifts.some(item =>
    latestHour.signupId === item.registration.id && item.registration.checkOut)) return null;

  const approved = upcoming.find(item => item.registration.status === "approved");
  if (approved) {
    if (wasReady(state, approved.registration)) {
      return shiftStep(approved, 2, "Ready for your shift", "You’ve reviewed the details. Check in with the organizer when you arrive.", "View arrival details");
    }
    return shiftStep(approved, 1, "Your next shift", approved.event.description, "Prepare for your shift");
  }
  const waiting = upcoming.find(item => ["pending", "waitlist"].includes(item.registration.status));
  if (waiting?.registration.status === "pending") {
    return shiftStep(waiting, 0, "Signup requested", `${waiting.event.organization} will review your request. Your spot is still pending.`, "View your request");
  }
  if (waiting) {
    return shiftStep(waiting, 0, "On the waitlist", "If a place opens, you’ll receive an offer to accept.", "View waitlist status");
  }
  return null;
}

export function studentJourney(state, student) {
  const latest = state.hours
    .filter(hour => hour.studentId === student.id && hour.date <= state.clock.slice(0, 10))
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))[0];
  const registration = nextRegistration(state, student, latest);
  if (registration) return registration;

  if (latest && ["pending", "rejected", "disputed"].includes(latest.status)) {
    const pending = latest.status === "pending";
    const context = { pending: "Hours under review", rejected: "Time card declined", disputed: "Time card disputed" }[latest.status];
    return {
      context, title: latest.title, detail: latest.organization,
      description: pending
        ? `Your ${hourAmount(latest.hours)} will count toward your goal after verification.`
        : "Open your time card to see its review status.",
      action: "View time cards", href: "#/hours", stages, stage: 3,
    };
  }

  const stories = publishedStoriesByEvent(state.stories);
  const match = recommendations(state, student).find(item =>
    !item.blocked && !item.full && stories.has(item.event.id));
  if (match) {
    const story = stories.get(match.event.id)[0];
    const completed = latest?.status === "verified";
    const step = shiftStep(match, completed ? 3 : 0, completed ? "Hours verified" : "A community need",
      story.summary, "Explore this shift");
    step.title = completed ? `${hourAmount(latest.hours)} verified` : story.title;
    step.detail = `${match.event.title} · ${step.detail}`;
    if (completed) step.description = `${latest.title} is in your service record. ${story.summary}`;
    return step;
  }

  const verified = latest?.status === "verified";
  return {
    context: verified ? "Hours verified" : "Your first shift",
    title: verified ? `${hourAmount(latest.hours)} verified` : "Find a shift that fits",
    description: verified ? `${latest.title} is in your service record.` : "Start with a cause and a time that work for you.",
    detail: "", action: "Explore opportunities", href: "#/explore", stages, stage: verified ? 3 : 0,
  };
}

function hourAmount(hours) {
  return `${Number(hours)} ${Number(hours) === 1 ? "hour" : "hours"}`;
}
