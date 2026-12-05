export const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
export function commonNav(role, route, menu = "") {
  const links = [["dashboard", "Dashboard"], ["explore", "Opportunities"]];
  return `<header class="service-header"><div class="service-header-inner">
    <a class="community-brand" href="#/dashboard"><span class="brand-mark" aria-hidden="true">✳</span> CivicShift</a>
    <nav class="service-links" aria-label="Primary">${links.map(([id, label]) =>
      `<a href="#/${id}" ${route === id ? 'aria-current="page"' : ""}><span>${label}</span></a>`).join("")}</nav>
    ${menu}
  </div></header>`;
}

export function publishedStoriesByEvent(stories) {
  const byEvent = new Map();
  for (const story of stories) {
    if (story.status !== "published") continue;
    for (const eventId of story.eventIds) {
      if (!byEvent.has(eventId)) byEvent.set(eventId, []);
      byEvent.get(eventId).push(story);
    }
  }
  return byEvent;
}

export function storiesView(state) {
  return `<div class="page-head"><div><h1>Community stories</h1><p>Publish or hide the fictional stories shown on related opportunity pages.</p></div></div><section class="grid grid-2">${state.stories.map(story => `<article class="card"><span class="tag">${escapeHTML(story.status)}</span><h2>${escapeHTML(story.title)}</h2><p>${escapeHTML(story.publisher)} · ${escapeHTML(story.locality)}</p><button class="button button-primary" data-story-status="${escapeHTML(story.id)}" data-status="${story.status === "published" ? "hidden" : "published"}">${story.status === "published" ? "Hide story" : "Publish story"}</button></article>`).join("")}</section>`;
}
