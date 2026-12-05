import test from "node:test";
import assert from "node:assert/strict";
import {navigationRoutes, workspaceNav} from "../dist/navigation.js";

const shared = ["dashboard", "explore", "about", "help", "notifications"];
const rolePages = {
  student: ["calendar", "progress", "leaderboard", "hours", "portfolio", "profile"],
  organizer: ["events", "approvals", "roster", "communications", "reports", "profile"],
  admin: ["stories", "events", "roster", "communications", "approvals", "people", "safety", "reports", "activity"],
  counselor: ["students"],
};

function routeLinks(markup) {
  return [...markup.matchAll(/<a\b([^>]*\bhref="#\/([^"]+)"[^>]*)>/g)]
    .map(([, attributes, route]) => ({route, attributes}));
}

function openGroup(markup) {
  const groups = [...markup.matchAll(/<details\b(?=[^>]*\bname="workspace-sections")([^>]*)>([\s\S]*?)<\/details>/g)];
  const open = groups.filter(([, attributes]) => /\bopen(?:\s|=|$)/.test(attributes));
  assert.equal(open.length, 1, "exactly one workflow is expanded on entry");
  return open[0][2];
}

test("every workflow describes its contents before it is opened", () => {
  for (const role of Object.keys(rolePages)) {
    const nav = workspaceNav(role, "dashboard");
    const summaries = [...nav.matchAll(/<details\b(?=[^>]*\bname="workspace-sections")[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/g)];
    assert.ok(summaries.length >= 2 && summaries.length <= 4, role);
    for (const [, summary] of summaries) {
      const title = summary.match(/<strong>([^<]+)<\/strong>/)?.[1];
      const preview = summary.match(/<small>([^<]+)<\/small>/)?.[1];
      assert.ok(title && preview && title !== preview, role + " workflow summary");
    }
  }
});

test("each role keeps its routes and gets a single header link per destination", () => {
  for (const [role, specific] of Object.entries(rolePages)) {
    const pages = [...shared, ...specific];
    const legacyAliases = role === "counselor" ? ["reports"] : [];
    assert.deepEqual(navigationRoutes(role).sort(), [...pages, "event", ...legacyAliases].sort(), role);
    const header = workspaceNav(role, "dashboard");
    assert.deepEqual(routeLinks(header).map(link => link.route).sort(), pages.sort(), role);
    const disclosure = header.match(/<details\b([^>]*)>/)?.[1];
    assert.ok(disclosure, "the workspace provides a disclosure");
    assert.doesNotMatch(disclosure, /\bopen\b/, "the header starts compact");
    openGroup(header);
  }
});

test("selecting a destination opens its workflow and marks the exact current page", () => {
  for (const [role, specific] of Object.entries(rolePages)) {
    for (const page of [...specific, "about", "help", "notifications"]) {
      const header = workspaceNav(role, page);
      const current = routeLinks(header).filter(link => link.attributes.includes('aria-current="page"'));
      assert.deepEqual(current.map(link => link.route), [page], role + "/" + page);
      assert.ok(routeLinks(openGroup(header)).some(link => link.route === page));
    }
  }
});

test("nested screens and the legacy counselor report identify their parent destination", () => {
  for (const [role, route, parent] of [
    ["student", "#/explore/map", "explore"],
    ["student", "#/event/evt-garden", "explore"],
    ["organizer", "#/events/edit/evt-garden", "events"],
    ["counselor", "#/reports", "students"],
  ]) {
    const main = workspaceNav(role, route);
    const current = routeLinks(main).filter(link => link.attributes.includes('aria-current="location"'));
    assert.deepEqual(current.map(link => link.route), [parent]);
    if (parent !== "explore") assert.ok(routeLinks(openGroup(main)).some(link => link.route === parent));
  }
});

test("identity, unread updates and account controls are available to every role", () => {
  for (const role of Object.keys(rolePages)) {
    const nav = workspaceNav(role, "notifications", {name: "Maya <Team>", unread: 3, dark: true});
    assert.match(nav, /Maya &lt;Team&gt;/);
    assert.doesNotMatch(nav, /<Team>/);
    assert.match(nav, /\bunread\b/i);
    assert.match(nav, /\bdata-assistant-open\b/);
    assert.match(nav, /\bdata-action="toggle-dark"/);
    assert.match(nav, /light mode/i);
    assert.match(nav, /\bdata-action="sign-out"/);
    assert.match(workspaceNav(role, "help", {dark: false}), /dark mode/i);
  }
});
