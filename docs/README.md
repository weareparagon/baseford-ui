# Components

250 components. Each page has the install command, usage, props and keyboard behavior.

## Actions

Buttons that acknowledge the press and report what happened.

| Component | What it does |
| --- | --- |
| [Async Button](async-button.md) | Tracks the promise it starts: busy, tick or retry, without ever changing width |
| [Button](button.md) | Four variants, three sizes, and a loading state that never changes width |
| [Button Group](button-group.md) | Attached buttons with hairlines between and one hover wash that glides |
| [Copy Button](copy-button.md) | Copies on press, draws a tick, holds its width and reverts on its own |
| [Hold to Confirm](hold-to-confirm.md) | Press and hold to commit; the label flips color under the filling edge |
| [Icon Button](icon-button.md) | Square button with a required label, warm tooltips and a sprung squash |
| [Split Button](split-button.md) | Main action plus a chevron menu; the choice can become the main action |
| [Toggle Button](toggle-button.md) | Stays on with aria-pressed, and its icon morphs: fills, pins, mutes |
| [Toggle Group](toggle-group.md) | Single or multiple toggles; one wash slides, neighboring washes join |
| [Toolbar](toolbar.md) | Buttons, toggles, a select and an input in one tab stop, overflowing into More |
| [Two-step Confirm](two-step-confirm.md) | Asks once in place, springs to fit the question, then quietly takes it back |

## Text inputs

Fields for typing, with every state accounted for.

| Component | What it does |
| --- | --- |
| [Inline Edit](inline-edit.md) | Text that becomes an input in place, saves optimistically, then draws a tick |
| [Input](input.md) | Text field with prefix and suffix slots, a clear that fades in, and Field-aware invalid state |
| [Masked Input](masked-input.md) | Formats cards, phones, dates and money as you type, caret held in place |
| [Number Field](number-field.md) | Steppers you can hold, a label you can drag, digits that roll into place |
| [OTP Field](otp-field.md) | Six cells that take paste and autofill, ripple while checking, clear on failure |
| [Password Field](password-field.md) | Reveals with an eye that slashes itself, keeps the caret, warns on Caps Lock |
| [Search Field](search-field.md) | Search box whose shortcut hint turns into a clear, with a patient spinner |
| [Tag Input](tag-input.md) | Chips from Enter, comma or paste; duplicates flash the one already there |
| [Textarea](textarea.md) | Grows with its text between row limits, counts near the limit, sends on ⌘↵ |
| [Unit Field](unit-field.md) | A measurement input whose unit switches and converts while the base value never drifts |

## Selection

Checks, radios, switches and chips that feel physical.

| Component | What it does |
| --- | --- |
| [Checkbox](checkbox.md) | Draws its tick, bends it into a dash when mixed, squashes on press |
| [Checklist](checklist.md) | Tasks that strike through, then glide into Completed, with a rolling count |
| [Choice Chips](choice-chips.md) | Filter chips whose check grows the chip open, with rolling counts and clear |
| [Radio Group](radio-group.md) | One choice from a few, with a dot that springs in and arrow-key roving |
| [Segmented Control](segmented-control.md) | One pill that springs between segments, with radio semantics and arrow keys |
| [Switch](switch.md) | Sprung thumb that stretches while held, and waits on async saves in place |

## Sliders & dials

Continuous values, dragged, stepped and scrubbed.

| Component | What it does |
| --- | --- |
| [Dial](dial.md) | Rotary knob with drag, wheel and keys, a bipolar arc and rolling readout |
| [Histogram Range](histogram-range.md) | Price filter whose bars light up exactly between the thumbs as they move |
| [Media Scrubber](media-scrubber.md) | Seek bar with chapters, buffered ranges and a time tip that tracks the pointer |
| [Range Slider](range-slider.md) | Two thumbs whose labels merge when close, synced with typed min and max |
| [Slider](slider.md) | Thumb swells on grab, value rides above it, pressed track glides |
| [Zoom Control](zoom-control.md) | Minus, rolling percentage and plus, with a type-or-pick menu and pinch zoom |

