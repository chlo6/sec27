import {escapeHTML} from "./community.js?v=15";
import {eventArtName} from "./event-carousel.js?v=2";

const opportunityPhotoSubjects = {
  garden: "Gardeners tending plants in a community vegetable bed",
  math: "A tutor pointing to a student’s math worksheet",
  pantry: "A gloved food bank volunteer packing a box",
  tech: "An older adult using a laptop from an armchair by a window",
  shelter: "A volunteer holding a small dog at an animal shelter’s intake desk",
  wellness: "A health educator discussing nutrition beside a table of food samples",
  creek: "Young volunteers collecting litter at the Clear Creek Greenway",
  books: "A librarian reading a picture book to a group of children",
  market: "Volunteers handing out apples at a produce distribution table",
  repair: "Repair café volunteers and visitors working on electronics at a shared table",
  community: "A student speaking with volunteers at an outdoor community fair",
};

export function opportunityPhoto(event) {
  return `assets/opportunities/originals/${eventArtName(event, "community")}.webp`;
}
export function opportunityPhotoAlt(event) {
  return opportunityPhotoSubjects[eventArtName(event, "community")] || "Community volunteering";
}

function galleryItem(event) {
  const title = escapeHTML(event.title);
  return `<article class="gallery-item">
    <a href="#/event/${encodeURIComponent(event.id)}" aria-label="Open brief for ${title}">
      <img src="${opportunityPhoto(event)}" alt="${escapeHTML(opportunityPhotoAlt(event))}" width="800" height="540" decoding="async" draggable="false">
      <h2>${title}</h2>
    </a>
  </article>`;
}

export function opportunityGallery(events, savedOnly) {
  const count = `${events.length} fictional ${events.length === 1 ? "opportunity" : "opportunities"}`;
  return `<section class="photo-results" aria-label="Opportunity results">
    <div class="gallery-summary"><p aria-live="polite">${count}</p><a href="photo-credits.html">Photo credits</a></div>
    ${events.length
      ? `<div class="opportunity-gallery">${events.map(galleryItem).join("")}</div>`
      : `<div class="empty"><div><h2>${savedOnly ? "No saved matches" : "No matching opportunities"}</h2><p>Change your search or filters.</p></div></div>`}
  </section>`;
}

export function opportunityViewLinks(view) {
  const destinations = [
    ["grid", "Gallery", "#/explore"],
    ["calendar", "Calendar", "#/explore/calendar"],
    ["map", "Map", "#/explore/map"],
  ];
  return `<nav class="opportunity-view-tabs" data-opportunity-views aria-label="Opportunity view">
    ${destinations.map(([key, label, href]) => `<a href="${href}"${key === view ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
  </nav>`;
}
