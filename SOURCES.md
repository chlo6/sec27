# Sources and asset documentation

## Competition requirements

- Future Business Leaders of America. *2026-2027 Competitive Events Guidelines: Website Coding & Development*. Updated August 2026. Supplied by the project team as `Website-Coding-and-Development.pdf`.

The competition document informed the project's focus on accessibility, responsiveness, functional interactivity, original source code, consistent design, and clear documentation.

## Visual assets

- CivicShift logo mark: original inline SVG created for this project.
- Dashboard, calendar, icons, and paper surfaces use original HTML, CSS, and SVG created for this project.
- The opportunity office uses original AI-generated photographs of volunteer activities and two responsive views of a contemporary skyline office. Clickable volunteer notes use the event records. The desk calendar and map open their respective views. The neighborhood map uses an original schematic street plan. These assets are bundled in `dist/assets/opportunities/`.
- Minimal quest-board paper surfaces, folded corners, and cause stamps: original CSS and inline SVG created for this project. Personal quest marks use original styling and standard text symbols.
- No stock photography, external icon library, website template, or third-party visual asset is used in the current website or demonstration portal.

## Typography

- Manrope is loaded from Google Fonts for body text and interface controls, with system sans-serif fallbacks.
- Georgia is used for the minimal interface's editorial and quest headings, with Times New Roman and generic serif fallbacks. These are system fonts; no additional serif font file is downloaded or bundled.

## Demo content

All names, organizations, schools, opportunities, dates, contact details, capacity figures, hours, messages, and dashboard metrics shown across the website are fictional demonstration content. They are not claims about real organizations or people.

## Prototype references and assistance

- [Team planning document](https://docs.google.com/document/d/1WR6gRR0LEPFKyYhEFSWK0P2czO4A8c63o22VufwZEF0/edit?tab=t.l2apvw8aek8s): Volunteer Management ideas and the implementation plan approved by the team.
- [Mobilize](https://www.mobilize.us/): inspiration for connecting a community need to a concrete volunteering opportunity. CivicShift's stories are fictional and nonpolitical; no Mobilize copy, news, branding, or assets are used.
- [MV Octagon](https://mvoctagon.com/): student service discovery and community organization reference supplied by the team.
- [Homepage Website Design – The Haven Church, by Phenomenon Labs / Phenomenon Studio](https://dribbble.com/shots/26799807-Homepage-Website-Design-The-Haven-Church): team-supplied inspiration for generous spacing, restrained navigation, and prominent serif typography. CivicShift does not copy its imagery, page content, or source code.
- *Stardew Valley*: the team's thematic reference for a welcoming paper quest board. CivicShift uses its own layouts, CSS paper details, and SVG stamps; it includes no copied game artwork, fonts, sounds, characters, or other game assets and claims no affiliation.
- The team's Muse-inspired concept informed a visible assistant with suggested actions, explanations, and explicit confirmation. This prototype does not import Meta software, claim feature parity, or use a live model. Recommendations and tool actions are deterministic JavaScript.
- Codex assisted with prototype implementation, tests, documentation, and original CSS artwork. Team review and authorship/assistance disclosures remain the team's responsibility.

The current community board uses original inline SVG cause stamps and CSS paper details; earlier abstract CSS story artwork remains in the source. No remote image service, stock photo, or external script is required. Google Fonts serves Manrope; system fonts provide the fallback if it is unavailable. Original legacy occupancy counts are labeled fictional in the demo and preserved during migration.

## Gamified service release

The team-approved CivicShift gamified app plan defines the original scoring policy, personal quests, opt-in school cooperation, and attendance-code demonstration. Points are a transparent participation/reliability record, not a validated measure of personal worth or service quality. No third-party game assets, news text, or proprietary scoring algorithm are used.

Competitive references discussed during planning include [POINT](https://pointapp.org/nonprofit-features/), [GivePulse](https://learn.givepulse.com/service-learning), and [Idealist](https://www.idealist.org/en/volunteer). These informed comparisons with existing discovery and verification workflows; CivicShift does not integrate their services or claim affiliation.

All new quest icons, badges, game layouts and fictional examples are original HTML/CSS/text. Codex assisted with implementation, testing and documentation; the student team should review and adapt the work and follow its competition disclosure rules.


## Calendar integration

- [Google Calendar Help: Add a public calendar by URL](https://support.google.com/calendar/answer/37100?hl=en), checked November 14, 2026. Informed the computer-browser subscription steps and Google setup link. CivicShift is not affiliated with Google.
- [RFC 5545: iCalendar](https://www.rfc-editor.org/rfc/rfc5545), checked November 14, 2026. Informed original serializer implementation: stable event identifiers, UTC timestamps, text escaping, line folding, and CRLF. No calendar library or external script is bundled.


## Gesture interaction

- [W3C Pointer Events](https://www.w3.org/TR/pointerevents/latest/) and [MDN touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action), checked November 14, 2026. Informed original swipe handling and preservation of vertical scrolling and pinch zoom. No gesture library is bundled.

## Opportunity browsing

- Each opportunity has a large selectable photo and a separate 44px save button. [Fitts’s Law](https://lawsofux.com/fittss-law/)
- Search and filters share one row. Each photo has a caption with the event title and shift details. [Law of Common Region](https://lawsofux.com/law-of-common-region/)

## Event illustrations

The ten illustrations in `dist/images/events/` were drawn for CivicShift as original SVG artwork. They contain no third-party images and need no attribution.

## Personal badges

- The achievement collections informed the use of distinct symbols and visible earned states. CivicShift uses original line icons and its own badge descriptions. [Stardew Valley achievements](https://steamcommunity.com/achievements/413150) · [PlayStation trophy icons](https://blog.playstation.com/2020/10/07/upcoming-trophy-levelling-changes-detailed/) · [Xbox achievement progress](https://news.xbox.com/en-us/2026/09/29/xbox-insiders-october-2026-console-features-4/)