## Pickers

Choosing one or many from a list that can get long.

| Component | What it does |
| --- | --- |
| [Async Combobox](async-combobox.md) | Remote search that debounces, aborts stale requests and never jolts the list |
| [Cascader](cascader.md) | Nested columns that grow in beside each other, with search across every path |
| [Combobox](combobox.md) | Filters as you type, sets the matched run in bold and creates what’s missing |
| [Listbox](listbox.md) | An inline list where the choice slides between rows and picks merge into blocks |
| [Multi Select](multi-select.md) | Chips that fit the field with a rolling +N, search, select all and clear |
| [Select](select.md) | Opens over its trigger with the choice aligned, and the new value slides in from where it was picked |
| [Transfer List](transfer-list.md) | Two filterable lists where checked rows fly across and land highlighted |

## Dates & time

Calendars, fields and clocks that read like the locale.

| Component | What it does |
| --- | --- |
| [Calendar](calendar.md) | Locale-true month grid that slides the way you travel and sweeps ranges in |
| [Countdown](countdown.md) | Rolling-digit countdown that sleeps off screen and lands in an ended state |
| [Date Field](date-field.md) | Typed date in the locale's order, with stepping digits and plain-word errors |
| [Date Picker](date-picker.md) | Type “next fri” or pick from the calendar; it reads back before committing |
| [Date Range Picker](date-range-picker.md) | Two months, presets that sweep the range in, and a draft until Apply |
| [Relative Time](relative-time.md) | “3 minutes ago” that wakes only when its words change, digits rolling |
| [Time Picker](time-picker.md) | Segmented time field in the locale's order, with rolling digits and a slot list |

## Scheduling

Calendars full of events, slots and availability.

| Component | What it does |
| --- | --- |
| [Event Calendar](event-calendar.md) | Month view that packs multi-day bars and chips into lanes, overflowing into a day list |
| [Shift Roster](shift-roster.md) | People by days crew grid: type a shift code, drag to fill, see coverage and hours |
| [Timezone Select](timezone-select.md) | Every IANA zone with live local time, searchable by city, name or offset |
| [Week Grid](week-grid.md) | Time grid where overlaps sit side by side and you drag to create, move or resize |

## Forms

Validation, uploads and saving without losing work.

| Component | What it does |
| --- | --- |
| [Autosave Status](autosave-status.md) | Saving, saved, offline and failed states in one pill that springs to fit |
| [Dropzone](dropzone.md) | Lights up when files cross the window, seals its dashes, names every rejection |
| [Error Summary](error-summary.md) | Lists every problem on submit, links to each field, and thins out as you fix |
| [Field](field.md) | Label, control, hint and error that speak up on blur, not on every keystroke |
| [Inline Validation](inline-validation.md) | Async checks that spin, then draw a tick or strike a cross, without flicker |
| [Multi-step Form](multi-step-form.md) | Steps slide the way you travel, validate one at a time, and keep every answer |
| [Procedure](procedure.md) | A step-by-step procedure signed off in order, with callouts, readings and stamped records |
| [Save Bar](save-bar.md) | Rises when a form is dirty, nudges before you leave, ticks once saved |
| [Signature Pad](signature-pad.md) | Smooth, speed-weighted ink with undo, a typed alternative and trimmed PNG/SVG export |
| [Task List](task-list.md) | A long application as sections of tasks with statuses, dependencies and a gated submit |
| [Upload List](upload-list.md) | Per-file progress with smoothed speed and time left, retry, and a tick on finish |

## Loading & progress

What the screen does while it waits, and when it fails.

