export function installAvailabilityDrag(grid, applyRange) {
  const daySelector = "[data-availability-day]";
  const days = [...grid.querySelectorAll(daySelector)];
  let drag = null;

  function dateAtPointer(event) {
    const cell = grid.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest(daySelector);
    return grid.contains(cell) ? cell.dataset.availabilityDay : null;
  }

  function clearDrag() {
    drag = null;
    for (const day of days) delete day.dataset.availabilityPreview;
  }

  grid.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" || !event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const button = event.target.closest('[data-action="toggle-availability"]');
    if (!button) return;
    drag = { pointerId: event.pointerId, start: button.dataset.date, end: null, unavailable: button.getAttribute("aria-pressed") === "false" };
  });

  grid.addEventListener("pointermove", event => {
    if (drag?.pointerId !== event.pointerId) return;
    if (!(event.buttons & 1)) { clearDrag(); return; }
    const end = dateAtPointer(event);
    if (!end || end === drag.end || (end === drag.start && !drag.end)) return;
    if (!grid.hasPointerCapture(event.pointerId)) grid.setPointerCapture(event.pointerId);
    drag.end = end;
    const [first, last] = [drag.start, end].sort();
    for (const day of days) {
      const date = day.dataset.availabilityDay;
      if (first <= date && date <= last) {
        day.dataset.availabilityPreview = drag.unavailable ? "block" : "clear";
      } else {
        delete day.dataset.availabilityPreview;
      }
    }
  });

  grid.addEventListener("pointerup", event => {
    if (drag?.pointerId !== event.pointerId) return;
    const { start, end, unavailable } = drag;
    const releaseDate = end && dateAtPointer(event);
    clearDrag();
    if (!releaseDate) return;
    const [first, last] = [start, releaseDate].sort();
    applyRange(days.map(day => day.dataset.availabilityDay).filter(date => first <= date && date <= last), unavailable, releaseDate);
  });

  grid.addEventListener("pointerleave", event => {
    if (drag?.pointerId === event.pointerId && !grid.hasPointerCapture(event.pointerId)) clearDrag();
  });
  grid.addEventListener("pointercancel", clearDrag);
  grid.addEventListener("lostpointercapture", clearDrag);
  grid.addEventListener("keydown", event => {
    if (event.key === "Escape" && drag) clearDrag();
  });
}
