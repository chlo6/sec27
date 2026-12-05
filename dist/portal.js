import { studentJourney } from "./student-journey.js?v=1";
import { staffJourney } from "./staff-journey.js?v=1";
import { CATEGORIES, DEMO_TODAY, ROLE_LABELS } from "./data.js";
import { STORAGE_KEY, INITIAL_CLOCK, seedState, loadState, persistState } from "./state.js?v=9";
import { act, eligibility, canManage, canReviewHour, recommendations, verifiedHours, reportData, studentCSV, hoursCSV, reportCSV, calendarFile } from "./domain.js";
import { publishedStoriesByEvent, storiesView, commonNav } from "./community.js?v=14";
import { evaluateGame, reputationPoints } from "./game.js";
import { progressView, leaderboardView, progressSnapshot, studentShiftTools, codePanel, assessmentPanel, absencePanel, rulesPanel } from "./game-ui.js?v=13";
import { installAssistant } from "./assistant.js?v=3";
import { opportunityCalendarView } from "./opportunity-calendar.js?v=3";
import { PUBLIC_CALENDAR_URL } from "./opportunity-feed.js";
import { TEST_ACCOUNTS, DEMO_PASSWORD, authenticate, loadSession, startSession, endSession } from "./local-session.js?v=1";
import { installPhotoGaze } from "./photo-gaze.js?v=2";
import { boardPage, boardRoute, officeScene } from "./opportunity-office.js?v=1";
import { installOpportunitySwipes } from "./opportunity-swipe.js?v=1";
import { eventArtName, eventCarousel, installEventCarousel } from "./event-carousel.js?v=2";

const app = document.querySelector("#app");
const dialog = document.querySelector("#app-dialog");
const dialogContent = document.querySelector("#dialog-content");
const toastRegion = document.querySelector(".toast-region");