| Component | What it does |
| --- | --- |
| [Empty State](empty-state.md) | One line, one reason, one action, with an icon that draws itself in |
| [Error State](error-state.md) | Says what failed and what to do, retries in place, counts every attempt |
| [Infinite List](infinite-list.md) | A scrolling feed that prefetches pages under skeletons and recovers from failures |
| [Progress Bar](progress-bar.md) | Rolling percentage, buffer, stepped segments and a tick that draws on completion |
| [Progress Ring](progress-ring.md) | Circular progress with a rolling percentage that closes into a drawn tick |
| [Skeleton](skeleton.md) | Bones sized to your text’s line box, lit by one shared slow sweep |
| [Spinner](spinner.md) | Arc, dots and pixel-grid spinners drawn on the icon grid, so they swap for icons |
| [Task Steps](task-steps.md) | Stages of a long job with live timers, drawn checks and a filling rail |
| [Top Loader](top-loader.md) | A thin page bar that trickles, finishes fast and fades; skips fast loads |

## Notifications

Telling people something changed without shouting.

| Component | What it does |
| --- | --- |
| [Banner](banner.md) | Region-wide notice that collapses smoothly when dismissed and can remember it |
| [Callout](callout.md) | Inline note, tip, warning or danger block with details that unfold in place |
| [Connection Status](connection-status.md) | Offline, reconnecting and back-online in one pill that morphs between them |
| [Count Badge](count-badge.md) | A count that rolls its digits, pops when it rises and caps at 99+ |
| [New Items Pill](new-items-pill.md) | Holds new feed items behind a rolling count until the reader asks for them |
| [Notification Inbox](notification-inbox.md) | A bell that rings on arrival and opens a grouped, keyboard-driven inbox with undo |
| [Promise Toast](promise-toast.md) | One toast follows async work: spinner, live progress, then a tick drawn in place |
| [Status Dot](status-dot.md) | Presence dot whose shape morphs between states, so color is never the only signal |
| [Toast](toast.md) | Stacked toasts that fan out on hover, swipe away and update in place |

## Dialogs & sheets

Surfaces that open over the page and give focus back.

| Component | What it does |
| --- | --- |
| [Alert Dialog](alert-dialog.md) | Destructive confirm that holds open while it works and explains failures in place |
| [Dialog](dialog.md) | Rises from .97 on the expo curve, scrolls inside with edge hairlines, nudges when refused |
| [Popover](popover.md) | Grows out of its trigger along a seamless arrow, flips at edges, opens on hover |
| [Sheet](sheet.md) | Side panel on the drawer curve that swipes away and resizes with give |

## Menus & tooltips

Actions tucked behind a trigger, found in one move.

| Component | What it does |
| --- | --- |
| [Action Bar](action-bar.md) | Floating bulk-action toolbar that rises on selection and overflows what won't fit |
| [Context Menu](context-menu.md) | Opens at the pointer on right-click, long-press or Shift+F10 |
| [Dropdown Menu](dropdown-menu.md) | Grows from its trigger, with one highlight that glides after the pointer |
| [Export Menu](export-menu.md) | Split export control: pick format and scope, watch progress in the button itself |
| [Hover Card](hover-card.md) | Previews the record behind a reference, with a skeleton shaped like the answer |
| [Menubar](menubar.md) | File, Edit, View menus with one pill that slides between them |
| [Navigation Menu](navigation-menu.md) | Product navigation whose one panel resizes and slides between sections instead of reopening |
| [Overflow Menu](overflow-menu.md) | Folds the least important controls into More as it narrows, by priority |
| [Popconfirm](popconfirm.md) | Asks where you pressed, starts on Cancel, and waits out async confirms |
| [Row Actions](row-actions.md) | Quick actions slide in over the row's meta, the rest wait in a menu |
| [Tooltip](tooltip.md) | Waits once, then answers neighbors instantly, or glides one tooltip along a toolbar |
| [View Menu](view-menu.md) | Display options that stay open while you toggle, count what changed, and reset |

## Command & search

Keyboard-first finding, filtering and jumping.

