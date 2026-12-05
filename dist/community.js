export const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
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