const clone = (value) => JSON.parse(JSON.stringify(value));
const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
const esc = (value = "") => String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const formatDate = (date) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T12:00:00`));
const formatShortDate = (date) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
const formatTime = (time) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(`2026-01-01T${time}:00`));
const durationHours = (start, end) => (toMinutes(end) - toMinutes(start)) / 60;
const toMinutes = (time) => Number(time.split(":")[0]) * 60 + Number(time.split(":")[1]);
const monthName = (date) => new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(`${date}T12:00:00`)).toUpperCase();
const dayNumber = (date) => new Date(`${date}T12:00:00`).getDate();

let state = loadState();
evaluateGame(state);
const defaultOpportunityFilters = { search: "", savedOnly: false, category: "all", location: "all", availability: "all", dateRange: "all", sort: "relevance" };
let ui = { ...defaultOpportunityFilters, calendarMonth: "2026-10", rosterEvent: "", studentGrade: "all", notificationFilter: "all" };
let pendingConfirm = null;
let session = loadSession(state.users);
function applySession() {
  session = loadSession(state.users);
  if (!session) return null;
  state.role = session.role;
  state.activeUser[session.role] = session.userId;
  return session;
}

function saveState() {
  applySession();
  evaluateGame(state);
  persistState(state);
  document.body.classList.toggle("dark", Boolean(state.settings.dark));
}

function currentUser() {
  return state.users.find((user) => user.id === state.activeUser[state.role]) || state.users.find((user) => user.role === state.role);
}
function studentUser() { return state.users.find((user) => user.id === state.activeUser.student); }
function savedOpportunities() { return state.savedOpportunitiesByUser[currentUser().id] ?? []; }
function getUser(id) { return state.users.find((user) => user.id === id); }
function getEvent(id) { return state.events.find((event) => event.id === id); }
function getShift(event, shiftId) { return event?.shifts.find((shift) => shift.id === shiftId); }
function ownEvents() { const user = currentUser(); return state.events.filter((event) => state.role === "admin" || event.orgId === user.id); }
function verifiedHoursFor(studentId) { return verifiedHours(state,studentId); }
function openSpots(event) { return event.shifts.reduce((sum, shift) => sum + Math.max(shift.capacity - shift.filled, 0), 0); }
function futureShifts(event) { return event.shifts.filter(shift=>`${event.date}T${shift.start}`>=state.clock); }
function futureOpenSpots(event) { return futureShifts(event).reduce((sum,shift)=>sum+Math.max(shift.capacity-shift.filled,0),0); }
function totalCapacity(event) { return event.shifts.reduce((sum, shift) => sum + shift.capacity, 0); }
function totalFilled(event) { return event.shifts.reduce((sum, shift) => sum + shift.filled, 0); }
function unreadCount(role = state.role) { return state.notifications.filter((item) => item.role === role && (!item.userId||item.userId===currentUser().id) && !item.read).length; }

const NAV = {
  student: [
    ["MAIN", "dashboard", "⌂", "Dashboard"], ["MAIN", "calendar", "□", "My calendar"],
    ["MY SERVICE", "progress", "✦", "Progress"], ["MY SERVICE", "leaderboard", "◇", "School leaderboard"], ["MY SERVICE", "hours", "◷", "Hours & time cards"], ["MY SERVICE", "portfolio", "◇", "Portfolio & badges"], ["MY SERVICE", "notifications", "♢", "Notifications"],
    ["ACCOUNT", "profile", "○", "Profile & availability"], ["ACCOUNT", "help", "?", "Help center"],
  ],
  organizer: [
    ["MAIN", "dashboard", "⌂", "Dashboard"], ["MAIN", "events", "□", "Events & shifts"], ["MAIN", "approvals", "✓", "Approvals"],
    ["VOLUNTEERS", "roster", "≡", "Check-in & roster"], ["VOLUNTEERS", "communications", "✦", "Announcements"], ["VOLUNTEERS", "reports", "↗", "Impact reports"],
    ["ACCOUNT", "notifications", "♢", "Notifications"], ["ACCOUNT", "profile", "○", "Organization profile"], ["ACCOUNT", "help", "?", "Help center"],
  ],
  admin: [
    ["MAIN", "dashboard", "⌂", "Dashboard"], ["MAIN", "stories", "✦", "Community stories"], ["MAIN", "events", "□", "All events"], ["MAIN", "roster", "≡", "Attendance"], ["MAIN", "communications", "✦", "Announcements"], ["MAIN", "approvals", "✓", "Approvals & organizations"], ["MAIN", "people", "○", "People & access"],
    ["OVERSIGHT", "safety", "!", "Safety & concerns"], ["OVERSIGHT", "reports", "↗", "Platform analytics"], ["OVERSIGHT", "activity", "≡", "Audit history"],
    ["ACCOUNT", "notifications", "♢", "Notifications"], ["ACCOUNT", "help", "?", "Help center"],
  ],
  counselor: [
    ["MAIN", "dashboard", "⌂", "Dashboard"], ["MAIN", "students", "○", "Student hours"], ["MAIN", "reports", "↗", "School reports"],
    ["ACCOUNT", "notifications", "♢", "Notifications"], ["ACCOUNT", "help", "?", "Help center"],
  ],
};

function routeInfo() {
  const clean = (location.hash || "#/dashboard").replace(/^#\/?/, "");
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] === "community") return { route: "explore" };
  return { route: parts[0] || "dashboard", id: parts[1], subId: parts[2] };
}

function navMarkup(route) {
  let lastSection = "";
  return NAV[state.role].filter(([, key]) => key !== "dashboard").map(([section, key, icon, label]) => {
    const heading = section !== lastSection ? `<span class="nav-section-label">${section}</span>` : "";
    lastSection = section;
    const badge = key === "notifications" && unreadCount() ? `<span class="nav-badge">${unreadCount()}</span>` : "";
    return `${heading}<a href="#/${key}" class="${route === key ? "active" : ""}" ${route===key?'aria-current="page"':""}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}${badge}</a>`;
  }).join("");
}

function shell(content, route) {
  const user = currentUser();
  const menu = `<details class="portal-menu service-menu">
    <summary>Menu <span aria-hidden="true">⌄</span></summary>
    <div class="service-menu-panel">
      <div class="account-identity"><strong>${esc(user.name)}</strong><span>${esc(ROLE_LABELS[user.role])}</span></div>
      <nav aria-label="Portal navigation">${navMarkup(route)}<a href="#/about">About CivicShift</a></nav>
      <div class="service-menu-tools">
        <button type="button" data-assistant-open>Demo assistant</button>
        <button type="button" data-action="toggle-dark">${state.settings.dark ? "Light" : "Dark"} mode</button>
        <button type="button" data-action="sign-out">Sign out</button>
      </div>
    </div></details>`;
  return `${commonNav(user.role, route, menu)}<div class="app-shell notebook-shell"><div class="app-main">
    <main class="workspace" id="workspace" tabindex="-1" ${route === "explore" ? "data-opportunity-swipe" : ""}>${content}</main>
  </div></div>`;
}

function pageHead(title, copy = "", actions = "") {
  return `<div class="page-head"><div><h1>${title}</h1>${copy ? `<p>${copy}</p>` : ""}</div>${actions ? `<div class="page-actions">${actions}</div>` : ""}</div>`;
}
function metric(label, value, foot, accent = "var(--blue-soft)") {
  return `<article class="card metric-card" style="--accent:${accent}"><span class="metric-label">${label}</span><strong class="metric-value">${value}</strong>${foot ? `<span class="metric-foot">${foot}</span>` : ""}</article>`;
}
function statusPill(status) { return `<span class="status status-${esc(status.toLowerCase().replaceAll(" ", "-"))}">${esc(status)}</span>`; }
function emptyState(title, copy, icon = "⌕") { return `<div class="empty"><div><span aria-hidden="true">${icon}</span><h3>${esc(title)}</h3>${copy ? `<p>${esc(copy)}</p>` : ""}</div></div>`; }
function dateBox(date) { return `<span class="date-box"><strong>${dayNumber(date)}</strong><small>${monthName(date)}</small></span>`; }
function tagsMarkup(tags = []) { return `<div class="tag-row">${tags.map((tag) => `<span class="tag ${tag.includes("Ending") ? "tag-coral" : ""}">${esc(tag)}</span>`).join("")}</div>`; }

const opportunityPhotoSubjects = {
  garden: "Volunteers planting seedlings in a raised garden bed",
  math: "A tutor and student working with a ruler on graph paper",
  pantry: "Two volunteers packing boxes of groceries",
  tech: "A volunteer showing an older adult how to use a phone",
  shelter: "A volunteer tying a fabric toy beside a rescue dog",
  wellness: "A volunteer reviewing a printed resource beside a laptop",
  creek: "Volunteers collecting litter along a creek bank",
  books: "A reading buddy and child sharing a picture book",
  market: "A volunteer handing a bag of produce to a neighbor",
  repair: "A volunteer and visitor looking at a laptop together",
  community: "Clipboards, pens, and lanyards at a volunteer check-in station",
};

function opportunityPhoto(event) {
  return `assets/opportunities/${eventArtName(event, "community")}.webp`;
}
function opportunityPhotoAlt(event) {
  return opportunityPhotoSubjects[eventArtName(event, "community")] || "Community volunteering";
}

function eventCard(event) {
  const saved = savedOpportunities().includes(event.id);
  const spots = futureOpenSpots(event);
  return `<article class="office-note">
    <a class="office-note-open" data-gaze href="#/event/${encodeURIComponent(event.id)}" aria-label="Open brief for ${esc(event.title)}">
      <span class="office-note-print"><img src="${opportunityPhoto(event)}" alt="${esc(opportunityPhotoAlt(event))}" width="720" height="480" decoding="async" draggable="false"></span>
      <div class="office-note-copy">
        <h2>${esc(event.title)}</h2>
        <time datetime="${esc(event.date)}" title="${esc(formatDate(event.date))}">${formatShortDate(event.date)}</time>
        <span class="office-note-spots">${spots ? `${spots} ${spots === 1 ? "opening" : "openings"}` : "Waitlist"}</span>
      </div>
    </a>
    <button class="office-note-save" type="button" data-action="save-event" data-event="${esc(event.id)}"
      aria-label="${saved ? "Unsave" : "Save"} ${esc(event.title)}" aria-pressed="${saved}">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21"><path d="M6.5 4.5h11v15l-5.5-3.8-5.5 3.8z"/></svg>
    </button>
  </article>`;
}

function recommendedEvents(student, limit = 3) {
  const seen=new Set();
  return recommendations(state,student).filter(item => !item.blocked && !seen.has(item.event.id) && seen.add(item.event.id)).slice(0,limit);
}

function dashboardView() {
  const user = currentUser();
  const step = user.role === "student" ? studentJourney(state, user) : staffJourney(state, user);
  const overview = {
    student: ["My schedule and progress", studentOverview],
    organizer: ["Organization overview", organizerOverview],
    admin: ["Platform overview", adminOverview],
    counselor: ["School overview", counselorOverview]
  }[user.role];
  const name = user.name.startsWith("Dr. ") ? user.name : user.name.split(" ")[0];
  const stages = step.stages.map((label, i) => {
    const current = i === step.stage;
    return `<li data-state="${current ? "current" : user.role === "student" && i < step.stage ? "done" : "later"}" ${current ? 'aria-current="step"' : ""}>
      <span class="journey-node" aria-hidden="true"></span><span class="journey-label">${esc(label)}</span></li>`;
  }).join("");
  return `<div class="journey-page">
    <header class="journey-greeting"><h1>Welcome, ${esc(name)}.</h1></header>
    ${user.role === "student" ? eventCarousel(state.events, state.clock) : ""}
    <section class="journey-sheet" aria-labelledby="next-step-title">
      <div class="journey-copy">
        <p class="journey-context">${esc(step.context)}</p>
        <h2 id="next-step-title">${esc(step.title)}</h2>
        <p class="journey-description">${esc(step.description)}</p>
        <p class="journey-detail">${esc(step.detail)}</p>
        <a class="button button-primary journey-action" href="${esc(step.href)}">${esc(step.action)} <span aria-hidden="true">→</span></a>
      </div>
      <aside class="journey-path" aria-label="Your workflow"><ol class="journey-stages">${stages}</ol></aside>
    </section>
    <details class="journey-secondary"><summary>${overview[0]}</summary><div class="journey-secondary-content">${overview[1]()}</div></details>
  </div>`;
}

function studentOverview() {
  const student = currentUser();
  const upcoming = state.signups.filter((signup) => signup.studentId === student.id && ["approved","pending","waitlist","offered"].includes(signup.status))
    .map((signup) => ({ ...signup, event: getEvent(signup.eventId) }))
    .filter((item) => item.event?.status === "active" && item.event.date >= state.clock.slice(0,10))
    .sort((a,b) => a.event.date.localeCompare(b.event.date));
  const verified = verifiedHoursFor(student.id);
  const progress = Math.min(verified / student.requirementGoal * 100, 100);
  return `<div class="page-actions"><a class="button button-light" href="#/hours">Log hours</a></div>
    <section class="grid grid-4" aria-label="Service summary">
      <article class="card metric-card"><span class="metric-label">Verified hours</span><strong class="metric-value">${Number(verified.toFixed(2))} <small>/ ${student.requirementGoal}</small></strong>
        <div class="progress" role="progressbar" aria-label="${esc(student.requirementName)}" aria-valuemin="0" aria-valuemax="${student.requirementGoal}" aria-valuenow="${Math.min(verified,student.requirementGoal)}"><span style="width:${progress}%"></span></div></article>
      ${metric("Reputation points", reputationPoints(state,student.id), '<a href="#/progress">Point history →</a>', "var(--yellow-soft)")}
      ${metric("Approved shifts", upcoming.filter(item => item.status === "approved").length, "", "var(--blue-soft)")}
      ${metric("Pending requests", upcoming.filter(item => item.status === "pending").length, "", "var(--yellow-soft)")}
    </section>
    <article class="card" style="margin-top:17px"><div class="card-head"><h2>My shifts</h2><a class="button button-link" href="#/calendar">Calendar →</a></div>
      ${upcoming.length ? `<div class="list">${upcoming.slice(0,4).map(item => {
        const shift = getShift(item.event,item.shiftId);
        return `<div class="list-row">${dateBox(item.event.date)}<div class="list-copy"><a href="#/event/${item.event.id}"><strong>${esc(item.event.title)}</strong></a>
          <span>${esc(shift.name)} · ${formatTime(shift.start)}–${formatTime(shift.end)} · ${esc(item.event.location)}</span></div><div class="list-side">${statusPill(item.status)}</div></div>`;
      }).join("")}</div>` : '<p>No upcoming shifts.</p>'}</article>
    <section class="game-progress-layout">${progressSnapshot(state,student.id)}</section>`;
}

function organizerOverview() {
  const events = ownEvents().filter((event) => event.status === "active");
  const eventIds = new Set(events.map((event) => event.id));
  const pending = state.signups.filter((signup) => eventIds.has(signup.eventId) && signup.status === "pending");
  const pendingHours = state.hours.filter(entry => entry.status === "pending" && canReviewHour(state,entry)).length;
  const volunteers = new Set(state.signups.filter((signup) => eventIds.has(signup.eventId)).map((signup) => signup.studentId)).size;
  return `<div class="page-actions"><a class="button button-light" href="#/events/new">Create event</a><a class="button button-light" href="#/communications">Send update</a></div>
    <section class="grid grid-4">${metric("Active events", events.length, "","var(--blue-soft)")}${metric("Registered volunteers", volunteers, "","var(--mint-soft)")}${metric("Open spots", events.reduce((sum,event)=>sum+openSpots(event),0), "","var(--coral-soft)")}${metric("Time cards to review", pendingHours, "","var(--yellow-soft)")}</section>
    <section class="grid grid-3" style="margin-top:17px">
      <article class="card span-2"><div class="card-head"><div><h2>Shift capacity</h2></div><a class="button button-link" href="#/events">Manage events</a></div><div class="list">${events.map((event)=>{const filled=totalFilled(event),capacity=totalCapacity(event),percent=Math.round(filled/capacity*100);return `<div class="list-row">${dateBox(event.date)}<div class="list-copy"><strong>${esc(event.title)}</strong><span>${filled} / ${capacity} filled</span><div class="progress" style="margin-top:7px"><span style="width:${percent}%"></span></div></div><div class="list-side"><strong>${openSpots(event)} open</strong></div></div>`}).join("")}</div></article>
      <article class="card"><div class="card-head"><div><h2>Review &amp; check-in</h2></div></div><div class="quick-actions"><a class="qa" href="#/approvals"><span aria-hidden="true">✓</span><strong>Signup requests (${pending.length})</strong></a><a class="qa" href="#/approvals"><span aria-hidden="true">◷</span><strong>Review time cards</strong></a><a class="qa" href="#/roster"><span aria-hidden="true">≡</span><strong>Attendance roster</strong></a></div></article>
      <article class="card span-2"><div class="card-head"><div><h2>Verified hours by month</h2></div><a class="button button-link" href="#/reports">View report</a></div>${barChart([5,6,7,8,9,10].map(m=>state.hours.filter(h=>h.status==="verified"&&canReviewHour(state,h)&&Number(h.date.slice(5,7))===m).reduce((n,h)=>n+Number(h.hours),0)),["May","Jun","Jul","Aug","Sep","Oct"])}</article>
      <article class="card"><div class="card-head"><div><h2>Recent activity</h2></div></div><div class="timeline">${state.activity.slice(0,4).map((item)=>`<div class="timeline-item"><span class="timeline-dot">✓</span><div class="timeline-copy"><strong>${esc(item.action)}</strong><span>${esc(item.subject)}<br>${esc(item.actor)} · ${esc(item.time)}</span></div></div>`).join("")}</div></article>
    </section>`;
}

function adminOverview() {
  const students = state.users.filter((user)=>user.role==="student");
  return `
    <section class="grid grid-4">${metric("Students",students.length,"","var(--blue-soft)")}${metric("Verified organizations",state.users.filter((u)=>u.role==="organizer"&&u.verified).length,"","var(--mint-soft)")}${metric("Open concerns",state.concerns.filter((c)=>c.status==="open").length,"","var(--coral-soft)")}${metric("Verified hours",reportData(state).total.toFixed(2),"","var(--yellow-soft)")}</section>
    <section class="grid grid-3" style="margin-top:17px"><article class="card span-2"><div class="card-head"><div><h2>Verified hours by organization</h2></div><a class="button button-link" href="#/reports">View report</a></div>${barChart(state.users.filter(u=>u.role==="organizer").map(u=>state.hours.filter(h=>h.status==="verified"&&h.orgId===u.id).reduce((n,h)=>n+Number(h.hours),0)),state.users.filter(u=>u.role==="organizer").map(u=>u.nonprofitName))}</article><article class="card"><div class="card-head"><div><h2>Review queue</h2></div></div><div class="quick-actions"><a class="qa" href="#/approvals"><span aria-hidden="true">◎</span><strong>Applications (${state.organizationApplications.filter((item)=>item.status==="pending").length})</strong></a><a class="qa" href="#/safety"><span aria-hidden="true">!</span><strong>Review concerns</strong></a><a class="qa" href="#/people"><span aria-hidden="true">○</span><strong>Review access</strong></a></div></article><article class="card span-3"><div class="card-head"><div><h2>Recent activity</h2></div><a class="button button-link" href="#/activity">Audit history</a></div>${activityTable(state.activity.slice(0,4))}</article></section>`;
}

function counselorOverview() {
  const students = state.users.filter((user)=>user.role==="student" && user.school===currentUser().school);
  const total = students.reduce((sum,student)=>sum+verifiedHoursFor(student.id),0);
  const onTrack = students.filter((student)=>verifiedHoursFor(student.id)/student.requirementGoal>=.7).length;
  return `<div class="page-actions"><button class="button button-light" data-action="export-students">Export verified hours</button></div>
    <section class="grid grid-4">${metric("Students",students.length,"","var(--blue-soft)")}${metric("Verified hours",total.toFixed(2),"","var(--mint-soft)")}${metric("At least 70% of goal",onTrack,"","var(--yellow-soft)")}${metric("Below 70% of goal",students.length-onTrack,"","var(--coral-soft)")}</section>
    <section class="grid grid-3" style="margin-top:17px"><article class="card span-2"><div class="card-head"><div><h2>Student progress</h2></div><a class="button button-link" href="#/students">All students</a></div>${studentTable(students)}</article><article class="card"><div class="card-head"><div><h2>Verified hours by grade</h2></div></div>${barChart([9,10,11,12].map(g=>students.filter(u=>u.grade===g).reduce((n,u)=>n+verifiedHoursFor(u.id),0)),["Grade 9","Grade 10","Grade 11","Grade 12"])}</article></section>`;
}

function barChart(values, labels) {
  const max = Math.max(1,...values);
  return `<div class="chart" aria-label="Bar chart">${values.map((value,index)=>`<div class="bar-wrap"><strong>${value}</strong><div class="bar" aria-hidden="true" style="height:${value/max*100}%;min-height:0"></div><span>${esc(labels[index])}</span></div>`).join("")}</div>`;
}

function photoNavigation(view) {
  const destinations = [
    ["grid", "Bulletin board", boardRoute(ui.boardPage || 1), "community", "Return to the opportunity bulletin board"],
    ["calendar", "Calendar", "#/explore/calendar", "calendar", "Open the opportunity calendar"],
    ["map", "Map", "#/explore/map", "map", "Open the opportunity map"],
  ];
  return `<nav class="photo-navigation" aria-label="Explore by image">
    ${destinations.filter(([key]) => key !== view).map(([, label, href, photo, action]) => `<figure>
      <a href="${href}" data-gaze aria-label="${action}">
        <img src="assets/opportunities/${photo}.webp" alt="" width="260" height="150" draggable="false">
      </a><figcaption>${label}</figcaption></figure>`).join("")}
  </nav>`;
}

function resetBoardPage() {
  ui.boardPage = 1;
  if (routeInfo().route === "explore" && routeInfo().id === "board") history.replaceState(null, "", boardRoute(1));
}

function exploreView() {
  const {id,subId}=routeInfo();
  const view=["calendar","map"].includes(id)?id:"grid";
  const filterCount = [ui.category, ui.location, ui.availability, ui.dateRange].filter(value => value !== "all").length;
  const student = studentUser();
  const saved = new Set(savedOpportunities());
  let events = state.events.filter((event)=>event.status==="active" && futureShifts(event).length>0);
  if (ui.savedOnly) events = events.filter(event => saved.has(event.id));
  if (ui.search) {
    const needle = ui.search.toLowerCase();
    const stories = publishedStoriesByEvent(state.stories);
    events = events.filter(event => [
      event.title, event.organization, event.description, event.category, event.location,
      ...event.requiredSkills, ...event.tags,
      ...event.shifts.flatMap(shift => [shift.name, shift.role]),
      ...(stories.get(event.id) ?? []).flatMap(story => [story.title, story.summary, story.locality, story.cause, story.publisher]),
    ].join(" ").toLowerCase().includes(needle));
  }
  if (ui.category!=="all") events=events.filter((event)=>event.category===ui.category);
  if (ui.location!=="all") events=events.filter((event)=>ui.location==="virtual"?/virtual|hybrid/i.test(event.locationType):event.locationType.toLowerCase().includes(ui.location));
  if (ui.dateRange==="week") { const until=new Date(`${state.clock.slice(0,10)}T12:00:00`);until.setDate(until.getDate()+7);const end=`${until.getFullYear()}-${String(until.getMonth()+1).padStart(2,"0")}-${String(until.getDate()).padStart(2,"0")}`;events=events.filter(e=>e.date>state.clock.slice(0,10)&&e.date<=end); }
  if (ui.availability==="open") events=events.filter((event)=>futureOpenSpots(event)>0);
  if (ui.availability==="match") { const eligibleIds=new Set(recommendations(state,student).filter(item=>!item.blocked).map(item=>item.event.id));events=events.filter(event=>eligibleIds.has(event.id)); }
  const calendarFilters={openOnly:ui.availability==="open",allowedShiftIds:ui.availability==="match"?new Set(recommendations(state,student).filter(item=>!item.blocked).map(item=>`${item.event.id}/${item.shift.id}`)):undefined};
  if (ui.sort==="newest") events.sort((a,b)=>(b.createdDate||"").localeCompare(a.createdDate||"")||a.date.localeCompare(b.date));
  if (ui.sort==="date") events.sort((a,b)=>a.date.localeCompare(b.date));
  if (ui.sort==="spots") events.sort((a,b)=>futureOpenSpots(b)-futureOpenSpots(a));
  if (ui.sort==="relevance") { const scoreMap=new Map(recommendedEvents(student,99).map((item)=>[item.event.id,item.score])); events.sort((a,b)=>(scoreMap.get(b.id)||0)-(scoreMap.get(a.id)||0)); }
  const board = view === "grid" ? boardPage(events, id === "board" ? subId : 1) : null;
  if (board) {
    ui.boardPage = board.page;
    if (id === "board" && subId && subId !== String(board.page)) history.replaceState(null, "", boardRoute(board.page));
  }
  ui.lastExplore = location.hash || "#/explore";
  const savedToggle = `<button class="button button-light" type="button" data-action="filter-saved-opportunities" aria-pressed="${ui.savedOnly}">Saved only</button>`;
  const heading = {grid: "Opportunities", calendar: "Opportunity calendar", map: "Opportunity map"}[view];
  const description = {grid: "Select a note for the volunteer brief.", calendar: "Choose a shift to see the volunteer brief.", map: "Explore shifts by location, including online opportunities."}[view];
  return `<div class="opportunity-workspace" data-opportunity-view="${view}">
    <header class="opportunity-workspace-head"><div><h1>${heading}</h1><p>${description}</p></div>${board ? "" : photoNavigation(view)}</header>
    <section class="opportunity-controls" aria-label="Search and filter opportunities">
    <div class="opportunity-search" role="search" aria-label="Opportunities"><label class="sr-only" for="search">Search opportunities</label>
      <input type="search" form="opportunity-filters" id="search" name="search" value="${esc(ui.search)}" placeholder="Search opportunities">
      <button type="submit" form="opportunity-filters" class="button button-primary">Search</button></div>
    <details class="opportunity-filter-panel"${filterCount || ui.sort !== "relevance" ? " open" : ""}>
      <summary>Filters & sort${filterCount ? ` (${filterCount})` : ""}</summary>
      <form id="opportunity-filters" class="filter-bar" data-form="filters"><div class="field"><label for="category">Category</label><select id="category" name="category"><option value="all">All categories</option>${CATEGORIES.map((category)=>`<option ${ui.category===category?"selected":""}>${esc(category)}</option>`).join("")}</select></div><div class="field"><label for="location">Location</label><select id="location" name="location"><option value="all">Any location</option><option value="in person" ${ui.location==="in person"?"selected":""}>In person</option><option value="virtual" ${ui.location==="virtual"?"selected":""}>Virtual / hybrid</option></select></div><div class="field"><label for="availability">Shifts</label><select id="availability" name="availability"><option value="all">All shifts</option><option value="open" ${ui.availability==="open"?"selected":""}>Open shifts only</option><option value="match" ${ui.availability==="match"?"selected":""}>Matches my profile</option></select></div><div class="field"><label for="date-range">When</label><select id="date-range" name="dateRange"><option value="all">All upcoming dates</option><option value="week" ${ui.dateRange==="week"?"selected":""}>Next seven days</option></select></div><div class="field"><label for="sort">Sort</label><select id="sort" name="sort"><option value="relevance" ${ui.sort==="relevance"?"selected":""}>Relevance</option><option value="newest" ${ui.sort==="newest"?"selected":""}>Newly posted</option><option value="date" ${ui.sort==="date"?"selected":""}>Date</option><option value="spots" ${ui.sort==="spots"?"selected":""}>Most open spots</option></select></div><button class="button button-primary" type="submit">Apply</button></form></details>
    ${board ? savedToggle : ""}</section>
    ${board ? officeScene(board, eventCard, ui.savedOnly) : `<section class="photo-results" aria-label="Opportunity results">
      <div class="card-head"><h2>${events.length} fictional ${events.length === 1 ? "opportunity" : "opportunities"}${view === "calendar" ? " across all dates" : ""}</h2>${savedToggle}</div>
      ${view === "calendar" ? opportunityCalendarView(events,state.clock,subId,calendarFilters) : mapView(events,calendarFilters)}
    </section>`}</div>`;
}

function mapView(events, {openOnly = false, allowedShiftIds} = {}) {
  if (!events.length) return emptyState("No matching locations", "Change your filters.");
  const plotted = new Map();
  const pinByEvent = new Map();
  for (const event of events) {
    if (event.locationType?.toLowerCase() === "virtual") continue;
    const x = event.lat, y = event.lng;
    if (![x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) continue;
    const key = `${x},${y}`;
    if (!plotted.has(key)) plotted.set(key, {x, y, number: plotted.size + 1, events: []});
    const pin = plotted.get(key);
    pin.events.push(event);
    pinByEvent.set(event.id, pin.number);
  }
  const eventHref = event => `#/event/${esc(encodeURIComponent(event.id))}`;
  const entry = event => {
    const number = pinByEvent.get(event.id);
    const shift = futureShifts(event)
      .filter(shift => (!openOnly || shift.capacity > shift.filled) &&
        (!allowedShiftIds || allowedShiftIds.has(`${event.id}/${shift.id}`)))
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    const spots = shift ? Math.max(0, shift.capacity - shift.filled) : 0;
    const date = esc(formatShortDate(event.date));
    return `<li class="map-directory-entry">
      <a class="map-directory-photo" data-gaze href="${eventHref(event)}" aria-label="Open brief for ${esc(event.title)}"><img src="${esc(opportunityPhoto(event))}" alt="" loading="lazy" width="64" height="64">
        ${number ? `<span class="map-key-mark" aria-label="Map pin ${number}">${number}</span>` : ""}</a>
      <span class="map-entry-copy"><strong>${esc(event.title)}</strong><small>${esc(event.location)} · ${esc(event.locationType)}</small>
        <small>${date}${shift ? ` · ${esc(formatTime(shift.start))} · ${spots ? `${spots} ${spots === 1 ? "spot" : "spots"} left` : "Waitlist"}` : ""}</small></span></li>`;
  };
  const pins = [...plotted.values()].map(({x, y, number, events: group}) => {
    const target = `map-pin-${number}`;
    const marker = group.length === 1
      ? `<a class="location-marker" href="${eventHref(group[0])}" aria-label="Pin ${number}, ${esc(group[0].title)}" title="${esc(group[0].title)}">${number}</a>`
      : `<button class="location-marker" type="button" popovertarget="${target}" aria-label="Pin ${number}, choose from ${group.length} opportunities" title="${group.length} opportunities">${number}</button>
        <div class="map-cluster-list" id="${target}" popover="auto" data-opportunity-swipe-ignore aria-labelledby="${target}-title">
          <header><h3 id="${target}-title">Opportunities at pin ${number}</h3><button type="button" class="map-close" popovertarget="${target}" popovertargetaction="hide" aria-label="Close pin details">×</button></header>
          <ul>${group.map(entry).join("")}</ul></div>`;
    return `<div class="location-pin" style="left:clamp(24px,${x}%,calc(100% - 24px));top:clamp(24px,${y}%,calc(100% - 24px))">${marker}</div>`;
  }).join("");
  const online = events.filter(event => event.locationType?.toLowerCase() === "virtual");
  const local = events.filter(event => event.locationType?.toLowerCase() !== "virtual");
  return `<section class="opportunity-map-view" aria-label="Map of opportunities">
    ${pins ? `<div class="location-map" role="group" aria-label="Opportunity locations">
      <p class="map-caption">Fictional locations · approximate positions</p>${pins}</div>` : ""}
    <div class="map-directory">
      ${local.length ? `<section><h2>Location guide</h2><ul>${local.map(entry).join("")}</ul></section>` : ""}
      ${online.length ? `<section><h2>Online opportunities</h2><ul>${online.map(entry).join("")}</ul></section>` : ""}
    </div></section>`;
}