| Component | What it does |
| --- | --- |
| [Active Filters](active-filters.md) | Applied filters as removable chips that close ranks, fold to +N and undo |
| [Command Pages](command-pages.md) | Palette pages that slide in, land on the current choice and remember the way back |
| [Command Palette](command-palette.md) | ⌘K opens it on the same frame, ranks matches and runs async commands in place |
| [Faceted Filter](faceted-filter.md) | A filter button whose searchable popover ticks values, counts roll, chips collapse to +N |
| [Filter Builder](filter-builder.md) | Filters written as sentences, each word a dropdown, with an all-or-any switch |
| [Highlight Match](highlight-match.md) | Marks what matched in search results, accent-blind, with fuzzy mode and snippets |
| [Kbd](kbd.md) | Keys written for the reader's platform that press down with the real ones |
| [Scoped Search](scoped-search.md) | A search field where from: and in: become tokens with value suggestions |
| [Search Dialog](search-dialog.md) | Async search with filter counts that roll, a live preview and stale-safe loading |
| [Shortcuts Sheet](shortcuts-sheet.md) | Press ? for every shortcut; press any shortcut and its row lights up |

## Page navigation

Moving through the parts of one page or flow.

| Component | What it does |
| --- | --- |
| [Breadcrumbs](breadcrumbs.md) | A trail that folds its middle into a menu to fit its width |
| [Milestone Track](milestone-track.md) | A read-only phase tracker with dated milestones, a shape per status and optional detail |
| [Pagination](pagination.md) | Numbered pages with a sliding pill, a rolling range and a steady width |
| [Saved Views](saved-views.md) | Table views as tabs that show filter drift and offer Save or Reset in place |
| [Stepper](stepper.md) | Wizard steps whose numbers draw into ticks as the rail fills |
| [Sub Nav](sub-nav.md) | Scrolling link strip with a gliding hover pill, edge fades and arrows |
| [Tabs](tabs.md) | Sliding underline or pill, panels that crossfade and glide to height |
| [Table of Contents](toc.md) | Scroll-spy contents whose rail steps with nesting and fills as you read |
| [Tree View](tree-view.md) | A file tree that opens by height, lights its branch and types ahead |
| [Vertical Tabs](vertical-tabs.md) | Settings-style side list with a gliding highlight that folds into a select |

## Shells & layouts

The frame of a product: bars, panes, panels and the grid they sit in.

| Component | What it does |
| --- | --- |
| [App Shell](app-shell.md) | Header, sidebar and page on one grid; the sidebar folds to a rail or a sheet |
| [Console Shell](console-shell.md) | Three-pane console frame with resizable panes, a dock and F6 to walk its regions |
| [Dashboard Grid](dashboard-grid.md) | Panels that span by container width and reorder by drag or keyboard in edit mode |
| [Inspector Panel](inspector-panel.md) | Detail panel that pushes the page aside, pins open and swaps records in place |
| [Page Header](page-header.md) | Title, meta and actions that condense in place once the page scrolls |
| [Panel](panel.md) | Titled dashboard region with built-in loading, error, empty and collapsed states |
| [Split View](split-view.md) | Master–detail with a draggable divider that stacks and pushes on narrow containers |
| [Status Bar](status-bar.md) | Console footer strip whose items flash and announce when their value changes |
| [Top Bar](top-bar.md) | Application header whose nav folds into a More menu as the bar narrows |
| [Workspace Tabs](workspace-tabs.md) | Document tabs that close, reorder and overflow, with a dirty dot that becomes the close button |

## App navigation

Sidebars, rails and switchers for moving around a product.

