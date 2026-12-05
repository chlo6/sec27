export function officeScene(events, renderNote, savedOnly) {
  const count = `${events.length} fictional ${events.length === 1 ? "opportunity" : "opportunities"}`;

  return `<section class="volunteer-office" aria-label="Opportunity results">
    <section class="office-board-surface" aria-label="Opportunity bulletin board">
      <nav class="board-tools" aria-label="Calendar and map">
        <a class="board-tool board-tool-calendar" href="#/explore/calendar" aria-label="Open the opportunity calendar">
          <img src="assets/opportunities/originals/calendar.webp" width="778" height="640" alt="" draggable="false">
        </a>
        <a class="board-tool board-tool-map" href="#/explore/map" aria-label="Open the opportunity map">
          <img src="assets/opportunities/originals/map.webp" width="840" height="426" alt="" draggable="false">
        </a>
      </nav>
      <div class="office-notes">
        ${events.length ? events.map(renderNote).join("") : `<div class="office-empty"><h2>${savedOnly ? "No saved matches" : "No matching opportunities"}</h2><p>Change your search or filters.</p></div>`}
      </div>
    </section>
    <div class="office-footer"><p aria-live="polite">${count}</p><a class="office-credits" href="photo-credits.html">Photo credits</a></div>
  </section>`;
}