function eventDetailView(eventId) {
  const event=getEvent(eventId);
  if (!event) return `${pageHead("Opportunity unavailable")}<a class="button button-primary" href="#/explore">Opportunities →</a>`;
  const student=studentUser();
  const match=recommendations(state,student).find(item=>item.event.id===event.id);
  const messages=state.messages.filter((message)=>message.eventId===event.id);
  const saved = savedOpportunities().includes(event.id);
  const stories = publishedStoriesByEvent(state.stories).get(event.id) ?? [];
  const canManage=(state.role==="organizer"&&event.orgId===currentUser().id)||state.role==="admin";
  const consentRequired = !student.birthDate || `${Number(student.birthDate.slice(0,4)) + 18}${student.birthDate.slice(4)}` > event.date;
  return `<div class="opportunity-brief"><button class="brief-back" type="button" data-action="back-to-opportunities"><span aria-hidden="true">←</span> Back to browsing</button>
    ${pageHead(esc(event.title), `${esc(event.organization)} · ${event.verifiedOrganizer?"Verified nonprofit":"Verification pending"} · Fictional`, `<button class="button button-light" data-action="save-event" data-event="${event.id}" aria-pressed="${saved}">${saved?"♥ Saved":"♡ Save"}</button>${canManage?`<a class="button button-primary" href="#/events/edit/${event.id}">Edit event</a>`:""}`)}
    <div class="detail-layout"><div class="grid">
      <article class="card detail-hero photo-brief-lede"><img class="brief-photo" src="${opportunityPhoto(event)}" alt="${esc(opportunityPhotoAlt(event))}" width="640" height="400"><div><h2>Volunteer brief</h2><p class="detail-lede">${esc(event.description)}</p></div><div class="info-strip">
        <div class="info-item"><span>Date</span><strong>${formatDate(event.date)}</strong></div>
        <div class="info-item"><span>Location</span><strong>${esc(event.location)} · ${esc(event.locationType)}</strong></div>
        <div class="info-item"><span>Eligibility</span><strong>Grade ${event.minGrade}+${event.requiredSkills.length?` · ${esc(event.requiredSkills.join(", "))}`:""}</strong></div></div></article>
      <article class="card"><h2>What you’ll do</h2><ul class="feature-list">${event.responsibilities.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>
        <div class="grid grid-2"><div><span class="field-label">Bring</span><p>${esc(event.whatToBring)}</p></div><div><span class="field-label">Getting there</span><p>${esc(event.address)}<br>${esc(event.parking)}</p></div>
        <div><span class="field-label">Languages</span><p>${esc((event.languages||["English"]).join(", "))}</p></div></div></article>
      <article class="card"><div class="card-head"><h2>Shifts</h2>${event.status!=="active"?statusPill(event.status):""}</div>
        ${event.shifts.map(shift=>shiftMarkup(event,shift)).join("")}
        ${state.role==="student" && match?.reasons.length?`<details class="faq"><summary>Why this matches</summary><ul>${match.reasons.map(reason=>`<li>${esc(reason)}</li>`).join("")}</ul></details>`:""}</article>
      ${stories.map(story => `<article class="card"><div class="card-head"><div><h2>${esc(story.title)}</h2><p>${esc(story.publisher)} · ${esc(story.locality)} · Fictional community story</p></div></div><p>${esc(story.summary)}</p></article>`).join("")}
      <article class="card"><h2>Public Q&A</h2><div class="list">${messages.map(message=>`<div class="list-row"><span class="mini-avatar" aria-hidden="true">${esc(message.author.split(" ").map(part=>part[0]).join("").slice(0,2))}</span><div class="list-copy"><strong>${esc(message.author)} · ${esc(message.authorRole)}</strong><span>${esc(message.body)}</span></div><div class="list-side">${esc(message.time)}</div></div>`).join("")}</div>
        ${state.role!=="counselor"?`<form class="form-grid" style="margin-top:15px" data-form="message"><input type="hidden" name="eventId" value="${event.id}"><div class="field"><label for="message-body">Your question</label><input id="message-body" name="body" required maxlength="240"></div><div style="align-self:end"><button class="button button-primary" type="submit">Post publicly</button></div></form>`:""}</article>
    </div><aside class="card sticky-card"><h2>Registration</h2>
      ${state.role==="student" && consentRequired?`<div class="alert ${student.guardianConsent?"alert-success":"alert-warning"}"><span aria-hidden="true">${student.guardianConsent?"✓":"!"}</span><div><strong>Guardian consent ${student.guardianConsent?"on file":"required"}</strong><p>${student.guardianConsent?"Demo status.":'<a href="#/profile">Set demo consent in your profile.</a>'}</p></div></div>`:""}
      <details class="faq"><summary>Registration rules</summary><p>Under 18s need guardian consent. Shifts must meet grade and skill requirements and fit your calendar. When someone cancels, the next eligible volunteer gets an offer to accept.</p><p>For approved attendance, only admins and the event organizer can see emergency contacts.</p></details>
      <button class="button button-danger" type="button" data-action="report-concern" data-event="${event.id}" style="width:100%">Report a concern</button></aside></div></div>`;
}

function shiftBriefView(eventId, shiftId) {
  const event = getEvent(eventId);
  const shift = getShift(event, shiftId);
  if (!shift || event.status !== "active") {
    return `${pageHead("This shift is unavailable")}<a class="button button-primary" href="#/dashboard">Back to dashboard</a>`;
  }
  const user = currentUser();
  const registration = state.signups.find(item => item.studentId === user.id && item.eventId === eventId &&
    item.shiftId === shiftId && !["withdrawn", "rejected", "canceled", "no-show"].includes(item.status));
  const block = !registration && eligibility(state, event, shift, user);
  const pendingIssue = registration?.status === "pending" ? eligibility(state, event, shift, user, registration.id) : "";
  return `<section class="shift-brief">
    <a class="journey-back" href="#/dashboard">← My dashboard</a>
    <header><p class="journey-context">${esc(event.organization)} · Fictional shift</p>
      <h1>${esc(event.title)}</h1><p>${esc(registration ? event.parking || event.description : event.description)}</p></header>
    <article class="card">
      <dl class="shift-brief-facts">
        <div><dt>When</dt><dd>${formatDate(event.date)} · Pacific time</dd></div>
        <div><dt>Where</dt><dd>${esc(event.address || event.location)}</dd></div>
        <div><dt>Bring</dt><dd>${esc(event.whatToBring || "No supplies listed")}</dd></div>
        <div><dt>Requirements</dt><dd>Grade ${esc(event.minGrade)}+${event.requiredSkills.length ? " · " + esc(event.requiredSkills.join(", ")) : ""}</dd></div>
      </dl>
      ${pendingIssue ? `<p>${esc(pendingIssue)} <a href="#/profile">Review your profile</a></p>` : ""}
      ${block ? `<p>${esc(block)}</p><a href="#/profile">View profile</a>` : shiftMarkup(event, shift, true)}
    </article>
    <details class="journey-secondary"><summary>More about this shift</summary>
      <div class="journey-secondary-content"><ul>${event.responsibilities.map(item => `<li>${esc(item)}</li>`).join("")}</ul>
        <p>${esc(registration ? event.description : event.parking || "")}</p><a href="#/event/${esc(event.id)}">Full event details and Q&amp;A →</a></div></details>
  </section>`;
}

function shiftMarkup(event,shift, focused = false) {
  const student=studentUser();
  const signup=state.signups.find(item=>item.eventId===event.id&&item.shiftId===shift.id&&item.studentId===student.id&&!['withdrawn','rejected','canceled','no-show'].includes(item.status));
  const spots=Math.max(shift.capacity-shift.filled,0);
  let action=`<span class="tag">${shift.filled}/${shift.capacity} filled</span>`;
  if(state.role==="student") {
    if(signup) action=`${statusPill(signup.status)}${signup.status==="offered"?`<button class="button button-primary" data-action="accept-offer" data-signup="${signup.id}">Accept offer</button>`:""}${!focused && ["approved","pending","waitlist","offered"].includes(signup.status)?`<button class="button button-danger button-small" data-action="withdraw" data-signup="${signup.id}">Withdraw</button>`:""}`;
    if (focused && signup?.status === "offered") {
      action += `<button class="button button-light button-small" type="button" data-action="withdraw" data-signup="${esc(signup.id)}">Decline offer</button>`;
    }
    if (!signup) action=`<button class="button button-primary button-small" data-action="signup-shift" data-event="${event.id}" data-shift="${shift.id}" ${event.status!=="active"?"disabled":""}>${spots ? (event.approvalMode === "automatic" ? "Sign up" : "Request shift") : "Join waitlist"}</button>`;
  }
  return `<div class="shift-card"><div><h3>${esc(shift.name)} · ${esc(shift.role)}</h3><p>${formatTime(shift.start)}–${formatTime(shift.end)} · ${durationHours(shift.start,shift.end)} hours${focused && signup ? "" : ` · <strong>${spots} ${spots === 1 ? "opening" : "openings"}</strong>`}</p></div><div class="shift-actions">${action}</div></div>${state.role==="student"?studentShiftTools(state,signup,event):""}`;
}

