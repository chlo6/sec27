# CivicShift

An original, buildless gamified volunteer coordination prototype for the team's FBLA website project. Students discover local needs, register for shifts, and track organizer-verified service. All stories, organizations, people, and activity are fictional demo content.

## Open the website from GitHub

**[Open CivicShift →](https://chlo6.github.io/sec27/)**

GitHub Pages is enabled and the site is live. No download, terminal, or local server is needed. From the [repository home](https://github.com/chlo6/sec27), click **Open CivicShift** in this README. After the first successful deployment, you can also open **Deployments → github-pages → View deployment**.

### Deployment settings (already configured)

1. Open [Settings → Pages](https://github.com/chlo6/sec27/settings/pages).
2. Under **Build and deployment → Source**, select **GitHub Actions**. The workflow is already included; do not create another one.
3. Open [Actions → Deploy CivicShift to GitHub Pages](https://github.com/chlo6/sec27/actions/workflows/pages.yml).
4. Select **Run workflow**, choose **main**, and run it. If a run previously failed before Pages was enabled, rerun it.
5. Wait for both jobs to turn green, then open the website link above. The address will not serve the app until this setup and the first deployment succeed.

After setup, each push to `main` runs the regression tests and publishes only `dist/` when they pass. Manual deployment is also available from Actions. GitHub hosts the website; your computer does not need to stay on.

Each visitor has separate browser-local demo records. Your teammate can explore the same interface and fictional starting data, but registrations and profile edits do not sync between your browsers.

## Opportunities calendar

Open **Opportunities → Calendar**, or use the [direct calendar link](https://chlo6.github.io/sec27/portal.html#/explore/calendar). Browse months, expand **Filters & sort**, and select a shift to review its details. Desktop uses a month grid and small screens use a date list. A shift is marked new if it was posted within seven days of the demo clock. Your personal calendar shows registered shifts.

To add all published opportunities to Google Calendar:

1. Expand **Add opportunities to your calendar** and select **Copy link**.
2. On a computer, open Google Calendar and choose **Other calendars → + → From URL**.
3. Paste `https://chlo6.github.io/sec27/opportunities.ics` and select **Add calendar**. [Google's instructions](https://support.google.com/calendar/answer/37100?hl=en).

The feed uses the original fictional October–November 2026 dates and Pacific time. It includes all published source opportunities, independent of personal filters; it does not register anyone or share browser-only edits or personal records. Google controls when subscribed feeds refresh. Downloading `.ics` is a one-time import, not a subscription.

For team updates, edit the published event data in `dist/data.js` or `dist/community-data.js`, retain event/shift IDs, set `updatedAt` or `updatedDate` when changing existing events, and run `npm run generate:calendar`. Keep canceled events marked `canceled` to publish their cancellation. Commit the sources and generated feed; GitHub Pages also regenerates the feed before deploying.

## Run locally

```bash
npm run preview
```

Open **http://127.0.0.1:4173**. Requires Python 3; no installation or build step is needed. Alternatively run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`.

The site opens a sign-in form when this tab has no session. Signing in opens one next step based on the account’s shifts or review queue, or continues to an allowed deep link such as `portal.html#/event/evt-garden`. Serve over HTTP; ES modules do not work reliably with `file://`.

## Test accounts and sign-in

All accounts use the public test password **`password123`**. To change accounts, open your role menu, expand **Help & account**, and choose **Sign out**.

| Username | Role | Profile |
| --- | --- | --- |
| `user123` | Student | Maya Chen |
| `organizer123` | Organizer | Nina Alvarez |
| `admin123` | Admin | Avery Morgan |
| `counselor123` | Counselor | Dr. Lena Morris |
| `user456` | Student | Jordan Patel |
| `user789` | Student | Eli Brooks |
| `organizer456` | Organizer | Marcus Lee |

The sign-in form rejects incorrect credentials and opens the account's permitted screens. The tab session survives reloads and is cleared by Sign out. This is a prototype role-selection flow, not real authentication: credentials and all fictional records are client-side. The app stores only the account identity in sessionStorage, never the entered password. Saved service records stay in localStorage. No real account or private data should depend on these checks.

In Opportunities, use the **Gallery**, **Calendar**, and **Map** links to choose a view. Swipe left to move through the views in that order or right to go back. Vertical scrolling and pinch zoom are supported.

## After sign-in

Each dashboard leads with one action and shows where it fits in the service process. For the student walkthrough, sign in as Maya, choose **Prepare for your shift**, read the meeting details, and confirm readiness. The dashboard then shows what to do on arrival. The schedule, hours, badges, and school goal are under **My schedule and progress**.

Organizers see attendance or a review task for their own events. Admins see the next oversight task. Counselors see progress for their school. The overview below each task expands for the full dashboard.

## Opportunities and personal quests

The **Gallery** shows all matching opportunities in one scrollable grid. Each photograph has a short title. Select the photograph or title to read the volunteer brief, check dates and eligibility, or save the opportunity. Use **Calendar** to browse shifts by date and **Map** to browse by location. The photographers and licenses are listed in the [photo credits](https://chlo6.github.io/sec27/photo-credits.html).

Search, filters, and saved opportunities carry across all three views. Published community stories appear on related event pages and are included in keyword search. Use **Saved only** to find bookmarked opportunities. Previously saved quests carry over as bookmarks for their linked events.

The header has one **CivicShift Home** link and one **Opportunities** link for every role. The third control opens tasks for the signed-in role. Each group previews its contents and expands in place.

For students, **My service → Plan my service → See my scheduled shifts** opens personal commitments. **Opportunities → Calendar** shows shifts to browse. **My service → Track my service → Check my goals and reputation** opens personal badges, reputation, and the school goal. Counselors can review student hours and export school records from the same screen under **School tools**.

## What's included

- **Hours and reputation are separate.** Hours are verified time; reputation records reliable participation and contribution, and also grows with participation. Earn 10 for confirmed verified completion, 2 for advance readiness, and 3 for organizer-confirmed tasks. Only an admin-reviewed unexcused absence deducts 5; appeals and corrections are auditable.
- **Progress and school cooperation:** four personal quest badges, an opt-in 20-hour weekly school goal, and an opt-in alias-based reputation leaderboard. Badges, email opens, reviews and hourly duration add no reputation.
- **Working demo attendance codes:** six digits per shift, ten-minute expiry, rotation, five-attempt session lockout, and student entry. Check-in does not establish verified hours; organizer checkout, verification and completion assessment still matter.
- **Prototype login and profile:** fixed test usernames open the corresponding role; school, birth date, interests, skills, availability, city, language preferences, optional emergency contact and per-user notification settings.
- **In-app reminders** evaluated on load or demo clock change within 24 hours before an approved shift. Email/SMS controls are simulations. Google Calendar links and Apple/Outlook ICS downloads are additions/exports, not continuous sync.

- An opportunities page with filters, relevance and date sorting, bookmarks, six fictional stories, ten events, and fourteen shifts.
- Georgia serif headings and Manrope interface text, the team-requested black/white/blue palette, four roles, onboarding, dashboards, calendars, notifications, portfolios, reports, and CSV/ICS exports.
- Username/password entry for all seven seeded profiles. Admins manage all events and publish/hide stories; organizers manage their own events. Counselors have a school-scoped view.
- A keyboard-accessible **Demo assistant**. Try “Find Saturday shifts,” “Explain matches,” “Check conflicts,” “Hours remaining,” or “Cancel a signup.” It proposes registration changes for explicit confirmation and rechecks current state at confirmation.
- Shared rules for registration, conflicts, eligibility, capacity, waitlist offers, attendance, hour verification, and activity history.
- A saved demo clock for attendance walkthroughs. Check in during a shift, advance time, then check out. Each registration creates one pending time card. Verified records alone count toward progress and reports.

## Gamified walkthrough

Use fictional demo personas, do not enter real private data. `#/login` offers username/password entry, `#/progress` shows private progress, and `#/leaderboard` shows opted-in students from the same school.

1. As **Maya Chen**, open Community Garden Crew. Her **Setup** registration is already approved. Confirm readiness before October 17 at 08:00. In Profile, optionally join the school team and opt into the leaderboard with an alias.
2. Switch to **Nina Alvarez / Nonprofit Organizer**. In the roster, advance the demo clock to **2026-10-17 08:00** and generate a Setup code.
3. Switch back to Maya and enter that six-digit code on the event page. She is checked in, but receives no hours or reputation yet.
4. As Nina, advance to **10:00** and check Maya out. Verify the pending two-hour card and explicitly confirm shift completion. Confirm the agreed tasks were fulfilled using the assessment control.
5. Maya now has **12.50 verified hours** and **15 reputation points** (10 completion + 2 readiness + 3 tasks). Progress explains each award. The opted-in school team gains two hours for that week; the counselor sees 12.50 verified hours without reputation altering credit.
6. Use the correction controls to reject the card or change its assessment. The ledger records reversals; totals and badges follow the remaining valid evidence. Re-verification cannot duplicate points.
7. For an absence walkthrough, approve another eligible student's future shift, advance to its end without check-in, and mark the no-show. The student can explain in Progress. An admin can excuse the case or finalize an unexcused absence (−5); a later appeal/correction can reverse it. Nothing is deducted while the case is pending.

## Existing service walkthrough

1. As **Student Volunteer / Maya Chen**, find **Reading support** in Opportunities, request its shift, and confirm. Or ask the assistant to find shifts and review that signup.
2. Switch to **Nonprofit Organizer / Marcus Lee**. Open **Approvals** and approve Maya's reading request.
3. Open **Check-in & roster**, select the reading event, and advance the demo clock to **2026-10-28 15:30**. Check Maya in.
4. Advance to **2026-10-28 17:30**, then check her out. A **2.00-hour pending** time card appears.
5. Verify that time card in Approvals. Maya's verified total rises from **10.50 to 12.50**.
6. Switch to **School Counselor** to see and export the same verified total. Switch to **Administrator** to review activity or hide/publish stories.
7. **Reset clock** in the roster returns to October 10 while preserving records. **Reset all demo data** in About restores the entire seed dataset.

For waitlists, use the full shelter shift, or fill the last garden setup spot with Eli. A withdrawal offers the next eligible waiting volunteer a spot. The volunteer must accept it; manual-approval events still require organizer review. Offers reserve capacity until accepted or withdrawn; this demo has no unattended expiry job.

## Persistence and migration

State is stored under `civicshift-demo-v6` on the current browser origin. The first load automatically migrates `civicshift-demo-v4` or `civicshift-demo-v5`, retaining saved records, custom users/events, preferences, and changes while adding missing fields and new community content. Original v4/v5 keys remain as backups. Existing service records are retained without inventing historical reputation. Reloads and both entry pages share the same state when served from the same origin; `localhost` and `127.0.0.1` are different origins.

Totals now come from actual verified hour records. Legacy hard-coded dashboard offsets and cached user totals are intentionally not counted or converted into invented time cards. Legacy filled counts are retained as explicit background occupancy for fictional volunteers without full profiles. Unattributed outside-hour submissions are reviewed by an admin.

Unreadable or unsupported future-version storage is not silently replaced. Export browser storage before clearing it. Reset replaces only this demo's v6 state. Clock reset preserves service records and invalidates attendance code sessions.

## Test

```bash
npm test
```

Uses Node's built-in test runner (Node 20+), with no packages to install. See [verification results](docs/VERIFICATION.md) and [implementation plan](docs/IMPLEMENTATION_PLAN.md) for verification scope and walkthroughs.

## Source map

| File | Purpose |
| --- | --- |
| `dist/index.html`, `dist/portal.html` | Shared application shell and preserved entry URLs |
| `dist/portal.js`, `dist/portal.css` | Portal routes, forms, dashboards, existing visual system |
| `dist/state.js` | Seed, v4/v5 → v6 migration, local persistence |
| `dist/domain.js` | Shared validation, transactional actions, recommendations, verified totals/exports |
| `dist/game.js`, `dist/game-ui.js`, `dist/game.css` | Reputation ledger, quests, teams, reminders, and game views |
| `dist/community.js`, `dist/community.css` | Community story controls and assistant styling |
| `dist/minimal.css` | Minimal quest-board layout, typography, paper surfaces, and responsive overrides |
| `dist/navigation.js`, `dist/workspace-navigation.css` | Shared header, role-specific task groups, and permitted routes |
| `dist/quest-cards.css` | Personal achievement cards, progress presentation, dark mode, and reduced-motion styling |
| `dist/assistant.js` | Deterministic intent matching and confirmation drawer |
| `dist/data.js`, `dist/community-data.js` | Fictional original and additional records |
| `tests/*.test.js` | Migration, service workflows, permissions, reputation, codes, reminders, game views and assistant tests |
| `.github/workflows/pages.yml` | Tests and deploys `dist/` to GitHub Pages on main pushes |
| `.openai/hosting.json` | Existing Sites hosting configuration; preserved |

The previous marketing-only `app.js` and `styles.css` remain in the repository for reference; the shared application entry pages do not load them.

## Demo boundaries

This is a **browser-local interactive demo**, with simulated roles and consent. Local permission checks demonstrate the workflow; users can edit browser storage. There is no real authentication, backend, live news, hosted model, background agent, email/SMS delivery, signed waiver, geolocation verification, or QR scanner. Six-digit codes are a browser-local workflow demonstration; they cannot establish physical presence or prevent sharing. The assistant uses deterministic rules, not live AI inference. Local storage synchronizes ordinary changes across tabs, but is not a server transaction or a concurrency guarantee.

GitHub Pages publishes this static demo using the workflow described above. The existing Sites configuration is preserved and is independent of GitHub Pages.

## Originality and credits

Original project-specific interface, code, copy, and CSS/SVG artwork. No website template or UI framework. See [SOURCES.md](SOURCES.md) for design references and font credits. The team should review, adapt, and disclose development assistance according to its applicable competition rules.
