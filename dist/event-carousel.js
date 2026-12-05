// Home-page "Upcoming events" conveyor: a slow, looping row of event cards.
// The page re-renders with innerHTML, so the loop position is kept on a
// module clock and restored through a negative animation-delay.

const SECONDS_PER_CARD = 6;

const EVENT_ART = {
  "evt-garden": "garden",
  "evt-math": "math",
  "evt-pantry": "pantry",
  "evt-tech": "tech",
  "evt-shelter": "shelter",
  "evt-wellness": "wellness",
  "evt-creek": "creek",
  "evt-books": "books",
  "evt-market": "market",
  "evt-repair": "repair",
};
const CATEGORY_ART = {
  "Environment & Sustainability": "garden",
  "Education & Tutoring": "math",
  "Food Banks & Homelessness": "pantry",
  "STEM & Technology": "tech",
  "Animal Welfare": "shelter",
  "Healthcare & Community Wellness": "wellness",
  "Senior Support": "tech",
};

const esc = (value = "") => String(value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[c]);
const shortDate = (date) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
const time = (t) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(`2026-01-01T${t}:00`));

export function eventArtName(event, fallback = "garden") {
  if (Object.hasOwn(EVENT_ART, event.id)) return EVENT_ART[event.id];
  return Object.hasOwn(CATEGORY_ART, event.category) ? CATEGORY_ART[event.category] : fallback;
}

/** Credited photographs shared with the Opportunities gallery (see photo-credits.html). */
export function eventArt(event) {
  return `assets/opportunities/originals/${eventArtName(event, "community")}.webp`;
}

/** Active events with at least one shift starting at or after the demo clock, soonest first. */
export function upcomingEvents(events, clock) {
  return events
    .map((event) => ({ event, shifts: (event.shifts || []).filter((s) => `${event.date}T${s.start}` >= clock) }))
    .filter(({ event, shifts }) => event.status === "active" && shifts.length)
    .sort((a, b) => `${a.event.date}T${a.shifts[0].start}`.localeCompare(`${b.event.date}T${b.shifts[0].start}`));
}

const loop = { startedAt: Date.now(), pausedAt: null, pausedTotal: 0 };
const elapsedSeconds = (now = Date.now()) => ((loop.pausedAt ?? now) - loop.startedAt - loop.pausedTotal) / 1000;

function card({ event, shifts }, duplicate) {
  const spots = shifts.reduce((n, s) => n + Math.max(s.capacity - s.filled, 0), 0);
  const hidden = duplicate ? ' aria-hidden="true" tabindex="-1"' : "";
  return `<a class="ec-card" href="#/event/${esc(event.id)}"${hidden}>
    <img class="ec-art" src="${eventArt(event)}" alt="" width="800" height="540" loading="lazy" decoding="async">
    <span class="ec-body"><span class="ec-tag">${esc(event.category)}</span>
    <strong class="ec-title">${esc(event.title)}</strong>
    <span class="ec-meta">${shortDate(event.date)} · ${time(shifts[0].start)}</span>
    <span class="ec-meta">${esc(event.organization)}</span>
    <span class="ec-spots${spots ? "" : " full"}">${spots ? `${spots} ${spots === 1 ? "spot" : "spots"} left` : "Waitlist"}</span></span></a>`;
}

export function eventCarousel(events, clock, { allLink = true } = {}) {
  const items = upcomingEvents(events, clock);
  if (!items.length) return "";
  const duration = items.length * SECONDS_PER_CARD;
  const delay = -(elapsedSeconds() % duration).toFixed(2);
  const paused = loop.pausedAt !== null;
  return `<section class="ec" aria-labelledby="ec-heading" data-opportunity-swipe-ignore>
    <div class="ec-head"><h2 id="ec-heading">Upcoming events</h2>
      <div class="ec-head-actions"><a class="ec-credits" href="photo-credits.html">Photo credits</a><button class="button button-light ec-toggle" type="button" data-carousel-toggle aria-pressed="${paused}">${paused ? "Play" : "Pause"}</button>${allLink ? '<a class="button button-link" href="#/explore">All opportunities →</a>' : ""}</div></div>
    <div class="ec-viewport${paused ? " paused" : ""}">
      <div class="ec-track" style="animation-duration:${duration}s;animation-delay:${delay}s">${items.map((i) => card(i, false)).join("")}${items.map((i) => card(i, true)).join("")}</div>
    </div></section>`;
}

/** One delegated handler for the Pause/Play button; survives re-renders. */
export function installEventCarousel(root = document) {
  root.addEventListener("click", (e) => {
    const button = e.target.closest?.("[data-carousel-toggle]");
    if (!button) return;
    const now = Date.now();
    if (loop.pausedAt === null) loop.pausedAt = now;
    else { loop.pausedTotal += now - loop.pausedAt; loop.pausedAt = null; }
    const paused = loop.pausedAt !== null;
    button.textContent = paused ? "Play" : "Pause";
    button.setAttribute("aria-pressed", String(paused));
    button.closest(".ec")?.querySelector(".ec-viewport")?.classList.toggle("paused", paused);
  });
}