function calendarView() {
  const student=studentUser();
  const signups=state.signups.filter((signup)=>signup.studentId===student.id&&["approved","pending"].includes(signup.status));
  const eventsByDate={}; signups.forEach((signup)=>{const event=getEvent(signup.eventId); if(event)(eventsByDate[event.date]??=[]).push({event,signup});});
  const first=new Date(`${ui.calendarMonth}-01T12:00:00`); const startPad=first.getDay(); const days=[]; const monthTitle=first.toLocaleDateString("en-US",{month:"long",year:"numeric"}); const dayCount=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  for(let i=0;i<startPad;i++)days.push(`<div aria-hidden="true"></div>`);
  for(let day=1;day<=dayCount;day++){const date=`${ui.calendarMonth}-${String(day).padStart(2,"0")}`;const unavailable=state.unavailableDates.includes(date);const items=eventsByDate[date]||[];days.push(`<div class="${unavailable?"calendar-unavailable":""}"><button class="button-link day-number" data-action="toggle-availability" data-date="${date}" aria-label="${unavailable?"Mark available":"Mark unavailable"} ${esc(monthTitle)} ${day}">${day}</button>${items.map(({event,signup})=>`<a class="calendar-event ${signup.status==="pending"?"conflict":""}" href="#/event/${event.id}" aria-label="${esc(event.title)} · ${esc(signup.status)}"><span aria-hidden="true">${signup.status==="pending"?"◷":"✓"}</span> ${esc(event.title)}</a>`).join("")}</div>`);}
  return `${pageHead("Calendar & availability", "Select a date to mark it available or unavailable.",`<button class="button button-light" data-action="download-ics">Download calendar (.ics)</button><button class="button button-primary" data-action="google-calendar">Add next shift to Google Calendar</button>`)}
    <div class="calendar-layout"><article class="card calendar"><div class="calendar-head"><div class="calendar-month"><button class="icon-button" data-action="calendar-month" data-delta="-1" aria-label="Previous month">←</button><h2>${esc(monthTitle)}</h2><button class="icon-button" data-action="calendar-month" data-delta="1" aria-label="Next month">→</button></div><div class="tag-row"><span class="tag">✓ Approved</span><span class="tag tag-coral">◷ Pending</span></div></div><div class="calendar-grid">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map((day)=>`<div class="weekday">${day}</div>`).join("")}${days.join("")}</div></article><aside class="grid"><article class="card"><div class="card-head"><div><h2>Weekly availability</h2></div><a class="button button-link" href="#/profile">Edit</a></div><div class="list">${student.availability.map((item)=>`<div class="list-row"><span class="list-icon">✓</span><div class="list-copy"><strong>${esc(item.split(" ")[0])}</strong><span>${esc(item.substring(item.indexOf(" ")+1))}</span></div></div>`).join("")}</div></article><article class="card"><h2>Unavailable dates</h2><p>${state.unavailableDates.map(formatShortDate).join(", ")||"None"}</p></article></aside></div>`;
}

function hoursView() {
  const student=studentUser(); const entries=state.hours.filter((entry)=>entry.studentId===student.id); const verified=verifiedHoursFor(student.id); const pending=entries.filter((entry)=>entry.status==="pending").reduce((sum,entry)=>sum+Number(entry.hours),0);
  return `${pageHead("Hours & time cards", "",`<button class="button button-light" data-action="export-hours">Download CSV</button><button class="button button-primary" data-action="certificate">Print certificate</button>`)}
    <section class="grid grid-3">${metric("Verified hours",verified.toFixed(2),"","var(--mint-soft)")}${metric("Pending review",pending.toFixed(2),"","var(--yellow-soft)")}${metric("School goal",`${Math.round(verified/student.requirementGoal*100)}%`,`${student.requirementGoal} required hours`,`var(--blue-soft)`)}</section>
    <section class="grid grid-3" style="margin-top:17px"><article class="card span-2"><div class="card-head"><div><h2>Hour history</h2></div></div>${hoursTable(entries)}</article><article class="card"><div class="card-head"><div><h2>Submit outside hours</h2></div></div><form data-form="hours"><div class="field"><label for="hours-title">Activity</label><input id="hours-title" name="title" required maxlength="80"></div><div class="field" style="margin-top:10px"><label for="hours-org">Organization</label><input id="hours-org" name="organization" required maxlength="80"></div><div class="form-grid" style="margin-top:10px"><div class="field"><label for="hours-date">Date</label><input id="hours-date" name="date" type="date" max="${state.clock.slice(0,10)}" required></div><div class="field"><label for="hours-value">Hours (¼-hour increments, 12 per day)</label><input id="hours-value" name="hours" type="number" min="0.25" max="12" step="0.25" required></div></div><div class="field" style="margin-top:10px"><label for="hours-note">Evidence or note</label><textarea id="hours-note" name="note" required maxlength="300"></textarea></div><button class="button button-primary" type="submit" style="margin-top:12px;width:100%">Submit for verification</button></form></article></section>`;
}

