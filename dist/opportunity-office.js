const NOTES_PER_BOARD = 6;

export function boardRoute(page) {
  return page > 1 ? `#/explore/board/${page}` : "#/explore";
}

export function boardPage(events, requestedPage) {
  const pages = Math.max(1, Math.ceil(events.length / NOTES_PER_BOARD));
  const requested = /^\d+$/.test(requestedPage ?? "") ? Number(requestedPage) : 1;
  const page = Math.min(pages, Math.max(1, requested));
  const start = (page - 1) * NOTES_PER_BOARD;
  return {page, pages, start, total:events.length, notes:events.slice(start, start + NOTES_PER_BOARD)};
}

export function officeScene(board, renderNote, savedOnly) {
  const {page, pages, start, total, notes} = board;
  const range = notes.length === 1 ? String(start + 1) : `${start + 1}–${start + notes.length}`;
  const count = pages > 1 ? `${range} of ${total} fictional opportunities` : `${total} fictional ${total === 1 ? "opportunity" : "opportunities"}`;
  const pageControl = (label, direction, enabled) => enabled
    ? `<a href="${boardRoute(page + direction)}" data-board-turn="${direction}" aria-label="${label} notes">${label}</a>`
    : `<button type="button" disabled aria-label="${label} notes">${label}</button>`;

  return `<section class="volunteer-office" aria-label="Opportunity results">
    <div class="office-scene" data-office-gaze>
      <div class="office-interior">
        <div class="office-window" aria-hidden="true"></div>
        <section class="office-board-zone" aria-label="Opportunity bulletin board">
          <div class="office-board-surface"><div class="office-notes">
            ${notes.length ? notes.map(renderNote).join("") : `<div class="office-empty"><h2>${savedOnly ? "No saved matches" : "No matching opportunities"}</h2><p>Change your search or filters.</p></div>`}
          </div></div>
        </section>
        <nav class="office-desk" aria-label="On the desk">
          <a class="office-object office-calendar" href="#/explore/calendar" aria-label="Open the opportunity calendar">
            <img src="assets/opportunities/originals/calendar.webp" alt="" draggable="false"></a>
          <a class="office-object office-map" href="#/explore/map" aria-label="Open the opportunity map">
            <img src="assets/opportunities/originals/map.webp" alt="" draggable="false"></a>
        </nav>
      </div>
    </div>
    <div class="office-footer"><p aria-live="polite">${count}</p><a class="office-credits" href="photo-credits.html">Photo credits</a>
      ${pages > 1 ? `<nav class="office-pager" aria-label="Bulletin board pages">
        ${pageControl("Previous", -1, page > 1)}<span aria-label="Page ${page} of ${pages}">${page} / ${pages}</span>${pageControl("Next", 1, page < pages)}
      </nav>` : ""}</div>
  </section>`;
}
