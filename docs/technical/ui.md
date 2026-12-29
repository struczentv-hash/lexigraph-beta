# User Interface Rules

## 1. Visual system

- Use a Light-first design with neutral surfaces and Indigo as the default accent.
- Preserve the supported Dark/Navy appearance.
- Maintain clear hierarchy between the page canvas, content surfaces, selected states, and supporting metadata.
- Use responsive spacing and wrapping rather than clipping long words, meanings, definitions, or controls.
- Keep keyboard focus visible and interactive controls accessible by keyboard.
- Use Literata for Vietnamese Sense meanings; retain robust serif fallbacks with Vietnamese glyph coverage.

## 2. Vocabulary workspace

The Vocabulary page uses one global search row above the two-column workspace:
- Search covers headword, Vietnamese meaning, and English definition.
- The left column is a compact, independently scrollable Word List with a clear selected state.
- The right column is the dominant WordProfile area.
- Keep the Word List on the left and WordProfile on the right at mobile widths; do not replace the layout with a stacked page or a collapsed list.

WordProfile hierarchy:
- Headword is the primary profile heading.
- Pronunciation and CEFR Band appear in the profile header only when populated. Missing values are omitted; do not show placeholder labels.
- Each Sense is a distinct child section inside the WordProfile.
- Vietnamese meaning is a standalone editorial headline, not a chip, badge, bubble, or bordered pill.
- English definition is supporting text below the Vietnamese meaning.
- Sense number leads the row. POS, pronunciation, and CEFR metadata are grouped separately at the right; on narrow screens the metadata may wrap below the meaning while remaining grouped.
- Sense cards use a clear divider/border and compact vertical rhythm. Avoid excessive blank space and visually detached actions or examples.
- Sense details expand/collapse through keyboard-operable controls with correct expanded state and panel relationships.
- Attributes, examples, empty-example state, and Edit/Delete actions remain readable and visually anchored to their Sense.

Preserve canonical data semantics: POS belongs to each SenseNode; pronunciation and CEFR Band belong to the WordProfile. Repeating profile metadata in each Sense row is presentation only, not duplicated domain data.

## 3. Graph workspace

- The Graph page is presented as Map từ vựng.
- The active Workspace selector is the single Workspace selector for graph context.
- Use one large graph canvas as the primary Graph surface.
- Graph Settings opens a complete overlay over the Graph, not a drawer. The overlay has an explicit close/quit control, dialog semantics, keyboard dismissal, and focus restoration.
- Bond and Cluster management remains available through the Graph settings experience.
- When editing Cluster membership, communicate the shared-data effect defined in [Workspace](workspace.md).
- The Selected Meaning / Same Word Connection panel is removed. Do not replace it with another selection panel.
- The Include in new Cluster selection control is temporarily removed. Existing Cluster records and existing membership management remain intact; removing the control does not delete data or memberships.

## 4. Focus Mode

Focus Mode takes over the entire browser viewport, including the application navigation rail and top bar:
- Hide the normal app shell, page heading/subtitle, Settings control, graph toolbar/title, legend, and other page chrome.
- Keep the graph canvas interactive and full-viewport.
- Hide the normal application chrome; retain the Exit Focus Mode control and the floating camera control group (Zoom In, Zoom Out, Reset, Fit).
- Exit restores the normal application shell and Graph page. Camera control semantics are defined in [Spatial Graph](spatial-graph.md).
- Entering/exiting Focus Mode preserves camera, Node/Cluster positions, background, and Workspace context.
- Focus Mode does not trigger Fit to Graph or Reset Camera.

## 5. Responsive and accessibility rules

- Preserve the two-column Vocabulary layout on mobile, with a compact left Word List and dominant WordProfile.
- Allow independent scrolling where required; prevent unnecessary page-level horizontal overflow.
- Sense meaning and metadata may wrap on narrow screens without changing their reading order.
- Graph Focus Mode must account for dynamic viewport height and safe-area insets without hiding Exit or introducing page scrolling.
- Respect reduced-motion preferences for ordinary UI motion. The availability gear is a separately approved exception described in [Availability & Admin](availability-admin.md).
- Keep focus indicators, accessible labels, keyboard-operable accordions, and dialog focus management.

## 6. Implementation alignment

The current source includes the global Vocabulary search, Word List/WordProfile structure, editorial Sense meaning styles, Literata typography, and full-viewport Focus Mode rules. The implementation should preserve the approved behavior above when later UI changes are made. This document records the effective UI contract; it is not a record of individual hotfixes or release progress.

## 7. Related documents

- [Architecture](architecture.md)
- [Workspace](workspace.md)
- [Spatial Graph](spatial-graph.md)
- [Availability & Admin](availability-admin.md)