function hoursTable(entries) {
  if (!entries.length) return '<p>No hours recorded.</p>';
  const canDispute = entry => entry.status === "rejected";
  const showDisputes = entries.some(canDispute);
  return `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>Activity</th><th>Date</th><th>Hours</th><th>Status</th><th>Reviewed by</th>${showDisputes ? "<th>Dispute</th>" : ""}</tr></thead>
    <tbody>${entries.map(entry => `<tr><td><strong>${esc(entry.title)}</strong><br><small>${esc(entry.organization)}</small></td>
      <td>${formatShortDate(entry.date)}</td><td>${Number(entry.hours).toFixed(2)}</td><td>${statusPill(entry.status)}</td><td>${esc(entry.approver)}</td>
      ${showDisputes ? `<td>${canDispute(entry) ? `<button class="button button-light button-small" data-action="dispute-hour" data-hour="${entry.id}" aria-label="Dispute ${esc(entry.title)}">Dispute</button>` : ""}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
}

function portfolioView() {
  const student = studentUser();
  const verified = verifiedHoursFor(student.id);
  const byCause = new Map();
  for (const record of state.hours.filter(entry => entry.studentId === student.id && entry.status === "verified")) {
    const cause = record.category || "Other";
    byCause.set(cause, (byCause.get(cause) || 0) + Number(record.hours));
  }
  return `${pageHead("Service portfolio", "",`<button class="button button-light" data-action="export-portfolio">Export portfolio</button><button class="button button-primary" data-action="recommendation">Request recommendation</button>`)}
    <article class="card"><h2>${esc(student.name)}</h2><p>${Number(verified.toFixed(2))} verified hours</p><div class="tag-row">${student.skills.map(skill=>`<span class="tag">${esc(skill)}</span>`).join("")}</div>
      ${byCause.size ? `<details class="faq"><summary>Hours by cause</summary><ul>${[...byCause].map(([cause,hours])=>`<li>${esc(cause)} · ${Number(hours.toFixed(2))} h</li>`).join("")}</ul></details>` : ""}</article>
    <section class="grid grid-2" style="margin-top:17px"><article class="card"><div class="card-head"><div><h2>Milestones</h2></div></div><div class="badge-grid"><div class="achievement"><span class="medal" aria-hidden="true">10</span><strong><span class="sr-only">10 </span>hours</strong><small>${verified>=10?"Earned":"In progress"}</small></div><div class="achievement"><span class="medal" aria-hidden="true">25</span><strong><span class="sr-only">25 </span>hours</strong><small>${verified>=25?"Earned":"In progress"}</small></div><div class="achievement ${verified < 50 ? "locked" : ""}"><span class="medal" aria-hidden="true">50</span><strong><span class="sr-only">50 </span>hours</strong><small>${verified>=50?"Earned":`${Number((50-verified).toFixed(2))} to go`}</small></div><div class="achievement"><span class="medal">✦</span><strong>Cause explorer</strong><small>${byCause.size} categories</small></div></div></article><article class="card"><div class="card-head"><div><h2>Reflections</h2></div></div>${state.reflections.filter((item)=>item.studentId===student.id).map((item)=>`<blockquote style="margin:0 0 15px;padding:15px;border-left:3px solid var(--blue);background:var(--blue-soft);font-size:.68rem"><strong>${esc(item.event)}</strong><p style="margin:7px 0 0">${esc(item.body)}</p></blockquote>`).join("")}<form data-form="reflection"><div class="field"><label for="reflection-event">Event</label><input id="reflection-event" name="event" required></div><div class="field" style="margin-top:9px"><label for="reflection-body">What changed because of your service?</label><textarea id="reflection-body" name="body" required maxlength="500"></textarea></div><button class="button button-primary" type="submit" style="margin-top:10px">Save reflection</button></form></article></section>`;
}

function profileView() {
  const user=currentUser();
  if(state.role==="organizer") return organizerProfileView(user);
  if(state.role!=="student") return `${pageHead("Profile & security", "")}<article class="card"><div class="alert alert-success"><span>✓</span><div><strong>${state.role==="admin"?"Admin test account":"Read-only school access"}</strong><p>${state.role==="admin"?"Shared prototype login.":"Verified hours at your school."}</p></div></div><div class="field"><label>Name</label><input value="${esc(user.name)}" disabled></div><div class="field" style="margin-top:12px"><label>Email</label><input value="${esc(user.email)}" disabled></div></article>`;
  return `${pageHead("Student profile", "Use fictional personal details.")}
    <form class="card" data-form="profile"><div class="field"><label for="profile-location">City for matching</label><input id="profile-location" name="location" value="${esc(user.location)}" placeholder="Cupertino"></div><div class="form-section"><h3>School and service goal</h3><div class="form-grid"><div class="field"><label for="profile-school">School</label><input id="profile-school" name="school" value="${esc(user.school)}" required></div><div class="field"><label for="profile-grade">Grade</label><select id="profile-grade" name="grade">${[9,10,11,12].map((grade)=>`<option ${user.grade===grade?"selected":""}>${grade}</option>`).join("")}</select></div><div class="field"><label for="goal-name">Requirement</label><input id="goal-name" name="requirementName" value="${esc(user.requirementName)}"></div><div class="field"><label for="goal-hours">Goal hours</label><input id="goal-hours" name="requirementGoal" type="number" min="1" max="500" value="${user.requirementGoal}"></div></div></div>
      <div class="form-section"><h3>Shift matching</h3><div class="form-grid"><div class="field"><label for="profile-birthday">Birth date for eligibility</label><input id="profile-birthday" name="birthDate" type="date" max="${state.clock.slice(0,10)}" value="${esc(user.birthDate||'')}" required></div><div class="field"><label for="profile-languages">Volunteer languages (comma-separated)</label><input id="profile-languages" name="languages" value="${esc((user.languages||[]).join(', '))}" placeholder="English, Spanish"></div></div></div><div class="form-section"><h3>Interests</h3><div class="checkbox-grid">${CATEGORIES.map((category)=>`<label class="check-card"><input type="checkbox" name="interests" value="${esc(category)}" ${user.interests.includes(category)?"checked":""}><span>${esc(category)}</span></label>`).join("")}</div></div>
      <div class="form-section"><h3>Skills and availability</h3><div class="form-grid"><div class="field"><label for="profile-skills">Skills (comma-separated)</label><input id="profile-skills" name="skills" value="${esc(user.skills.join(", "))}"></div><div class="field"><label for="profile-availability">Weekly availability (semicolon-separated)</label><input id="profile-availability" name="availability" value="${esc(user.availability.join("; "))}"></div></div></div>
      <div class="form-section"><h3>Safety & privacy</h3><div class="form-grid"><div class="field"><label for="emergency">Emergency contact (optional)</label><input id="emergency" name="emergencyContact" value="${esc(user.emergencyContact)}"><small class="field-help">Visible to the event organizer and admins after approval.</small></div><div class="field"><label for="privacy">Profile visibility</label><select id="privacy" name="privacy"><option value="organizers-only" ${user.privacy==="organizers-only"?"selected":""}>Approved organizers only</option><option value="private" ${user.privacy==="private"?"selected":""}>Private</option></select></div></div><label class="check-card" style="margin-top:12px"><input type="checkbox" name="guardianConsent" ${user.guardianConsent?"checked":""}><span>Guardian consent on file<small>Demo only. A real waiver requires a signature.</small></span></label><label class="check-card" style="margin-top:8px"><input type="checkbox" name="leaderboardOptIn" ${user.leaderboardOptIn?"checked":""}><span>Join school leaderboard<small>Shares your alias, reputation and badges.</small></span></label></div>
      <div class="form-section"><h3>School community</h3><div class="field"><label for="leaderboard-alias">Leaderboard alias</label><input id="leaderboard-alias" name="leaderboardAlias" minlength="2" maxlength="32" required value="${esc(user.leaderboardAlias||'')}" placeholder="Choose an alias"><small>Avoid your full name or contact information.</small></div><label class="check-card" style="margin-top:12px"><input type="checkbox" name="teamOptIn" ${user.teamOptIn?'checked':''}><span>Join my school’s weekly goal<small>Verified hours count toward 20 shared hours.</small></span></label><a href="#/notifications">Notification settings →</a></div><div class="page-actions"><button class="button button-primary" type="submit">Save profile</button><button class="button button-light" type="button" data-action="download-data">Download my data</button><button class="button button-danger" type="button" data-action="request-deletion">Request account deletion</button></div></form>`;
}

function organizerProfileView(user) {
  return `${pageHead(esc(user.nonprofitName),"")}<form class="card" data-form="organizer-profile"><div class="alert"><div><strong>${user.verified?"Verified organizer":"Unverified organizer"}</strong><p>${user.backgroundChecked?"Background check recorded":"No background check on file"} · Admin-only details</p></div></div><div class="form-grid"><div class="field"><label for="org-name">Nonprofit name</label><input id="org-name" name="nonprofitName" value="${esc(user.nonprofitName)}" required></div><div class="field"><label for="org-contact">Public contact</label><input id="org-contact" name="contact" value="${esc(user.contact)}" required></div><div class="field span-2"><label for="org-description">Description</label><textarea id="org-description" name="description" required>${esc(user.description)}</textarea></div></div><button class="button button-primary" type="submit" style="margin-top:15px">Save profile</button></form>`;
}

function eventsView(id,subId) {
  if(id==="new") return eventFormView();
  if(id==="edit") {const event=getEvent(subId);return canManage(state,event)?eventFormView(event):emptyState("Editing restricted","Contact the event organizer or an admin.");}
  const events=ownEvents();
  return `${pageHead("Events & shifts", "",`<a class="button button-primary" href="#/events/new">Create event</a>`)}<div class="event-grid">${events.map((event)=>`<article class="card event-card"><div class="event-art">${dateBox(event.date)}${event.status!=="active"?`<span class="status status-canceled" style="position:absolute;right:13px;top:13px">${esc(event.status)}</span>`:""}</div><div class="event-body">${tagsMarkup([event.recurring,event.category])}<h2>${esc(event.title)}</h2><p>${event.shifts.length} shifts · ${totalFilled(event)}/${totalCapacity(event)} spots filled</p><div class="event-footer"><a class="button button-light button-small" href="#/event/${event.id}">Preview</a><div class="table-actions"><a class="button button-light button-small" href="#/events/edit/${event.id}">Edit</a><button class="button button-light button-small" data-action="duplicate-event" data-event="${event.id}">Duplicate</button><button class="button button-danger button-small" data-action="cancel-event" data-event="${event.id}">${event.status==="canceled"?"Canceled":"Cancel"}</button></div></div></div></article>`).join("")}</div>`;
}

function eventFormView(event=null) {
  const editing=Boolean(event); const firstShift=event?.shifts[0];
  return `${pageHead(editing?`Edit ${esc(event.title)}`:"Create event",editing?"Saving sends an in-app event update.":"",`<a class="button button-light" href="#/events">Cancel</a>`)}
    <form class="card" data-form="event"><input type="hidden" name="eventId" value="${event?.id||""}"><div class="form-section"><h3>Event details</h3><div class="form-grid"><div class="field"><label for="event-title">Title</label><input id="event-title" name="title" value="${esc(event?.title||"")}" required maxlength="90"></div><div class="field"><label for="event-category">Category</label><select id="event-category" name="category">${CATEGORIES.map((category)=>`<option ${event?.category===category?"selected":""}>${esc(category)}</option>`).join("")}</select></div><div class="field span-2"><label for="event-description">Description</label><textarea id="event-description" name="description" required maxlength="600">${esc(event?.description||"")}</textarea></div><div class="field"><label for="event-date">Date</label><input id="event-date" name="date" type="date" min="${state.clock.slice(0,10)}" value="${event?.date||""}" required></div><div class="field"><label for="event-location-type">Location type</label><select id="event-location-type" name="locationType"><option ${event?.locationType==="In person"?"selected":""}>In person</option><option ${event?.locationType==="Virtual"?"selected":""}>Virtual</option><option ${event?.locationType==="Hybrid"?"selected":""}>Hybrid</option></select></div><div class="field"><label for="event-location">Venue / platform</label><input id="event-location" name="location" value="${esc(event?.location||"")}" required></div><div class="field"><label for="event-address">Address or access note</label><input id="event-address" name="address" value="${esc(event?.address||"")}" required></div></div></div>
      <div class="form-section"><h3>First shift</h3><div class="form-grid"><div class="field"><label for="shift-name">Shift name</label><input id="shift-name" name="shiftName" value="${esc(firstShift?.name||"Volunteer shift")}" required></div><div class="field"><label for="shift-role">Volunteer role</label><input id="shift-role" name="shiftRole" value="${esc(firstShift?.role||"General volunteer")}" required></div><div class="field"><label for="shift-start">Start</label><input id="shift-start" name="start" type="time" value="${firstShift?.start||"09:00"}" required></div><div class="field"><label for="shift-end">End</label><input id="shift-end" name="end" type="time" value="${firstShift?.end||"12:00"}" required></div><div class="field"><label for="shift-capacity">Capacity</label><input id="shift-capacity" name="capacity" type="number" min="1" max="250" value="${firstShift?.capacity||10}" required></div><div class="field"><label for="approval-mode">Signup approval</label><select id="approval-mode" name="approvalMode"><option value="automatic" ${event?.approvalMode==="automatic"?"selected":""}>Automatic if eligible</option><option value="manual" ${event?.approvalMode==="manual"?"selected":""}>Organizer review</option></select></div></div></div>
      <div class="form-section"><h3>Requirements and recurrence</h3><div class="form-grid"><div class="field"><label for="min-grade">Minimum grade</label><select id="min-grade" name="minGrade">${[9,10,11,12].map((grade)=>`<option ${event?.minGrade===grade?"selected":""}>${grade}</option>`).join("")}</select></div><div class="field"><label for="required-skills">Required skills (comma-separated)</label><input id="required-skills" name="requiredSkills" value="${esc(event?.requiredSkills.join(", ")||"")}"></div><div class="field"><label for="recurring">Repeat</label><select id="recurring" name="recurring">${["One time","Weekly","Monthly"].map((value)=>`<option ${event?.recurring===value?"selected":""}>${value}</option>`).join("")}</select></div><div class="field"><label for="event-languages">Languages (comma-separated)</label><input id="event-languages" name="languages" value="${esc((event?.languages||['English']).join(', '))}"></div><div class="field"><label for="tags">Tags (comma-separated)</label><input id="tags" name="tags" value="${esc(event?.tags.join(", ")||"First-timer friendly")}"></div></div></div>
      <div class="form-section"><h3>Event-day details</h3><div class="form-grid"><div class="field"><label for="bring">What to bring</label><textarea id="bring" name="whatToBring">${esc(event?.whatToBring||"")}</textarea></div><div class="field"><label for="parking">Parking / access</label><textarea id="parking" name="parking">${esc(event?.parking||"")}</textarea></div></div></div><button class="button button-primary" type="submit">${editing?"Save changes":"Create event"}</button></form>`;
}

function approvalsView() {

  const eventIds=new Set(ownEvents().map((event)=>event.id));
  const pending=state.signups.filter((signup)=>eventIds.has(signup.eventId)&&signup.status==="pending");
  const pendingHours=state.hours.filter(entry=>(entry.status==="pending" || (state.role==="admin" && entry.status==="disputed")) && canReviewHour(state,entry));
  return `${pageHead("Approvals")}${state.role==="admin"?organizationApprovalsView():""}
    <section class="grid grid-2"><article class="card"><div class="card-head"><div><h2>Signup requests (${pending.length})</h2></div></div>${pending.length?`<div class="list">${pending.map((signup)=>{const user=getUser(signup.studentId),event=getEvent(signup.eventId),shift=getShift(event,signup.shiftId);return `<div class="list-row"><span class="mini-avatar">${esc(user.avatar)}</span><div class="list-copy"><strong>${esc(user.name)} · Grade ${user.grade}</strong><span>${esc(event.title)} · ${esc(shift.name)}<br>${esc(eligibility(state,event,shift,user,signup.id) || "Eligible · capacity checked at approval")}</span></div><div class="table-actions"><button class="button button-success button-small" data-action="approve-signup" data-signup="${signup.id}">Approve</button><button class="button button-danger button-small" data-action="reject-signup" data-signup="${signup.id}">Deny</button></div></div>`}).join("")}</div>`:emptyState("No pending requests","","✓")}</article>
      <article class="card"><div class="card-head"><div><h2>Time cards (${pendingHours.length})</h2>${pendingHours.length?"<p>Check attendance before verifying.</p>":""}</div></div>${pendingHours.length?`<div class="list">${pendingHours.map((entry)=>{const user=getUser(entry.studentId);return `<div class="list-row"><span class="mini-avatar">${esc(user.avatar)}</span><div class="list-copy"><strong>${esc(user.name)} · ${Number(entry.hours).toFixed(2)} hours</strong><span>${esc(entry.title)} · ${formatShortDate(entry.date)}<br>${esc(entry.note)}</span></div><div class="table-actions"><button class="button button-success button-small" data-action="verify-hour" data-hour="${entry.id}">Verify hours</button><button class="button button-danger button-small" data-action="reject-hour" data-hour="${entry.id}">Reject</button></div></div>`}).join("")}</div>`:emptyState("No time cards to review","","✓")}</article></section>${assessmentPanel(state)}${absencePanel(state)}`;
}

function organizationApprovalsView() {
  return `<article class="card" style="margin-bottom:17px"><div class="card-head"><h2>Organization applications</h2></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Organization</th><th>Contact</th><th>Submitted</th><th>Status</th><th>Review</th></tr></thead><tbody>${state.organizationApplications.map((item)=>`<tr><td><strong>${esc(item.name)}</strong></td><td>${esc(item.contact)}</td><td>${formatShortDate(item.submitted)}</td><td>${statusPill(item.status)}</td><td><div class="table-actions">${item.status==="pending"?`<button class="button button-success button-small" data-action="approve-organization" data-application="${item.id}">Approve</button><button class="button button-danger button-small" data-action="reject-organization" data-application="${item.id}">Reject</button>`:"—"}</div></td></tr>`).join("")}</tbody></table></div></article>`;
}

function rosterView(eventId) {
  const events=ownEvents().filter(e=>e.status==="active");
  const event=eventId ? events.find(e=>e.id===eventId) : events.find(e=>e.id===ui.rosterEvent)||events[0];
  if(eventId && !event) return pageHead("Roster unavailable", "", '<a class="button button-light" href="#/roster">View my rosters</a>');
  if(!event)return pageHead("Attendance","No active events.",'<a class="button button-primary" href="#/events/new">Create event</a>');
  const signups=state.signups.filter(r=>r.eventId===event.id&&["approved","attended"].includes(r.status));
  return `${pageHead("Attendance","",`<button class="button button-light" data-action="export-roster" data-event="${event.id}">Export roster</button>`)}
  <div class="field"><label for="roster-event">Event</label><select id="roster-event" data-roster-event>${events.map(e=>`<option value="${e.id}" ${e.id===event.id?"selected":""}>${esc(e.title)}</option>`).join("")}</select></div>
  <section class="card demo-clock"><h2>Demo clock</h2><p><time datetime="${esc(state.clock)}">${esc(state.clock.replace("T"," "))}</time> · Attendance uses this time.</p><form data-form="clock"><label for="demo-time">Advance to</label><input id="demo-time" type="datetime-local" name="value" value="${state.clock.slice(0,10)===event.date?state.clock:`${event.date}T${event.shifts[0].start}`}" required><button class="button button-primary" type="submit">Advance clock</button><button class="button button-light" type="button" data-action="reset-clock">Reset clock</button></form><p>Reset to Oct 10, 08:00. Attendance is kept.</p></section>
  ${codePanel(state,event)}<article class="card"><div class="table-wrap"><table class="data-table"><thead><tr><th>Volunteer</th><th>Shift</th><th>Attendance</th><th>Actions</th></tr></thead><tbody>${signups.length?signups.map(r=>{const user=getUser(r.studentId),shift=getShift(event,r.shiftId);return `<tr><td>${esc(user.name)}<br><small>Demo consent: ${user.guardianConsent?"on file":"not on file / review age"}</small>${user.emergencyContact?`<details><summary>Emergency contact</summary><span>${esc(user.emergencyContact)}</span></details>`:""}</td><td>${esc(shift.name)}<br>${shift.start}–${shift.end}</td><td>${statusPill(r.status)}<br>${r.checkIn||"—"} → ${r.checkOut||"—"}</td><td><div class="table-actions"><button class="button button-success button-small" data-action="check-in" data-signup="${r.id}" ${r.checkIn?"disabled":""}>Check in</button><button class="button button-light button-small" data-action="check-out" data-signup="${r.id}" ${!r.checkIn||r.checkOut?"disabled":""}>Check out</button><button class="button button-danger button-small" data-action="no-show" data-signup="${r.id}" ${r.checkIn?"disabled":""}>No-show</button></div></td></tr>`}).join(""):"<tr><td colspan='4'>No approved volunteers yet.</td></tr>"}</tbody></table></div></article>${assessmentPanel(state,event.id)}${absencePanel(state)}`;
}

function communicationsView() {
  const events=ownEvents().filter((event)=>event.status==="active");
  return `${pageHead("Announcements & Q&A", "")}
    <section class="grid grid-2"><article class="card"><div class="card-head"><div><h2>New announcement</h2><p>Visible in the shared event channel.</p></div></div><form data-form="broadcast"><div class="field"><label for="broadcast-event">Event</label><select id="broadcast-event" name="eventId">${events.map((event)=>`<option value="${event.id}">${esc(event.title)}</option>`).join("")}</select></div><div class="field" style="margin-top:10px"><label for="broadcast-type">Alert type</label><select id="broadcast-type" name="type"><option>General update</option><option>Schedule change</option><option>Weather alert</option><option>Cancellation</option></select></div><div class="field" style="margin-top:10px"><label for="broadcast-body">Message</label><textarea id="broadcast-body" name="body" maxlength="500" required></textarea></div><button class="button button-primary" type="submit" style="margin-top:12px">Post announcement</button></form></article><article class="card"><div class="card-head"><div><h2>Event messages</h2></div></div><div class="list">${state.messages.slice().reverse().map((message)=>`<div class="list-row"><span class="mini-avatar">${esc(message.author.split(" ").map((p)=>p[0]).join("").slice(0,2))}</span><div class="list-copy"><strong>${esc(message.author)} · ${esc(getEvent(message.eventId)?.title||"Event")}</strong><span>${esc(message.body)}</span></div><div class="list-side">${esc(message.time)}</div></div>`).join("")}</div></article></section>`;
}

function notificationsView() {
  const prefs=currentUser().notificationSettings;
  const items=state.notifications.filter((item)=>item.role===state.role && (!item.userId||item.userId===currentUser().id) && (ui.notificationFilter==="all" || (ui.notificationFilter==="unread"&&!item.read)));
  return `${pageHead("Notifications", "",`<button class="button button-light" data-action="mark-all-read">Mark all read</button>`)}
    <section class="grid grid-3"><article class="card span-2"><div class="tabs"><button class="${ui.notificationFilter==="all"?"active":""}" data-action="notification-filter" data-filter="all">All</button><button class="${ui.notificationFilter==="unread"?"active":""}" data-action="notification-filter" data-filter="unread">Unread</button></div><div class="notification-list">${items.length?items.map((item)=>`<article class="notification ${item.read?"":"unread"}"><span class="notification-icon">${item.type==="success"?"✓":item.type==="warning"?"!":"i"}</span><div><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p><button class="button button-link" data-action="mark-notification" data-notification="${item.id}">${item.read?"Mark unread":"Mark read"}</button></div><time>${esc(item.time)}</time></article>`).join(""):emptyState(ui.notificationFilter==="unread"?"No unread notifications":"No notifications","","✓")}</div></article><article class="card"><div class="card-head"><div><h2>Reminders</h2></div></div><form data-form="notification-settings"><label class="check-card"><input type="checkbox" name="inApp" ${prefs.inApp?"checked":""}><span>Day-before reminder<small>Appears when the app opens or the demo clock advances.</small></span></label><details><summary>Simulated delivery settings</summary><div class="field"><label for="digest">Digest frequency</label><select id="digest" name="digest"><option value="individual" ${prefs.digest==="individual"?"selected":""}>Individual alerts</option><option value="daily" ${prefs.digest==="daily"?"selected":""}>Daily digest</option><option value="weekly" ${prefs.digest==="weekly"?"selected":""}>Weekly digest</option></select></div><label class="check-card" style="margin-top:10px"><input type="checkbox" name="email" ${prefs.email?"checked":""}><span>Email reminders</span></label><label class="check-card" style="margin-top:8px"><input type="checkbox" name="sms" ${prefs.sms?"checked":""}><span>SMS reminders</span></label></details><button class="button button-primary" type="submit" style="margin-top:12px">Save preferences</button></form></article></section>`;
}

function reportsView() {
  if(state.role==="counselor") return studentsView(true);
  const report=reportData(state);
  return `${pageHead(state.role==="organizer"?"Impact reports":"Platform analytics","",`<button class="button button-primary" data-action="export-report">Download CSV</button><button class="button button-light" data-action="print-report">Print</button>`)}<section class="grid grid-3">${metric("Verified hours",report.total.toFixed(2),"")}${metric("Registered volunteers",report.volunteers,"")}${metric("Events",report.events.length,"")}</section><article class="card" style="margin-top:20px"><h2>Verified time cards</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>Activity</th><th>Organization</th><th>Date</th><th>Verified hours</th></tr></thead><tbody>${report.hours.map(h=>`<tr><td>${esc(h.title)}</td><td>${esc(h.organization)}</td><td>${esc(h.date)}</td><td>${h.hours}</td></tr>`).join("")||"<tr><td colspan='4'>No verified records yet.</td></tr>"}</tbody></table></div></article>`;
}

function peopleView() {
  return `${pageHead("People & access", "")}
    <article class="card"><div class="table-wrap"><table class="data-table"><thead><tr><th>User</th><th>Role</th><th>Organization / school</th><th>Public visibility</th><th>Access</th></tr></thead><tbody>${state.users.map((user)=>`<tr><td><div class="table-person"><span class="mini-avatar">${esc(user.avatar)}</span><div><strong>${esc(user.name)}</strong><br><small>${esc(user.email)}</small></div></div></td><td>${esc(ROLE_LABELS[user.role])}</td><td>${esc(user.school||user.nonprofitName||user.title||"CivicShift")}</td><td>${user.role==="student"?"Full name hidden":"Professional profile"}</td><td><button class="button button-light button-small" data-action="inspect-user" data-user="${user.id}">Review</button></td></tr>`).join("")}</tbody></table></div></article>`;
}

function safetyView() {
  return `${pageHead("Safety & concerns", "")}
    <section class="grid grid-3">${metric("Demo guardian consent",state.users.filter((u)=>u.role==="student"&&u.guardianConsent).length,`of ${state.users.filter((u)=>u.role==="student").length} students`,`var(--mint-soft)`) }${metric("Background checks on file",state.users.filter((u)=>u.role==="organizer"&&u.backgroundChecked).length,"","var(--blue-soft)")}${metric("Open concerns",state.concerns.filter((item)=>item.status==="open").length,"","var(--coral-soft)")}</section>
    <section class="grid grid-2" style="margin-top:17px"><article class="card"><div class="card-head"><div><h2>Reported concerns</h2><p>Admin access only</p></div></div>${state.concerns.length?`<div class="list">${state.concerns.map((item)=>`<div class="list-row"><span class="list-icon">!</span><div class="list-copy"><strong>${esc(getEvent(item.eventId)?.title||"Profile concern")}</strong><span>${esc(item.reason)} · ${esc(item.createdAt)}<br>Reporter: ${esc(item.reporter)}</span></div><div class="table-actions">${statusPill(item.status)}${item.status==="open"?`<button class="button button-success button-small" data-action="resolve-concern" data-concern="${item.id}">Resolve</button>`:""}</div></div>`).join("")}</div>`:emptyState("No concerns reported","","✓")}</article><article class="card"><details><summary>Privacy &amp; reporting</summary><ul class="feature-list"><li>Students can report a concern from any event.</li><li>Organizers and admins see emergency contacts in the roster.</li><li>Volunteer messages appear in shared event channels.</li></ul></details></article></section>`;
}

function activityView() {
  return `${pageHead("Audit history", "",`<button class="button button-light" data-action="export-activity">Export CSV</button>`)}<article class="card">${activityTable(state.activity)}</article>`;
}
function activityTable(items) { return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Action</th><th>Actor</th><th>Record</th><th>Time</th></tr></thead><tbody>${items.map((item)=>`<tr><td><strong>${esc(item.action)}</strong></td><td>${esc(item.actor)}</td><td>${esc(item.subject)}</td><td>${esc(item.time)}</td></tr>`).join("")}</tbody></table></div>`; }

function studentsView(embed=false) {
  const counselor=currentUser(); let students=state.users.filter((user)=>user.role==="student"&&(!counselor.school||user.school===counselor.school)); if(ui.studentGrade!=="all")students=students.filter((student)=>String(student.grade)===ui.studentGrade);
  const content=`<div class="filter-bar" style="grid-template-columns:1fr auto"><div class="field"><label for="student-grade">Grade</label><select id="student-grade" data-student-grade><option value="all">All grades</option>${[9,10,11,12].map((grade)=>`<option value="${grade}" ${ui.studentGrade==String(grade)?"selected":""}>Grade ${grade}</option>`).join("")}</select></div><button class="button button-primary" data-action="export-students">Export school CSV</button></div><article class="card">${studentTable(students)}</article>`;
  return embed?`${pageHead("School reports", `${esc(counselor.school)} · Read-only`)}${content}`:`${pageHead("Student hours", `${esc(counselor.school)} · Read-only`)}${content}`;
}
function studentTable(students) { return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Grade</th><th>Verified hours</th><th>Goal</th><th>Goal progress</th></tr></thead><tbody>${students.map((student)=>{const progress=Math.min(verifiedHoursFor(student.id)/student.requirementGoal*100,100);return `<tr><td><div class="table-person"><span class="mini-avatar">${esc(student.avatar)}</span><div><strong>${esc(student.name)}</strong></div></div></td><td>${student.grade}</td><td>${verifiedHoursFor(student.id).toFixed(2)}h</td><td>${student.requirementGoal}h</td><td><span>${Math.floor(progress)}%</span><div class="progress" aria-hidden="true" style="min-width:100px"><span style="width:${progress}%"></span></div></td></tr>`}).join("")||'<tr><td colspan="5">No students in this view.</td></tr>'}</tbody></table></div>`; }

function helpView() {
  const tasks = {
    student: [["explore", "Find a shift"], ["calendar", "View my shifts"], ["hours", "Log hours"]],
    organizer: [["events/new", "Create an event"], ["roster", "Take attendance"], ["approvals", "Verify hours"]],
    admin: [["approvals", "Review applications"], ["safety", "Review concerns"], ["activity", "View audit history"]],
    counselor: [["students", "View student hours"], ["reports", "Export a school report"]]
  };
  return `${pageHead("Help")}
    <section class="grid grid-2"><article class="card faq"><h2>Common questions</h2>
      <details><summary>How do I log hours?</summary><p>Checkout creates a time card. For other service, submit a time card under Hours. An organizer reviews it.</p></details>
      <details><summary>Why can’t I join a shift?</summary><p>Check the date, schedule conflicts, consent and requirements. Join the waitlist when a shift is full.</p></details>
      <details><summary>Who verifies hours?</summary><p>The organizer or an admin checks attendance and reviews the time card under Approvals.</p></details>
      <details><summary>What can counselors see?</summary><p>Counselors can view and export verified hours for students at their school.</p></details>
      <details><summary>Where do reminders appear?</summary><p>In Notifications. Email and SMS are simulated.</p></details>
    </article><article class="card"><h2>Shortcuts</h2><nav aria-label="Help shortcuts" class="quick-actions">
      ${tasks[state.role].map(([route,label]) => `<a class="qa" href="#/${route}"><strong>${label}</strong><span aria-hidden="true">→</span></a>`).join("")}
      <a class="qa" href="#/notifications"><strong>Notification settings</strong><span aria-hidden="true">→</span></a>
    </nav></article></section>`;
}

function aboutView() {
  return `${pageHead("About CivicShift", "Students find shifts, nonprofits verify attendance, and schools track service hours.")}
    <section class="grid grid-2"><article class="card faq"><h2>Fictional projects</h2>
      <details><summary>Creek cleanup</summary><p>Students collect litter along a public path. The organizer verifies their hours after checkout.</p></details>
      <details><summary>Reading support</summary><p>Volunteers lead reading activities for children with a library coordinator.</p></details>
      <details><summary>School service goal</summary><p>Students who join their school team pool verified hours toward a weekly goal.</p></details>
    </article><article class="card"><h2>About the prototype</h2>
      <p>Shared test accounts use fictional records saved in this browser. Messages stay local. Consent and check-in use demo records. Use fictional personal details.</p>
      <button class="button button-danger" data-action="reset-demo">Reset demo data</button>
    </article></section>${rulesPanel()}`;
}

function accountView() {
  const primary=['user123','organizer123','admin123','counselor123'];
  return `<div class="sign-in-layout"><section class="sign-in-card"><h1>Sign in</h1><form data-form="sign-in"><div class="field"><label for="login-username">Username</label><input id="login-username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" required aria-describedby="login-error"></div><div class="field"><label for="login-password">Password</label><div class="password-field"><input id="login-password" name="password" type="password" autocomplete="current-password" required aria-describedby="login-error"><button type="button" class="password-toggle" data-action="toggle-password" aria-label="Show password" aria-pressed="false">Show</button></div></div><p id="login-error" class="login-error" role="alert"></p><button class="button button-primary sign-in-submit" type="submit">Sign in</button></form><p class="sign-in-note">Use a shared test account and fictional details.</p><details class="test-accounts"><summary>Test accounts</summary><p>Shared password: <code>${DEMO_PASSWORD}</code></p><dl>${TEST_ACCOUNTS.filter(account=>primary.includes(account.username)).map(account=>`<div><dt>${esc(ROLE_LABELS[account.role])}</dt><dd><code>${esc(account.username)}</code></dd></div>`).join('')}</dl><details><summary>More profiles</summary><dl>${TEST_ACCOUNTS.filter(account=>!primary.includes(account.username)).map(account=>`<div><dt>${esc(getUser(account.userId)?.name||ROLE_LABELS[account.role])}</dt><dd><code>${esc(account.username)}</code></dd></div>`).join('')}</dl></details></details></section></div>`;
}
function renderSignIn() {
  app.innerHTML=`<header class="sign-in-header"><span class="community-brand"><span class="brand-mark" aria-hidden="true">✳</span> CivicShift</span></header><main id="workspace" tabindex="-1">${accountView()}</main>`;
  document.title="Sign in | CivicShift";
}
function signOut() {
  endSession();session=null;pendingConfirm=null;
  document.querySelectorAll('dialog[open]').forEach(item=>item.close());
  Object.assign(ui, defaultOpportunityFilters, {boardPage: 1, lastExplore: "#/explore"});
  ui.rosterEvent="";
  location.hash="#/login";render();document.querySelector('#login-username')?.focus();
}
function submitSignIn(form,data) {
  state=loadState();
  const account=authenticate(String(data.get('username')||''),String(data.get('password')||''),state.users);
  const error=document.querySelector('#login-error');
  if(!account){error.textContent='Username or password not recognized.';form.querySelector('[name="password"]').value='';form.querySelector('[name="password"]').setAttribute('aria-invalid','true');form.querySelector('[name="password"]').focus();return;}
  if(!startSession(account)){error.textContent='Allow site storage, then sign in again.';return;}
  applySession();saveState();
  const requested=routeInfo().route;
  const allowed=new Set(NAV[account.role].map(item=>item[1]).concat(['explore','event','about']));
  const destination=allowed.has(requested)?location.hash:'#/dashboard';
  location.hash=destination;render();document.querySelector('#workspace')?.focus({preventScroll:true});
}

function render() {
  const { route, id, subId }=routeInfo();
  if(!applySession()){renderSignIn();return;}
  state.unavailableDates=state.unavailableByUser[studentUser().id]||[];
  document.body.classList.toggle("dark",Boolean(state.settings.dark));
  if(route==="account"||route==="login") { location.hash="#/dashboard";return; }
  if (/^#\/?community(?:\/|$)/.test(location.hash)) history.replaceState(null, "", "#/explore");
  const allowed=new Set(NAV[state.role].map((item)=>item[1]).concat(["explore","event","about","account","login"]));
  const safeRoute=allowed.has(route)?route:"dashboard";
  let content="",title="Dashboard";
  const views={ progress:()=>progressView(state,currentUser().id),leaderboard:()=>leaderboardView(state,currentUser().id),stories:()=>storiesView(state), dashboard:()=>dashboardView(), explore:()=>exploreView(), event:()=>subId && state.role === "student" ? shiftBriefView(id, subId) : eventDetailView(id), calendar:()=>calendarView(), hours:()=>hoursView(), portfolio:()=>portfolioView(), profile:()=>profileView(), events:()=>eventsView(id,subId), approvals:()=>approvalsView(), roster:()=>rosterView(id), communications:()=>communicationsView(), notifications:()=>notificationsView(), reports:()=>reportsView(), people:()=>peopleView(), safety:()=>safetyView(), activity:()=>activityView(), students:()=>studentsView(), help:()=>helpView(), about:()=>aboutView() };
  const names={progress:"Progress",leaderboard:"School leaderboard",stories:"Community stories",dashboard:"Dashboard",explore:"Opportunities",event:"Event details",calendar:"Calendar",hours:"Hours",portfolio:"Portfolio",profile:"Profile",events:"Events",approvals:"Approvals",roster:"Roster",communications:"Announcements",notifications:"Notifications",reports:"Reports",people:"People",safety:"Safety",activity:"Audit history",students:"Student hours",help:"Help",about:"About"};
  try { content=(views[safeRoute]||views.dashboard)(); title=safeRoute==="explore" ? ({calendar:"Opportunity calendar",map:"Opportunity map"}[id] || "Opportunities") : names[safeRoute]||"Dashboard"; }
  catch(error) { console.error(error); content=`${pageHead("This page couldn’t load.")}<a class="button button-primary" href="#/dashboard">Return to dashboard</a>`; title="Error"; }
  app.innerHTML=shell(content,safeRoute); document.title=`${title} | CivicShift`;
}


function showToast(message) {
  const node=document.createElement("div"); node.className="toast"; node.textContent=message; toastRegion.append(node); setTimeout(()=>node.remove(),3200);
}
function addActivity(action,subject,actor=currentUser().name) { state.activity.unshift({id:uid("ac"),action,actor,subject,time:state.clock.replace("T"," ")}); }
function addNotification(role,title,body,type="info",link="#/notifications") { state.notifications.unshift({id:uid("nt"),role,type,title,body,time:"Just now",read:false,link}); }
function openConfirm(title,copy,confirmLabel,onConfirm,danger=false) { pendingConfirm=onConfirm; dialogContent.innerHTML=`<span class="dialog-icon">${danger?"!":"✓"}</span><h2 id="dialog-title">${esc(title)}</h2><p>${esc(copy)}</p><div class="dialog-actions"><button class="button button-light" value="cancel">${danger ? "Go back" : "Cancel"}</button><button class="button ${danger?"button-danger":"button-primary"}" type="button" data-action="confirm-dialog">${esc(confirmLabel)}</button></div>`; dialog.showModal(); }
function downloadFile(filename,content,type="text/csv") { const blob=new Blob([content],{type}); const url=URL.createObjectURL(blob); const link=document.createElement("a"); link.href=url; link.download=filename; document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000); }
function csvCell(value) { return `"${String(value??"").replaceAll('"','""')}"`; }

function runDomainAction(request) {
  if(!applySession()){render();return {ok:false,message:"Sign in to continue."};}
  const actorId=currentUser().id;
  if(request.actorId&&request.actorId!==actorId)return {ok:false,message:"This action belongs to another account. Review it again."};
  // Reload persisted data at the confirmation boundary to catch another tab's changes.
  state=loadState();
  if(!applySession()){render();return {ok:false,message:"Sign in to continue."};}
  const result=act(state,{...request,actorId});
  saveState();
  const route = routeInfo();
  const inAssistant = Boolean(document.querySelector(".assistant-drawer[open]"));
  if (result.ok && !inAssistant && route.route === "event" && route.subId &&
      ["signup", "ready", "accept-offer", "submit-code"].includes(request.type)) {
    location.hash = "#/dashboard";
  }
  render();
  showToast(result.message);
  if (!inAssistant) document.querySelector("#workspace")?.focus();
  return result;
}
function confirmRegistration(action, request) {
  const signup = state.signups.find(item => item.id === request.signupId);
  const event = getEvent(request.eventId || signup?.eventId);
  const shift = getShift(event, request.shiftId || signup?.shiftId);
  if (!event || (action !== "cancel-event" && !shift)) {
    showToast("This shift is unavailable. Refresh and try again.");
    return;
  }
  const details = [event.title, shift?.name, formatDate(event.date), shift && formatTime(shift.start)].filter(Boolean).join(" · ");
  let label, consequence = "";
  if (action === "cancel-event") {
    label = "Cancel event";
    consequence = "All active signups will be canceled.";
  } else if (action === "withdraw") {
    label = signup.status === "waitlist" ? "Leave waitlist" : signup.status === "offered" ? "Decline offer" : "Withdraw";
  } else if (action === "accept-offer") {
    label = "Accept offer";
    if (event.approvalMode !== "automatic") consequence = "Organizer approval is still required.";
  } else {
    const full = shift.filled >= shift.capacity;
    request.expectedStatus = full ? "waitlist" : event.approvalMode === "automatic" ? "approved" : "pending";
    label = full ? "Join waitlist" : event.approvalMode === "automatic" ? "Sign up" : "Request shift";
    if (request.expectedStatus === "pending") consequence = "The organizer reviews your request.";
  }
  const actorId = currentUser().id;
  openConfirm(`${label}?`, [details, consequence].filter(Boolean).join(". "), label,
    () => runDomainAction({...request, actorId}), action === "cancel-event" || action === "withdraw");
}

function confirmDomain(title,request,copy) {
  const actorId=currentUser().id;
  openConfirm(title,copy,"Confirm",()=>runDomainAction({...request,actorId}),request.type==="cancel-registration");
}

document.addEventListener("click",(event)=>{
  const target=event.target.closest("[data-action]"); if(!target)return;
  const action=target.dataset.action;
  if(action==="toggle-password"){const input=document.querySelector('#login-password');input.type=input.type==='password'?'text':'password';const visible=input.type==='text';target.textContent=visible?'Hide':'Show';target.setAttribute('aria-label',visible?'Hide password':'Show password');target.setAttribute('aria-pressed',String(visible));return;}
  if(action==="sign-out"){signOut();return;}
  if(!applySession()){render();return;}
  if(action==="ready"){runDomainAction({type:"ready",signupId:target.dataset.signup});return;}
  if(action==="issue-code"){runDomainAction({type:"issue-code",eventId:target.dataset.event,shiftId:target.dataset.shift});return;}
  if(action==="calendar-month"){const date=new Date(`${ui.calendarMonth}-01T12:00:00`);date.setMonth(date.getMonth()+Number(target.dataset.delta));ui.calendarMonth=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;render();return;}
  const domainTypes={"signup-shift":"signup","withdraw":"cancel-registration","accept-offer":"accept-offer","approve-signup":"approve-signup","reject-signup":"reject-signup","verify-hour":"verify-hour","reject-hour":"reject-hour","check-in":"check-in","check-out":"check-out","no-show":"no-show","cancel-event":"cancel-event"};
  if(domainTypes[action]) {
    const request={type:domainTypes[action],eventId:target.dataset.event,shiftId:target.dataset.shift,signupId:target.dataset.signup,hourId:target.dataset.hour};
    if(["signup-shift","withdraw","accept-offer","cancel-event"].includes(action)) confirmRegistration(action,request);
    else runDomainAction(request);
    return;
  }
  if(action==="reset-clock"){runDomainAction({type:"clock",value:INITIAL_CLOCK,reset:true});return;}
  const adminOnly=["resolve-concern","approve-organization","reject-organization","inspect-user","export-activity"];
  if(adminOnly.includes(action)&&state.role!=="admin"){showToast("Admin access required.");return;}

  if(action==="toggle-sidebar") {const sidebar=document.querySelector(".sidebar");sidebar?.classList.toggle("open");target.setAttribute("aria-expanded",String(sidebar?.classList.contains("open")));if(sidebar?.classList.contains("open"))sidebar.querySelector("a")?.focus();}
  if(action==="toggle-dark") { state.settings.dark=!state.settings.dark; saveState(); render(); }
  if(action==="copy-opportunity-calendar") { copyOpportunityCalendar(); return; }
  if(action==="notification-filter") { ui.notificationFilter=target.dataset.filter; render(); }
  if (action === "back-to-opportunities") location.hash = ui.lastExplore || "#/explore";
  if (action === "filter-saved-opportunities") {
    ui.savedOnly = !ui.savedOnly;
    resetBoardPage();
    render();
    document.querySelector('[data-action="filter-saved-opportunities"]')?.focus({preventScroll:true});
  }
  if (action === "save-event") {
    const id = target.dataset.event;
    const saved = savedOpportunities();
    const wasSaved = saved.includes(id);
    state.savedOpportunitiesByUser[currentUser().id] = wasSaved ? saved.filter(item => item !== id) : [...saved, id];
    saveState();
    showToast(wasSaved ? "Removed from saved opportunities." : "Opportunity saved.");
    render();
    const replacement = [...document.querySelectorAll('[data-action="save-event"]')].find(button => button.dataset.event === id);
    (replacement || document.querySelector('[data-action="filter-saved-opportunities"]'))?.focus({preventScroll:true});
  }
  if(action==="dispute-hour") { const entry=state.hours.find((item)=>item.id===target.dataset.hour); if(entry&&state.role==="student"&&entry.studentId===currentUser().id&&entry.status==="rejected"){entry.status="disputed";addActivity("Hour dispute opened",`${entry.title} · ${entry.hours} hours`,studentUser().name);saveState();render();showToast("Dispute submitted for admin review.");} }
  if(action==="duplicate-event") { const source=getEvent(target.dataset.event); if(!source||!canManage(state,source)){showToast("You can only duplicate your organization’s events.");return;} const copy=clone(source); copy.id=uid("evt"); copy.title=`Copy of ${source.title}`; copy.date="2026-11-21"; copy.createdDate=state.clock.slice(0,10); copy.shifts=copy.shifts.map((shift)=>({...shift,id:uid("sh"),filled:0,backgroundFilled:0})); state.events.unshift(copy); addActivity("Event duplicated",`${source.title} → ${copy.title}`); saveState(); location.hash=`#/events/edit/${copy.id}`; showToast("Event duplicated. Review details before publishing."); }
  if(action==="mark-all-read") { state.notifications.filter((item)=>item.role===state.role&&(!item.userId||item.userId===currentUser().id)).forEach((item)=>item.read=true);saveState();render();showToast("All notifications marked read."); }
  if(action==="mark-notification") { const item=state.notifications.find((notification)=>notification.id===target.dataset.notification);if(item){item.read=!item.read;saveState();render();} }
  if(action==="toggle-availability") { const date=target.dataset.date;state.unavailableDates=state.unavailableDates.includes(date)?state.unavailableDates.filter((item)=>item!==date):[...state.unavailableDates,date];state.unavailableByUser[studentUser().id]=state.unavailableDates;saveState();render();showToast(state.unavailableDates.includes(date)?"Date marked unavailable.":"Date marked available."); }
  if(action==="report-concern") openConcernDialog(target.dataset.event);
  if(action==="resolve-concern") { const item=state.concerns.find((concern)=>concern.id===target.dataset.concern);if(item){item.status="resolved";addActivity("Concern resolved",getEvent(item.eventId)?.title||"Profile concern");saveState();render();showToast("Concern resolved and logged.");} }
  if(action==="approve-organization"||action==="reject-organization") { const item=state.organizationApplications.find((application)=>application.id===target.dataset.application);if(item){item.status=action==="approve-organization"?"approved":"rejected";addActivity(`Organization ${item.status}`,item.name);saveState();render();showToast(`Organization ${item.status}.`);} }
  if(action==="confirm-dialog"&&pendingConfirm){const callback=pendingConfirm;pendingConfirm=null;dialog.close();callback();}
  if(action==="reset-demo") openConfirm("Reset all demo data?","This erases all changes in this browser and restores the sample records.","Reset demo",()=>{localStorage.removeItem(STORAGE_KEY);state=seedState();ui.feedSearch="";ui.feedCause="all";ui.feedTab="for-you";ui.rosterEvent="";ui.calendarMonth="2026-10";saveState();location.hash="#/dashboard";render();showToast("Demo data restored.");},true);
  if(action==="export-hours") exportHours(); if(action==="export-students") exportStudents(); if(action==="export-roster") exportRoster(target.dataset.event); if(action==="export-activity") exportActivity(); if(action==="export-report") exportReport();
  if(action==="download-ics") downloadCalendar(); if(action==="google-calendar") openGoogleCalendar();
  if(action==="certificate"||action==="print-report"||action==="export-portfolio") { window.print(); showToast("Print view opened. Choose Save as PDF to export."); }
  if(action==="recommendation") showToast("Demo only: no recommendation request was sent.");
  if(action==="download-data") downloadFile("civicshift-my-data.json",JSON.stringify({...studentUser(),verifiedHours:verifiedHoursFor(studentUser().id),pendingHours:state.hours.filter(h=>h.studentId===studentUser().id&&h.status==="pending").reduce((n,h)=>n+Number(h.hours),0),timeCards:state.hours.filter(h=>h.studentId===studentUser().id)},null,2),"application/json");
  if(action==="request-deletion") openConfirm("Request account deletion?","This simulates a deletion request. Your saved data stays in this browser.","Create request",()=>showToast("Deletion request simulated."),true);
  if(action==="inspect-user") { const user=getUser(target.dataset.user);openInfo("Access review",user.name,`${ROLE_LABELS[user.role]} · ${user.email}. Permissions are limited to this role’s records.`); }
});

document.addEventListener("change",(event)=>{
  if(!applySession())return;
  if(event.target.matches("[data-roster-event]")){ui.rosterEvent=event.target.value;location.hash=`#/roster/${ui.rosterEvent}`;}
  if(event.target.matches("[data-student-grade]")){ui.studentGrade=event.target.value;render();}
});

document.addEventListener("submit",(event)=>{
  const form=event.target.closest("[data-form]"); if(!form)return; event.preventDefault(); const data=new FormData(form); const kind=form.dataset.form;
  if(kind==="sign-in"){submitSignIn(form,data);return;}
  if(!applySession()){render();return;}
  if(kind==="submit-code"){runDomainAction({type:"submit-code",signupId:String(data.get("signupId")),code:String(data.get("code"))});return;}
  if(kind==="assess-shift"){runDomainAction({type:"assess-shift",signupId:String(data.get("signupId")),completed:data.has("completed"),tasksCompleted:data.has("tasksCompleted")});return;}
  if(kind==="absence-appeal"){runDomainAction({type:"absence-appeal",absenceId:String(data.get("absenceId")),explanation:String(data.get("explanation"))});return;}
  if(kind==="resolve-absence"){confirmDomain("Finalize this absence review?",{type:"resolve-absence",absenceId:String(data.get("absenceId")),outcome:String(data.get("outcome")),reason:String(data.get("reason"))},"An unexcused outcome deducts 5 reputation points. Excused outcomes remove any previous deduction. Your reason is recorded.");return;}
  if(kind==="correct-hour"){confirmDomain("Correct this time card?",{type:"correct-hour",hourId:String(data.get("hourId")),status:String(data.get("status")),reason:String(data.get("reason"))},"Hours, reputation, quest progress, and school totals will update from the corrected evidence.");return;}
  if(kind==="clock"){runDomainAction({type:"clock",value:String(data.get("value"))});return;}
  if (kind === "filters") {
    resetBoardPage();
    ui.search = String(data.get("search") || "").trim();
    for (const key of ["category", "location", "availability", "sort", "dateRange"]) {
      ui[key] = String(data.get(key) || defaultOpportunityFilters[key]);
    }
    render();
    document.querySelector(".opportunity-filter-panel summary")?.focus({preventScroll:true});
    return;
  }
  if(kind==="profile"){
    if(state.role!=="student")return;
    const candidate=clone(state),user=candidate.users.find(u=>u.id===currentUser().id);
    user.location=String(data.get("location")||"").trim();user.school=String(data.get("school")).trim();user.grade=Number(data.get("grade"));user.requirementName=String(data.get("requirementName")).trim();user.requirementGoal=Number(data.get("requirementGoal"));user.interests=data.getAll("interests").map(String);user.skills=String(data.get("skills")).split(",").map(v=>v.trim()).filter(Boolean);user.availability=String(data.get("availability")).split(";").map(v=>v.trim()).filter(Boolean);user.emergencyContact=String(data.get("emergencyContact")||"").trim();user.privacy=String(data.get("privacy"));user.guardianConsent=data.has("guardianConsent");user.birthDate=String(data.get("birthDate"));
    if(!user.school||!user.birthDate||user.birthDate>state.clock.slice(0,10)||!Number.isFinite(user.requirementGoal)||user.requirementGoal<1||user.requirementGoal>500){showToast("Check your school, birth date, and service goal.");return;}
    const result=act(candidate,{type:"update-game-profile",actorId:user.id,leaderboardOptIn:data.has("leaderboardOptIn"),teamOptIn:data.has("teamOptIn"),leaderboardAlias:String(data.get("leaderboardAlias")||"").trim(),languages:String(data.get("languages")||"").split(",").map(v=>v.trim()).filter(Boolean)});
    if(result.ok){state=candidate;saveState();render();document.querySelector("#workspace")?.focus();}showToast(result.ok?"Profile and matching preferences saved.":result.message);return;
  }
  if(kind==="organizer-profile"){const user=currentUser();user.nonprofitName=String(data.get("nonprofitName")).trim();user.contact=String(data.get("contact")).trim();user.description=String(data.get("description")).trim();saveState();showToast("Organization profile saved.");render();}
  if(kind==="event") handleEventForm(data);
  if(kind==="hours") handleHoursForm(data);
  if(kind==="reflection"){state.reflections.unshift({id:uid("rf"),studentId:studentUser().id,event:String(data.get("event")).trim(),prompt:"What changed because of your service?",body:String(data.get("body")).trim(),date:DEMO_TODAY});saveState();render();showToast("Reflection saved to your portfolio.");}
  if(kind==="broadcast"){const eventItem=getEvent(String(data.get("eventId"))),body=String(data.get("body")).trim(),type=String(data.get("type"));if(!canManage(state,eventItem)){showToast("You can only message your organization’s events.");return;}state.messages.push({id:uid("msg"),eventId:eventItem.id,authorRole:"organizer",author:currentUser().name,body:`${type}: ${body}`,time:"Just now"});addNotification("student",type,`${eventItem.title}: ${body}`,type.includes("Cancel")?"warning":"info",`#/event/${eventItem.id}`);addActivity("Announcement sent",`${eventItem.title} · ${type}`);saveState();form.reset();render();showToast("Announcement sent to the event channel.");}
  if(kind==="message"){const eventItem=getEvent(String(data.get("eventId"))),user=currentUser();state.messages.push({id:uid("msg"),eventId:eventItem.id,authorRole:user.role,author:user.role==="student"?`${user.name.split(" ")[0]} ${(user.name.split(" ")[1]?.[0]||"")}.`:user.name,body:String(data.get("body")).trim(),time:"Just now"});saveState();render();showToast("Question posted publicly to the event channel.");}
  if(kind==="notification-settings"){runDomainAction({type:"update-game-profile",notificationSettings:{inApp:data.has("inApp"),digest:String(data.get("digest")),email:data.has("email"),sms:data.has("sms")}});return;}
});

function handleEventForm(data) {
  const start=String(data.get("start")),end=String(data.get("end")),date=String(data.get("date"));
  if(date<state.clock.slice(0,10)){showToast("Event date cannot be in the past.");return;} if(toMinutes(end)<=toMinutes(start)){showToast("Shift end time must be after the start time.");return;}
  const id=String(data.get("eventId")||""); let item=id?getEvent(id):null; if(!["organizer","admin"].includes(state.role)||(item&&!canManage(state,item))){showToast("You can only edit your organization’s events.");return;}
  const owner=item?getUser(item.orgId):(state.role==="admin"?getUser("org-1"):currentUser());
  if(Number(data.get("capacity")) < (item?.shifts[0].filled || 1)){showToast("Capacity cannot be less than current filled spots or one.");return;}
  const values={orgId:owner.id,organization:item?.organization||owner.nonprofitName,title:String(data.get("title")).trim(),description:String(data.get("description")).trim(),responsibilities:item?.responsibilities||["Support the event team","Follow organizer instructions","Complete check-out"],category:String(data.get("category")),locationType:String(data.get("locationType")),location:String(data.get("location")).trim(),address:String(data.get("address")).trim(),date,createdDate:item?.createdDate||state.clock.slice(0,10),minGrade:Number(data.get("minGrade")),requiredSkills:String(data.get("requiredSkills")).split(",").map((v)=>v.trim()).filter(Boolean),languages:String(data.get("languages")||"English").split(",").map(v=>v.trim()).filter(Boolean),tags:String(data.get("tags")).split(",").map((v)=>v.trim()).filter(Boolean),verifiedOrganizer:Boolean(owner.verified),approvalMode:String(data.get("approvalMode")),recurring:String(data.get("recurring")),status:"active",whatToBring:String(data.get("whatToBring")).trim(),parking:String(data.get("parking")).trim(),contactPerson:currentUser().name,lat:50,lng:50};
  if(item){Object.assign(item,values);const shift=item.shifts[0];Object.assign(shift,{name:String(data.get("shiftName")).trim(),role:String(data.get("shiftRole")).trim(),start,end,capacity:Number(data.get("capacity"))});addActivity("Event updated",item.title);addNotification("student","Event updated",`${item.title} details changed. Review your schedule.`,"warning",`#/event/${item.id}`);}
  else {item={id:uid("evt"),...values,shifts:[{id:uid("sh"),name:String(data.get("shiftName")).trim(),role:String(data.get("shiftRole")).trim(),start,end,capacity:Number(data.get("capacity")),filled:0}]};state.events.unshift(item);addActivity("Event created",item.title);}
  saveState();location.hash="#/events";render();showToast(id?"Event updated and volunteers notified.":"Event created.");
}

function handleHoursForm(data) {
  if(state.role!=="student")return;
  const date=String(data.get("date")),hours=Math.round(Number(data.get("hours"))*4)/4;if(date>state.clock.slice(0,10)){showToast("Hours cannot be submitted for a future date.");return;}if(!Number.isFinite(hours)||hours<=0||hours>12){showToast("Hours must be between 0.25 and 12 per day.");return;}
  const existingDaily=state.hours.filter(h=>h.studentId===studentUser().id&&h.date===date&&!["rejected","disputed"].includes(h.status)).reduce((n,h)=>n+Number(h.hours),0);if(existingDaily+hours>12){showToast("Daily hours cannot exceed 12, including pending entries.");return;}
  const org=state.events.find(e=>e.organization===String(data.get("organization")).trim())?.orgId||null;
  const entry={id:uid("hr"),orgId:org,studentId:studentUser().id,eventId:"manual",organization:String(data.get("organization")).trim(),title:String(data.get("title")).trim(),category:"Community Events",date,hours,status:"pending",approver:"—",updatedAt:new Date().toISOString(),note:String(data.get("note")).trim()};state.hours.unshift(entry);addActivity("Hours submitted",`${studentUser().name} · ${entry.title} · ${hours} hours`,studentUser().name);addNotification("organizer","Hours awaiting review",`${studentUser().name} submitted ${hours} hours.`,"info","#/approvals");saveState();render();showToast("Hours submitted and rounded to the nearest quarter hour.");
}


function openConcernDialog(eventId) { pendingConfirm=()=>{const input=dialog.querySelector("textarea");const reason=input?.value.trim();if(!reason){showToast("Describe the concern before submitting.");return;}state.concerns.unshift({id:uid("co"),eventId,reporter:state.role==="student"?"Confidential student report":currentUser().name,reason,status:"open",createdAt:DEMO_TODAY});addNotification("admin","New safety concern",`${getEvent(eventId)?.title||"Profile"} requires review.`,"warning","#/safety");addActivity("Concern reported",getEvent(eventId)?.title||"Profile","Confidential reporter");saveState();dialog.close();showToast("Concern sent privately to administrators.");};dialogContent.innerHTML=`<span class="dialog-icon">!</span><h2 id="dialog-title">Report a concern</h2><p>Only admins review this report. Leave out medical or personal details.</p><div class="field"><label for="concern-reason">Concern</label><textarea id="concern-reason" maxlength="500" required></textarea></div><div class="dialog-actions"><button class="button button-light" value="cancel">Cancel</button><button class="button button-danger" type="button" data-action="confirm-dialog">Submit concern</button></div>`;dialog.showModal(); }
function openInfo(title,heading,copy){pendingConfirm=null;dialogContent.innerHTML=`<span class="dialog-icon">i</span><h2 id="dialog-title">${esc(title)}</h2><h3>${esc(heading)}</h3><p>${esc(copy)}</p><div class="dialog-actions"><button class="button button-primary" value="cancel">Done</button></div>`;dialog.showModal();}

function exportHours(){downloadFile("civicshift-hours.csv",hoursCSV(state,studentUser().id));showToast("Hour report downloaded.");}

function exportStudents(){downloadFile("civicshift-school-hours.csv",studentCSV(state));showToast("School report downloaded.");}

function exportRoster(eventId){const item=getEvent(eventId);if(!canManage(state,item))return;const rows=state.signups.filter((s)=>s.eventId===eventId).map((s)=>({user:getUser(s.studentId),shift:getShift(item,s.shiftId),status:s.status}));downloadFile("civicshift-roster.csv",["Volunteer,Grade,Shift,Status",...rows.map((r)=>[r.user.name,r.user.grade,r.shift.name,r.status].map(csvCell).join(","))].join("\n"));showToast("Roster downloaded.");}
function exportActivity(){downloadFile("civicshift-audit.csv",["Action,Actor,Record,Time",...state.activity.map((r)=>[r.action,r.actor,r.subject,r.time].map(csvCell).join(","))].join("\n"));showToast("Audit history downloaded.");}
function exportReport(){downloadFile("civicshift-impact.csv",reportCSV(state));showToast("Impact report downloaded.");}
function copyOpportunityCalendar(){
  const fallback=()=>{const input=document.querySelector("#opportunity-calendar-url");input?.focus();input?.select();showToast("Select and copy the calendar link above.");};
  if(!navigator.clipboard?.writeText){fallback();return;}
  navigator.clipboard.writeText(PUBLIC_CALENDAR_URL).then(()=>showToast("Calendar link copied. Paste it into Google Calendar → From URL."),fallback);
}
function downloadCalendar(){downloadFile("civicshift-calendar.ics",calendarFile(state,studentUser().id),"text/calendar");showToast("Calendar file downloaded.");}

function openGoogleCalendar(){const next=state.signups.filter(s=>s.studentId===studentUser().id&&s.status==="approved").filter(s=>{const e=getEvent(s.eventId),sh=getShift(e,s.shiftId);return e?.status==="active"&&sh&&`${e.date}T${sh.start}`>=state.clock;}).sort((a,b)=>{const ae=getEvent(a.eventId),be=getEvent(b.eventId);return `${ae.date}T${getShift(ae,a.shiftId).start}`.localeCompare(`${be.date}T${getShift(be,b.shiftId).start}`);})[0];if(!next){showToast("No approved shift to add.");return;}const e=getEvent(next.eventId),sh=getShift(e,next.shiftId),dates=`${e.date.replaceAll("-","")}T${sh.start.replace(":","")}00/${e.date.replaceAll("-","")}T${sh.end.replace(":","")}00`;window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${dates}&location=${encodeURIComponent(e.address)}&details=${encodeURIComponent(e.description)}`,"_blank","noopener");}

document.addEventListener("click",event=>{
  if(event.target.closest(".skip-link")){event.preventDefault();document.querySelector("#workspace")?.focus();return;}
  const previewedBadge = event.target.closest("[data-personal-badge][data-preview] > summary");
  if (previewedBadge) {
    event.preventDefault();
    delete previewedBadge.parentElement.dataset.preview;
    return;
  }
  if(!applySession())return;
  const story=event.target.closest("[data-story-status]");if(story)runDomainAction({type:"story-status",storyId:story.dataset.storyStatus,status:story.dataset.status});

});
document.addEventListener("pointerover", event => {
  if (event.pointerType !== "mouse") return;
  const badge = event.target.closest("[data-personal-badge]");
  if (!badge || badge.open || badge.contains(event.relatedTarget)) return;
  badge.dataset.preview = "";
  badge.open = true;
});
document.addEventListener("pointerout", event => {
  if (event.pointerType !== "mouse") return;
  const badge = event.target.closest("[data-personal-badge][data-preview]");
  if (!badge || badge.contains(event.relatedTarget)) return;
  delete badge.dataset.preview;
  badge.open = false;
});
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape" || document.querySelector("dialog[open]"))return;
  const badge = document.activeElement?.closest("[data-personal-badge][open]") ||
    document.querySelector("[data-personal-badge][data-preview]");
  if (badge) {
    delete badge.dataset.preview;
    badge.open = false;
    return;
  }
  const opened=document.querySelector(".portal-menu[open], .alerts-menu[open]");
  if(opened){opened.open=false;opened.querySelector("summary")?.focus();}
});
document.addEventListener("click",event=>{document.querySelectorAll(".portal-menu[open], .alerts-menu[open]").forEach(menu=>{if(!menu.contains(event.target))menu.open=false;});});
let browsePosition = null;
window.addEventListener("hashchange", event => {
  const previous = new URL(event.oldURL).hash;
  const next = location.hash;
  if (/^#\/explore(?:\/|$)/.test(previous) && /^#\/event\//.test(next)) {
    const choices = [...app.querySelectorAll("a[href]")].filter(link => link.hash === next);
    browsePosition = {hash: previous, brief: next, y: window.scrollY,
      index: Math.max(0, choices.indexOf(document.activeElement))};
  }
  const boardTurn = /^#\/explore(?:\/board(?:\/\d+)?)?$/.test(previous) && /^#\/explore(?:\/board(?:\/\d+)?)?$/.test(next);
  const turnDirection = boardTurn ? document.activeElement?.dataset.boardTurn : null;
  render();
  if (boardTurn) {
    const enabled = [...app.querySelectorAll("a[data-board-turn]")];
    (enabled.find(link => link.dataset.boardTurn === turnDirection) || enabled[0] || document.querySelector("#workspace"))?.focus({preventScroll:true});
    return;
  }
  if (browsePosition?.hash === next && browsePosition.brief === previous) {
    const choices = [...app.querySelectorAll("a[href]")].filter(link => link.hash === previous);
    (choices[browsePosition.index] || document.querySelector("#workspace"))?.focus({preventScroll:true});
    window.scrollTo({top:browsePosition.y, behavior:"instant"});
    browsePosition = null;
  } else {
    document.querySelector("#workspace")?.focus({preventScroll:true});
    window.scrollTo({top:0, behavior:"instant"});
  }
});
window.addEventListener("storage",event=>{if(event.key===STORAGE_KEY){state=loadState();render();}});
installAssistant({getState:()=>{applySession();return state;},runAction:runDomainAction});
installEventCarousel();
installPhotoGaze();
installOpportunitySwipes({
  getView:()=>{if(!session||routeInfo().route!=="explore")return null;const id=routeInfo().id;return id==="calendar"||id==="map"?id:"cards";},
  navigate:view=>{location.hash=view==="cards"?boardRoute(ui.boardPage||1):`#/explore/${view}`;}
});
if(!location.hash)history.replaceState(null,"",session?"#/dashboard":"#/login");
saveState();render();