| Component | What it does |
| --- | --- |
| [Environment Switcher](environment-switcher.md) | Names the operating context by color and shape, and confirms before entering a guarded one |
| [Icon Rail](icon-rail.md) | Sidebar that folds to icons in place, with tooltips only when narrow |
| [Mobile Tab Bar](mobile-tab-bar.md) | Bottom destinations with a gliding indicator, count badges and a raised center action |
| [Nav Drawer](nav-drawer.md) | Left navigation drawer that swipes away and drills into sections on glove-sized rows |
| [Path Switcher](path-switcher.md) | Team / project breadcrumb where every step is a searchable switcher that eases |
| [Resizable Panels](resizable-panels.md) | Split panes that drag, resist at their limits and spring shut on double-click |
| [Sidebar](sidebar.md) | App sidebar whose active pill springs between rows and whose counts roll |
| [User Menu](user-menu.md) | Avatar menu with presence, a sliding theme control and a sign-out that waits |
| [Workspace Switcher](workspace-switcher.md) | Searchable workspace menu with number shortcuts, pending switches and a rolling trigger |

## Disclosure

Showing more on request, and putting it back.

| Component | What it does |
| --- | --- |
| [Accordion](accordion.md) | Stacked sections that grow to fit, with answers find-in-page can still reach |
| [Collapsible](collapsible.md) | One section that folds away, plus a Show 3 more list that cascades in |
| [Scroll Area](scroll-area.md) | Native scrolling with thin overlay bars and edges that fade in as you scroll |

## Scroll

Headers, progress and reveals tied to the scroll position.

| Component | What it does |
| --- | --- |
| [Overflow Scroller](overflow-scroller.md) | A horizontal row whose edge fades and arrows appear only where content hides |
| [Scroll Shadow](scroll-shadow.md) | Shades only the edges with more to scroll, tied to the scroll itself |
| [Virtual List](virtual-list.md) | A windowed listbox for 10,000 rows with measured heights and sticky group headers |

## Tables

Dense rows people sort, select, edit and act on.

| Component | What it does |
| --- | --- |
| [Column Manager](column-manager.md) | Show, hide and drag columns into order while the table rearranges live |
| [Comparison Table](comparison-table.md) | Compares two to five options with a baseline, deltas, best marks and a differences-only view |
| [Editable Cells](editable-cells.md) | Spreadsheet cells that edit in place, validate per cell and flash when saved |
| [Expandable Rows](expandable-rows.md) | Rows open a detail panel that grows from beneath them and scrolls itself into view |
| [Grouped Table](grouped-table.md) | A flat table grouped by any column, with sticky group headers, aggregates and totals |
| [Key-Value List](key-value-list.md) | Details-panel pairs with copy, in-place edit and a wash that marks what changed |
| [Row Selection](row-selection.md) | Shift-click ranges that tick in sequence, and a bulk bar that rises with a rolling count |
| [Sortable Table](sortable-table.md) | Headers cycle through both directions and back, rows spring into their new order |
| [Sticky Columns](sticky-columns.md) | Pinned columns, header and totals whose edges shade only while something hides beneath |
| [Table Pagination](table-pagination.md) | Rows per page, rolling range, jump to page, and rows that crossfade the way you paged |
| [Table Toolbar](table-toolbar.md) | Search, filter, density, view and export in one arrow-key toolbar that reflows |
| [Tree Table](tree-table.md) | Hierarchical rows in a real treegrid with roll-ups, lazy children and cascading selection |

## Numbers & metrics

Single values that change, with their direction and their limit.

| Component | What it does |
| --- | --- |
| [Delta Badge](delta-badge.md) | Signed change with one arrow that turns, tinted by whether the change is good |
| [Stat Tile](stat-tile.md) | KPI card whose sparkline you scrub to read the headline for any day |
| [Usage Meter](usage-meter.md) | Quota bar split by category that warns near the limit and shows overage honestly |
| [Value Flash](value-flash.md) | Live value that washes green or red on each tick, throttled below three flashes a second |

## Charts

Hand-drawn SVG charts with real axes, a keyboard and a table behind them.

