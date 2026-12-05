import {escapeHTML} from "./community.js?v=15";
import {eventArtName} from "./event-carousel.js?v=2";

const iconShapes = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M7.5 3v4m9-4v4m-13 3.5h17m-12.5 4h2m4 0h2"/>',
  map: '<path d="m3.5 5.5 5.5-2 6 2 5.5-2v15l-5.5 2-6-2-5.5 2zm5.5-2v15m6-13v15"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  filter: '<path d="M3 7h4m6 0h8M3 17h10m6 0h2"/><circle cx="10" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  saved: '<path d="M7 3.5h10a1 1 0 0 1 1 1v16l-6-4-6 4v-16a1 1 0 0 1 1-1Z"/>',
  arrow: '<path d="M4.5 12h14m-5.5-6 6 6-6 6"/>',
};

export function opportunityIcon(name) {
  return `<svg class="opportunity-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconShapes[name]}</svg>`;
}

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

export function flowArrow() {
  return `<span class="flow-arrow" aria-hidden="true">${opportunityIcon("arrow")}${opportunityIcon("arrow")}</span>`;
}

function galleryItem(event) {
  const title = escapeHTML(event.title);
  return `<article class="gallery-item">
    <a href="#/event/${encodeURIComponent(event.id)}" aria-label="Open brief for ${title}">
      <img src="${opportunityPhoto(event)}" alt="${escapeHTML(opportunityPhotoAlt(event))}" width="800" height="540" decoding="async" draggable="false">
      <div class="gallery-card-footer flow-label">
        <h2>${title}</h2>
        ${flowArrow()}
      </div>
    </a>
  </article>`;
}

export function opportunityGallery(events, savedOnly) {
  const count = `${events.length} ${events.length === 1 ? "opportunity" : "opportunities"}`;
  return `<section class="photo-results" aria-label="Opportunity results">
    <div class="gallery-summary"><p aria-live="polite">${count}</p></div>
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
    ${destinations.map(([key, label, href]) => `<a href="${href}"${key === view ? ' aria-current="page"' : ""}>${opportunityIcon(key)}${label}</a>`).join("")}
  </nav>`;
}
