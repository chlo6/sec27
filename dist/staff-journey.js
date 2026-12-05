import { canManage, canReviewHour, verifiedHours } from "./domain.js";

const organizerStages = ["Plan shifts", "Review signups", "Take attendance", "Verify hours"];
const adminStages = ["Review concerns", "Review requests", "Check activity"];
const counselorStages = ["Review hours", "Track goals", "Share report"];

function countLabel(count, singular, plural = singular + "s") {
  return `${count} ${count === 1 ? singular : plural}`;
}

// Compare the saved local date/time strings directly, as the attendance rules do.
function scheduledShifts(state, user) {
  return state.events
    .filter(event => event.status === "active" && canManage(state, event, user))
    .flatMap(event => event.shifts.map(shift => ({
      event, shift, start: `${event.date}T${shift.start}`, end: `${event.date}T${shift.end}`
    })))
    .sort((a, b) => a.start.localeCompare(b.start));
}

function pendingSignups(state, scheduled) {
  const upcoming = scheduled.filter(({ start }) => start >= state.clock);
  return state.signups.filter(signup => signup.status === "pending" &&
    upcoming.some(({ event, shift }) => event.id === signup.eventId && shift.id === signup.shiftId));
}

function scheduleLabel({ event, shift }) {
  const day = new Date(`${event.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${day} · ${shift.start}–${shift.end} · ${shift.name}`;
}

function organizerJourney(state, user) {
  const base = { context: user.nonprofitName || "Your organization", stages: organizerStages };
  const scheduled = scheduledShifts(state, user);
  const inSession = scheduled.find(({ event, shift, start, end }) => start <= state.clock && state.clock <= end &&
    state.signups.some(signup => signup.eventId === event.id && signup.shiftId === shift.id && !signup.checkOut &&
      ((signup.status === "approved" && state.clock < end) || (signup.status === "attended" && signup.checkIn))));
  if (inSession) return {
    ...base, stage: 2, title: inSession.event.title, detail: scheduleLabel(inSession),
    description: "Open the roster to record arrivals and departures.",
    action: "Take attendance", href: `#/roster/${encodeURIComponent(inSession.event.id)}`
  };

  const requests = pendingSignups(state, scheduled);
  if (requests.length) {
    const request = requests[0];
    const event = state.events.find(event => event.id === request.eventId);
    const shift = event.shifts.find(shift => shift.id === request.shiftId);
    const volunteer = state.users.find(student => student.id === request.studentId)?.name || "A volunteer";
    return {
      ...base, stage: 1, title: event.title, detail: countLabel(requests.length, "signup request"),
      description: `${volunteer} requested a place on the ${shift.name} shift.`,
      action: "Review signups", href: "#/approvals"
    };
  }

  const hours = state.hours.filter(hour => hour.status === "pending" && canReviewHour(state, hour, user));
  if (hours.length) return {
    ...base, stage: 3, title: "Confirm volunteer hours", detail: countLabel(hours.length, "pending time card"),
    description: "Compare the submitted time with attendance before giving service credit.",
    action: "Review time cards", href: "#/approvals"
  };

  const next = scheduled.find(({ start }) => start >= state.clock);
  if (next) return {
    ...base, stage: 0, title: next.event.title, detail: scheduleLabel(next),
    description: "This is your next scheduled shift. Check the meeting place and volunteer instructions.",
    action: "Review shift", href: `#/event/${encodeURIComponent(next.event.id)}/${encodeURIComponent(next.shift.id)}`
  };
  return {
    ...base, stage: 0, title: "Plan your next volunteer shift", detail: "",
    description: "Choose a date and describe the work volunteers will do.",
    action: "Create event", href: "#/events/new"
  };
}

function adminJourney(state, user) {
  const base = { context: "Community oversight", stages: adminStages };
  const concerns = state.concerns.filter(concern => concern.status === "open");
  if (concerns.length) return {
    ...base, stage: 0, title: "Review a reported concern", detail: countLabel(concerns.length, "open concern"),
    description: "Read the report before deciding whether it can be resolved.",
    action: "Open concerns", href: "#/safety"
  };
  const applications = state.organizationApplications.filter(application => application.status === "pending");
  if (applications.length) return {
    ...base, stage: 1, title: "Review organization applications", detail: countLabel(applications.length, "pending application"),
    description: `${applications[0].name} is awaiting a decision.`,
    action: "Review applications", href: "#/approvals"
  };
  const absences = state.absences.filter(absence => absence.status === "pending");
  if (absences.length) return {
    ...base, stage: 1, title: "Review reported absences", detail: countLabel(absences.length, "pending review"),
    description: "Consider the attendance record and any student explanation.",
    action: "Review absences", href: "#/approvals"
  };
  const timeCards = state.hours.filter(hour => ["pending", "disputed"].includes(hour.status) && canReviewHour(state, hour, user));
  if (timeCards.length) return {
    ...base, stage: 1, title: "Review service hours", detail: countLabel(timeCards.length, "time card"),
    description: "Check the supporting record before approving or correcting the hours.",
    action: "Review time cards", href: "#/approvals"
  };
  const signups = pendingSignups(state, scheduledShifts(state, user));
  if (signups.length) return {
    ...base, stage: 1, title: "Review volunteer signups", detail: countLabel(signups.length, "signup request"),
    description: "Check the shift requirements and the volunteer’s eligibility.",
    action: "Review signups", href: "#/approvals"
  };
  return {
    ...base, stage: 2, title: "Review recent decisions", detail: "",
    description: "The activity log records changes to signups, attendance and hours.",
    action: "Open audit history", href: "#/activity"
  };
}

function counselorJourney(state, user) {
  const base = { context: user.school || "School service", stages: counselorStages };
  if (!user.school) return {
    ...base, stage: 0, title: "School assignment needed", detail: "Read-only access",
    description: "A school assignment connects this account to student records.", action: "Open help", href: "#/help"
  };
  const students = state.users.filter(student => student.role === "student" && student.school === user.school);
  const records = students.map(student => ({ student, hours: verifiedHours(state, student.id) }));
  const total = records.reduce((sum, record) => sum + record.hours, 0);
  if (!students.length || !total) return {
    ...base, stage: 0, title: "Your school’s service record", detail: "Read-only access",
    description: students.length ? "Verified service hours will appear after organizers review time cards." : "No students are assigned to this school yet.",
    action: "View student hours", href: "#/students"
  };

  const allReachedGoal = records.every(({ student, hours }) => student.requirementGoal > 0 && hours >= student.requirementGoal);
  const detail = `${countLabel(students.length, "student")} · ${countLabel(Number(total.toFixed(2)), "verified hour")}`;
  if (allReachedGoal) return {
    ...base, stage: 2, title: "Your students reached their service goals", detail,
    description: "Open the school report to export their verified service hours.", action: "Open school report", href: "#/reports"
  };
  return {
    ...base, stage: 1, title: "See how your students are progressing", detail,
    description: "Follow each student’s verified hours toward their school goal.", action: "View student progress", href: "#/students"
  };
}

export function staffJourney(state, user) {
  if (user.role === "organizer") return organizerJourney(state, user);
  if (user.role === "admin") return adminJourney(state, user);
  if (user.role === "counselor") return counselorJourney(state, user);
  throw new TypeError("A staff account is required.");
}