| Component | What it does |
| --- | --- |
| [Area Chart](area-chart.md) | Stacked, overlaid or 100% areas with a scrubbing crosshair and a toggling legend |
| [Bar Chart](bar-chart.md) | Columns or ranked rows that grow in, morph on change and glide a tooltip |
| [Bar List](bar-list.md) | A ranked list whose rows carry their own bar, re-rank in place and filter on press |
| [Bullet Chart](bullet-chart.md) | A measure against its target and ranges on one row, aligned down a list |
| [Contribution Graph](contribution-graph.md) | A year of daily activity as a keyboard-walkable heatmap with a gliding tooltip |
| [Control Chart](control-chart.md) | Process measurements against computed control limits, with run-rule signals explained point by point |
| [Donut Chart](donut-chart.md) | A gapped ring that sweeps in, lifts a segment and rolls its value |
| [Funnel Chart](funnel-chart.md) | Pipeline stages with counts, share of the first and conversion in every gap |
| [Gantt Chart](gantt-chart.md) | A read-only schedule with a pinned outline, progress, baselines, dependencies and late flags |
| [Gauge](gauge.md) | One reading on a banded arc, with a needle or fill and its status in words |
| [Heatmap](heatmap.md) | A stepped-shade matrix with one gliding focus ring and a key that finds its cells |
| [Histogram](histogram.md) | Bins raw readings against spec limits, with a normal fit and capability figures |
| [Line Chart](line-chart.md) | Multi-series lines with a snapping crosshair, full readout and a toggling legend |
| [Pareto Chart](pareto-chart.md) | Ranked bars with a cumulative line, the 80% cut and the vital few bracketed |
| [Radar Chart](radar-chart.md) | Up to three profiles across shared axes, told apart by ink, dash and marker |
| [Scatter Plot](scatter-plot.md) | Points by shape and size with a trend line, nearest-point hover and drag to zoom |
| [Sparkline](sparkline.md) | A tiny trend line that draws in once and scrubs to any point |
| [Stacked Bar Chart](stacked-bar-chart.md) | Stacked or grouped bars with direct labels, totals and a legend that refits the scale |
| [State Timeline](state-timeline.md) | Machine states as patterned bands on a shared time axis, with brush zoom and availability |
| [Treemap](treemap.md) | Squarified tiles in labeled groups that zoom in place, with a breadcrumb back |
| [Waterfall Chart](waterfall-chart.md) | Floating steps from a start to an end total, hatched and arrowed by direction |

## Status & monitoring

Live state, alarms, limits and clocks for rooms that watch systems.

| Component | What it does |
| --- | --- |
| [Alarm List](alarm-list.md) | A live alarm list with acknowledge, shelve and a scroll position that holds |
| [Coordinate Readout](coordinate-readout.md) | A position you can switch between DD, DMS, DDM and MGRS, and copy |
| [Data Freshness](data-freshness.md) | Says how old the data is and steps from live to aging to stale to offline |
| [Level Meter](level-meter.md) | Battery, signal, tank and bar glyphs that step, warn and say why in words |
| [Mission Clock](mission-clock.md) | Zone clocks and a T-minus timer on one second-aligned tick, with Zulu, Julian and DTG |
| [Segment Bar](segment-bar.md) | A part-to-whole bar with patterned segments, a target marker and a linked legend |
| [Severity Badge](severity-badge.md) | One badge for priority and severity, each level with its own shape, tone and word |
| [SLA Timer](sla-timer.md) | A deadline clock that goes on track, at risk, breached, with holds that stop it |
| [Status Grid](status-grid.md) | A dense wall of unit tiles with state shapes, group counts and a summary that filters |
| [Threshold Meter](threshold-meter.md) | A reading against its low and high limits, with setpoint, seen range and status |

## Identity & display

Avatars, badges, tags and the small labels around them.

