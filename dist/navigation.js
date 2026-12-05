import {escapeHTML} from "./community.js?v=16";
import {ROLE_LABELS} from "./data.js";

const notifications = ["notifications", "Notifications"];

function accountGroup(preview, links = []) {
  return {
    title: "Help & account",
    preview,
    links: [...links, ["help", "Help Center"], ["about", "About CivicShift"]],
    accountTools: true,
  };
}

const workspaces = {
  student: {
    trigger: "My service",
    hint: "Schedule, hours & goals",
    groups: [
      {
        title: "Schedule",
        preview: "My shifts, availability and updates",
        links: [
          ["calendar", "My calendar"],
          ["profile", "Profile & availability"],
          notifications,
        ],
      },
      {
        title: "Progress & hours",
        preview: "Time cards, goals and recognition",
        links: [
          ["hours", "Hours & time cards"],
          ["progress", "Progress"],
          ["portfolio", "Portfolio"],
          ["leaderboard", "Leaderboard"],
        ],
      },
      accountGroup("Help center, assistant and settings"),
    ],
  },
  organizer: {
    trigger: "Organizer tools",
    hint: "Events & volunteers",
    groups: [
      {
        title: "Events & volunteers",
        preview: "Shifts, attendance and announcements",
        links: [
          ["events", "Events & shifts"],
          ["roster", "Check-in"],
          ["communications", "Announcements"],
        ],
      },
      {
        title: "Approvals & reports",
        preview: "Signup requests, time cards and reports",
        links: [
          ["approvals", "Signups & hours"],
          ["reports", "Impact report"],
        ],
      },
      accountGroup("Organization profile, notifications and help", [
        ["profile", "Organization profile"],
        notifications,
      ]),
    ],
  },
  admin: {
    trigger: "Administration",
    hint: "Reviews & oversight",
    groups: [
      {
        title: "Event management",
        preview: "Event listings, attendance and updates",
        links: [
          ["events", "Events & shifts"],
          ["roster", "Attendance"],
          ["stories", "Community stories"],
          ["communications", "Announcements"],
        ],
      },
      {
        title: "Reviews",
        preview: "Approvals, access and reported concerns",
        links: [
          ["approvals", "Approvals"],
          ["people", "People & access"],
          ["safety", "Reported concerns"],
        ],
      },
      {
        title: "Reports & activity",
        preview: "Platform reports and audit history",
        links: [
          ["reports", "Platform reports"],
          ["activity", "Activity log"],
        ],
      },
      accountGroup("Notifications, help and settings", [notifications]),
    ],
  },
  counselor: {
    trigger: "School tools",
    hint: "Hours & reports",
    aliases: {reports: "students"},
    groups: [
      {
        title: "School service",
        preview: "Student hours, goal progress and exports",
        links: [
          ["students", "Student hours"],
        ],
      },
      accountGroup("Notifications, help and settings", [notifications]),
    ],
  },
};

export function navigationRoutes(role) {
  if (!Object.hasOwn(workspaces, role)) return [];
  const {groups, aliases = {}} = workspaces[role];
  const destinations = groups.flatMap(group => group.links.map(([id]) => id));
  return ["dashboard", "explore", "event", ...destinations, ...Object.keys(aliases)];
}

const iconPaths = {
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  workspace: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M9 9.5v10"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
};
function icon(key) {
  return `<svg class="${key === "chevron" ? "workspace-chevron" : "workspace-icon"}" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[key]}</svg>`;
}

export function workspaceNav(role, route, {name = "", dark = false, unread = 0} = {}) {
  if (!Object.hasOwn(workspaces, role)) return "";
  const {trigger, hint, groups, aliases = {}} = workspaces[role];
  const [base = "dashboard", child] = String(route || "").replace(/^#?\/?/, "").split("/").filter(Boolean);
  const parent = base === "event" || base === "community" ? "explore" : base;
  const destination = Object.hasOwn(aliases, parent) ? aliases[parent] : parent;
  const current = id => id !== destination ? "" : ` aria-current="${child || base !== destination ? "location" : "page"}"`;
  const activeGroup = groups.findIndex(group => group.links.some(([id]) => id === destination));
  const count = Number.isSafeInteger(unread) && unread > 0 ? unread : 0;
  const badge = count ? `<span class="workspace-unread">${count}<span class="sr-only"> unread</span></span>` : "";
  const tools = `<div class="workspace-actions">
    <button type="button" data-assistant-open>Demo assistant</button>
    <button type="button" data-action="toggle-dark"><span data-theme-label>${dark ? "Light" : "Dark"} mode</span></button>
    <button type="button" data-action="sign-out">Sign out</button>
  </div>`;

  const sections = groups.map((group, index) => {
    const links = group.links.map(([id, label]) => `<a class="workspace-destination" href="#/${id}"${current(id)}><span>${escapeHTML(label)}</span>${id === "notifications" ? badge : ""}</a>`).join("");
    return `<details class="workspace-group" name="workspace-sections"${index === Math.max(activeGroup, 0) ? " open" : ""}${index === activeGroup ? " data-current" : ""}>
      <summary><span class="workspace-group-copy"><strong>${escapeHTML(group.title)}</strong><small>${escapeHTML(group.preview)}</small></span>${icon("chevron")}</summary>
      <div class="workspace-group-links">${links}</div>
      ${group.accountTools ? tools : ""}
    </details>`;
  }).join("");

  return `<header class="workspace-header"><div class="workspace-header-inner">
    <a class="workspace-home" href="#/dashboard"${current("dashboard")}>
      <span class="brand-mark" aria-hidden="true">✳</span><span class="workspace-brand">CivicShift</span><span class="workspace-home-cue">Home</span>
    </a>
    <nav class="workspace-primary" aria-label="Primary">
      <a class="workspace-discover" href="#/explore"${current("explore")} aria-labelledby="workspace-explore-label" aria-describedby="workspace-explore-hint">
        ${icon("compass")}<span class="workspace-link-copy"><span id="workspace-explore-label">Opportunities</span><small id="workspace-explore-hint">Find volunteer shifts</small></span>
      </a>
      <details class="workspace-menu"${activeGroup >= 0 ? " data-current" : ""}>
        <summary class="workspace-trigger" aria-labelledby="workspace-trigger-label" aria-describedby="workspace-trigger-hint">
          ${icon("workspace")}<span class="workspace-link-copy"><span id="workspace-trigger-label">${trigger}</span><small id="workspace-trigger-hint">${escapeHTML(hint)}</small></span>${icon("chevron")}
        </summary>
        <div class="workspace-panel">
          <div class="workspace-identity"><strong>${escapeHTML(name)}</strong><span>${escapeHTML(ROLE_LABELS[role])}</span></div>
          ${sections}
        </div>
      </details>
    </nav>
  </div></header>`;
}