| Component | What it does |
| --- | --- |
| [Avatar](avatar.md) | Photo that fades in once loaded, initials that never flash, presence that morphs |
| [Avatar Group](avatar-group.md) | Overlapping faces with true cutouts that fan apart and open the full list |
| [Badge](badge.md) | Status and count labels whose text, width and tone change in place |
| [Entity Chip](entity-chip.md) | Inline mention of a person, repo or issue with a lazy-loading hover card |
| [Record Card](record-card.md) | One asset, case or work order as a card: copyable ID, status, aligned fields, one link |
| [Tag](tag.md) | Removable chips that fold away, close the gap and hand focus on |
| [Timeline](timeline.md) | Activity grouped by day on a rail, where new events grow in at the top |

## Media

Images, video and audio, loaded and handled with care.

| Component | What it does |
| --- | --- |
| [Audio Player](audio-player.md) | Compact player whose waveform fills as it plays, with drag-to-seek and speed |
| [File Thumbnail](file-thumbnail.md) | File card by type that keeps the extension visible and shows upload progress |
| [Image Compare](image-compare.md) | A before-and-after divider that follows a drag and springs to a click |
| [Video Player](video-player.md) | Custom controls over native video, with chapters, subtitles and a morphing play button |
| [Zoom Pan Image](zoom-pan-image.md) | Pinch, wheel or double-click to zoom where you point, then throw it around |

## Text & content

Type that arrives, changes and truncates gracefully.

| Component | What it does |
| --- | --- |
| [Prose](prose.md) | Token-only typography for rendered rich text, with section links and code copy |
| [Truncate](truncate.md) | Cuts text at the end or middle and unfolds it in place when cut |

## Gestures & drag

Things you pick up, throw, swipe and drop.

| Component | What it does |
| --- | --- |
| [Drag Select](drag-select.md) | Rubber-band selection that scrolls at the edges and honors Shift and ⌘ |
| [Kanban](kanban.md) | Cards lean into the drag, land on an insertion line and move by menu too |
| [Pan Zoom Canvas](pan-zoom-canvas.md) | An infinite dot-grid canvas that pans, pinches and zooms to the cursor |
| [Reorder List](reorder-list.md) | Lifts on press, springs neighbors aside and reorders from the keyboard too |

## Collaboration

Other people in the same place, at the same time.

| Component | What it does |
| --- | --- |
| [Activity Feed](activity-feed.md) | A timeline of who did what, grouped by day, that holds your place as it updates |
| [Comment Composer](comment-composer.md) | Grows on focus, @mentions teammates, sends on ⌘↵ and keeps the draft |
| [Comment Thread](comment-thread.md) | Threaded comments that fold, resolve with a drawn tick and undo deletes |
| [Invite Field](invite-field.md) | Turns typed or pasted addresses into chips, flags bad ones, sends with a role |
| [Share Dialog](share-dialog.md) | Invite by email, manage who has access and set link access in one place |

## Messaging

Threads, composers and receipts for conversations.

| Component | What it does |
| --- | --- |
| [Chat Thread](chat-thread.md) | Grouped bubbles with tails, pinned to the latest while new messages rise in |
| [Jump to Latest](jump-to-latest.md) | Follows new messages at the bottom, then counts them when you scroll away |
| [Message Composer](message-composer.md) | Grows with its text, takes files and emoji, and turns its mic into send |
| [Message Status](message-status.md) | Delivery ticks that morph from clock to check to read, with a pressable retry |
| [Reply Preview](reply-preview.md) | The quoted message slides up above the composer and jumps back to its original |
| [Unread Divider](unread-divider.md) | New-messages line that draws out, counts up and folds away once read |

## AI conversation

Prompting, streaming and steering a model's reply.

| Component | What it does |
| --- | --- |
| [Citations](citations.md) | Numbered source pills that preview on hover and light their list row |

## AI agents

Tools, plans, approvals and runs you can watch.

| Component | What it does |
| --- | --- |
| [Agent Plan](agent-plan.md) | A live checklist the agent rewrites mid-run, with edits that grow in place |
| [Agent Status](agent-status.md) | A live pill for a background agent that opens into its run and ends on a tick |
| [Approval Card](approval-card.md) | An inline permission request that answers to Enter and Escape, then folds to one line |
| [Diff Review](diff-review.md) | Accept or reject an agent's edits hunk by hunk; decided hunks fold into a tick |
| [Run Log](run-log.md) | A streaming log grouped by step that follows output until you scroll away |
| [Tool Call](tool-call.md) | A tool invocation as one quiet row that opens into its JSON, live timer included |

## Auth & onboarding

Signing in, setting up and the first five minutes.

| Component | What it does |
| --- | --- |
| [Passkey Button](passkey-button.md) | Passkey sign-in whose glyph scans while the device prompt is open, with calm fallbacks |
| [Session Timeout](session-timeout.md) | An idle sign-out warning whose countdown rolls down and drains to zero |
| [Sign-in Flow](sign-in-flow.md) | Email first, then a password or emailed code, in a card that glides between heights |
| [Two-factor Setup](two-factor-setup.md) | Scan, verify and save recovery codes in one card that glides between steps |

## Settings

Preferences, keys and the dangerous buttons.

| Component | What it does |
| --- | --- |
| [API Key](api-key.md) | Masked secret that scrambles into view, copies, and regenerates behind a confirm |
| [Locale Select](locale-select.md) | Searchable language and region picker that previews dates and numbers before you choose |
| [Member List](member-list.md) | Team members and invites with rolling roles, confirmed removal and highlighted search |
| [Notification Matrix](notification-matrix.md) | Events by channels, column select-alls that ripple, and chip cards on phones |
| [Session List](session-list.md) | Signed-in devices that fold away on sign-out, one or all at once |
| [Settings Row](settings-row.md) | Label, description and control per row, each showing its own save as it happens |
| [Type to Confirm](type-to-confirm.md) | Type the exact name to unlock a destructive action; the padlock opens on match |

## Security & compliance

Markings, consent, sign-off and the record of who did what.

| Component | What it does |
| --- | --- |
| [Access Matrix](access-matrix.md) | Roles against permissions as a keyboard grid with tri-state cells and a staged save |
| [Approval Chain](approval-chain.md) | A sign-off route with parallel steps, decisions that commit optimistically and a one-line form |
| [Attestation](attestation.md) | Formal sign-off with required statements, typed name and a list of what is missing |
| [Audit Trail](audit-trail.md) | A read-only record of who did what, when and from where, with field-level changes |
| [Classification Banner](classification-banner.md) | Marking bars for the top and bottom of a screen, with inline portion marks |
| [Redacted Value](redacted-value.md) | Masked sensitive value that reveals on request, reports each read and hides itself |
| [Restricted State](restricted-state.md) | Access-denied states that name the resource, the grantor and one next step |
| [System Use Notice](system-use-notice.md) | Notice-and-consent gate that unlocks only after the text is read to the end |

## Developer

Code, logs, diffs and status for technical products.

| Component | What it does |
| --- | --- |
| [Code Block](code-block.md) | Highlighted code with a sticky gutter, wrap that hangs its indent, and folding |
| [Deploy Status](deploy-status.md) | Deployment row with a live, rolling duration and status changes that settle in place |
| [Diff Viewer](diff-viewer.md) | Unified or split diffs with word-level marks and folds that open in steps |
| [Env Editor](env-editor.md) | Environment variable rows with masked values, paste-a-.env import and duplicate warnings |
| [JSON Viewer](json-viewer.md) | Folding JSON tree with search that unfolds to every match, and copyable paths |
| [Log Viewer](log-viewer.md) | Streaming logs that follow the tail, pause when you scroll up, and count what you missed |
| [Uptime Bars](uptime-bars.md) | Ninety days of status bars with a gliding per-day tooltip and incident detail |
