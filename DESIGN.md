---
name: Petboarding
description: Easy, fast and reliable pet boarding software — dense operational clarity in Raster.
colors:
  # The seed. One colour, resolved into a full light/dark scheme at runtime by
  # `generateTheme`/`setThemeColors` (unocss-preset-quasar/theme); every value below is
  # that generator's output for `#4EBDC2`, not a hand-picked hex.
  source-teal: "#4EBDC2"
  primary: "#00696d"
  on-primary: "#ffffff"
  primary-container: "#6ff6fc"
  on-primary-container: "#002021"
  secondary: "#4a6364"
  on-secondary: "#ffffff"
  secondary-container: "#cce8e9"
  on-secondary-container: "#041f20"
  tertiary: "#4d5f7c"
  tertiary-container: "#d5e3ff"
  error: "#ba1a1a"
  # The Quasar aliases the preset derives from the same seed: a status the app does
  # not carry as its own token, and the two directions a figure can move.
  positive: "#006c45"
  negative: "#a73a00"
  info: "#24cee1"
  warning: "#dac940"
  background: "#fafdfc"
  on-surface: "#191c1c"
  on-surface-variant: "#3f4949"
  outline: "#6f7979"
  outline-variant: "#bec8c9"
  surface-container-lowest: "#ffffff"
  surface-container-low: "#f2f4f4"
  surface-container: "#eceeee"
  surface-container-high: "#e6e9e8"
  surface-container-highest: "#e0e3e2"
  dark-primary: "#4cd9df"
  dark-surface: "#191c1c"
  dark-on-surface: "#e0e3e2"
  dark-outline: "#899393"
  dark-outline-variant: "#3f4949"
  dark-surface-container-low: "#191c1c"
  dark-surface-container-high: "#272b2b"
  dark-surface-container-highest: "#323535"
  # A status is a light/dark *pair* (ADR 005). `setThemeColors` writes them as one
  # `--q-status-*` variable per scheme, so a component names the token, never the scheme.
  status-approved: "#4ade80"
  dark-status-approved: "#14532d"
  status-rejected: "#f87171"
  dark-status-rejected: "#991b1b"
  status-canceled: "#ff5722"
  dark-status-canceled: "#9a2c08"
  status-pending: "#9e9e9e"
  dark-status-pending: "#424242"
  status-standby: "#facc15"
  dark-status-standby: "#713f12"
  # The ink on a fill is the scheme's own `on-surface`, so the deployment's source
  # colour keeps driving it instead of a frozen pair.
  ink: &ink "{colors.on-surface}"
  on-status-approved: *ink
  on-status-rejected: *ink
  on-status-canceled: *ink
  on-status-pending: *ink
  on-status-standby: *ink
  # The four pet-alert conditions, same shape. `needs-rest` is amber, not the yellow it
  # shipped as: that yellow was byte-identical to `status-standby`, and yellow means
  # "reserve" here.
  alert-in-heat: "#f472b6"
  dark-alert-in-heat: "#9d174d"
  alert-needs-rest: "#f59e0b"
  dark-alert-needs-rest: "#78350f"
  alert-aggressive: "#f87171"
  dark-alert-aggressive: "#991b1b"
  alert-diabetic: "#60a5fa"
  dark-alert-diabetic: "#1e40af"
  on-alert-in-heat: *ink
  on-alert-needs-rest: *ink
  on-alert-aggressive: *ink
  on-alert-diabetic: *ink
  # The category hues — food, medicines, vaccinations, an appointment, a double booking.
  # Not statuses, but fills that carry an icon, so they need the same light/dark pair.
  badge-food: "#2dd4bf"
  dark-badge-food: "#115e59"
  badge-medicines: "#fb923c"
  dark-badge-medicines: "#7c2d12"
  badge-vaccinations: "#f87171"
  dark-badge-vaccinations: "#991b1b"
  badge-appointment: "#03a9f4"
  dark-badge-appointment: "#075985"
  badge-double-booked: "#ff5722"
  dark-badge-double-booked: "#9a2c08"
  on-badge-food: *ink
  on-badge-medicines: *ink
  on-badge-vaccinations: *ink
  on-badge-appointment: *ink
  on-badge-double-booked: *ink
  # Foreground accents — the booking-status glyphs. The opposite case: the colour sits
  # *on* the surface, so each one is dark-in-light and bright-in-dark.
  icon-approved: "#006c45"
  dark-icon-approved: "#00a56c"
  icon-rejected: "#bd0048"
  dark-icon-rejected: "#ff4e79"
  icon-canceled: "#8a3d00"
  dark-icon-canceled: "#ffb77c"
  icon-pending: "#5f6368"
  dark-icon-pending: "#c4c7c5"
  icon-standby: "#7a5900"
  dark-icon-standby: "#ffd54f"
  # The compatibility scale (`KennelPickerDialog.tintForRating`): ten Tailwind steps,
  # unchanged in both schemes — a rating's hue must not shift with the theme.
  rating-1: "#dc2626"
  rating-2: "#ef4444"
  rating-3: "#f97316"
  rating-4: "#fb923c"
  rating-5: "#eab308"
  rating-6: "#facc15"
  rating-7: "#a3e635"
  rating-8: "#4ade80"
  rating-9: "#22c55e"
  rating-10: "#059669"
# The type roles, verbatim from `rasterStyle.tokens.typography` (theme/index.ts) and the
# two rules the sheet states for a page's own heading (`styles/raster/page.ts`).
typography:
  page-title: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "26px", fontWeight: 600, lineHeight: "1.15", letterSpacing: "-0.018em" }
  section: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "13px", fontWeight: 600, lineHeight: "1.2", letterSpacing: "0.005em" }
  title: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "15px", fontWeight: 500, lineHeight: "1.3" }
  body: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "13px", fontWeight: 400, lineHeight: "1.5" }
  label: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "13px", fontWeight: 500, lineHeight: "1.4" }
  compact: { fontFamily: "Geist, system-ui, sans-serif", fontSize: "12px", fontWeight: 500, lineHeight: "1.4" }
  overline: { fontFamily: "Geist Mono, monospace", fontSize: "10px", fontWeight: 500, lineHeight: "1.6", letterSpacing: "0.12em" }
rounded:
  xs: "2px"
  sm: "3px"
  md: "4px"
  lg: "6px"
  xl: "8px"
  full: "calc(infinity * 1px)"
spacing:
  xs: "2px"
  sm: "4px"
  md: "8px"
  lg: "12px"
  xl: "16px"
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.sm}", padding: "5px 10px", height: "28px", target: "44px", typography: "{typography.label}" }
  button-outline: { backgroundColor: "transparent", textColor: "{colors.on-surface}", border: "1px solid {colors.outline-variant}", rounded: "{rounded.sm}", padding: "5px 10px", typography: "{typography.label}" }
  band: { backgroundColor: "{colors.surface-container-low}", textColor: "{colors.on-surface}", border: "1px solid {colors.outline-variant}", rounded: "{rounded.sm}", headHeight: "34px", typography: "{typography.section}" }
  field: { backgroundColor: "transparent", textColor: "{colors.on-surface}", border: "1px solid {colors.outline-variant}", rounded: "{rounded.xs}", height: "28px", height-labeled: "48px", target: "44px", typography: "{typography.body}" }
  chip-status: { backgroundColor: "{colors.status-approved}", textColor: "{colors.on-status-approved}", rounded: "{rounded.md}", minHeight: "20px", typography: "{typography.compact}" }
  rail-row: { backgroundColor: "{colors.surface-container-low}", textColor: "{colors.on-surface}", height: "30px", activeBackground: "{colors.secondary-container}", activeTextColor: "{colors.on-secondary-container}", typography: "{typography.label}" }
---

# Design System: Petboarding

## Overview

**Creative North Star: "The Quiet Control Room"**

Petboarding's interface is a facility's working surface, built for people who keep it open all day: a **dense measure** for screens read in
a scanning rhythm, hierarchy drawn as a **contour** rather than a blur (a resting surface casts no shadow; the boundary is a hairline plus
one surface step), **one accent** generated from one source colour, and **colour spent only where it carries meaning** — a status, an alert,
a category, a rating. That thesis is the whole visual language; everything below is it, made numeric.

The language is **Raster**, a style of `unocss-preset-quasar`, selected in `packages/app/vitrify.config.ts` (`style: Raster`). It shares the
preset's one rule tree and one palette authority and changes measure, contour and the two type voices; the sheet emits its tokens as
`--q-*`, so a page reads the token, never a pixel. Identity is applied at **runtime**: `#4EBDC2` generates both schemes and
`setThemeColors(THEME_COLORS)` — `/configuration` plus this app's status pairs — writes it onto the running app. A deployment carries its
own source colour without a rebuild, and the runtime generator is the one that emits the stylesheet.

Confirmed rejections: pet-shop whimsy (paws, bones, mascots), cutesy marketing warmth, neutral grey enterprise defaults, and Material-era
elevation — a resting card that floats is not this system.

## Colors

One source colour — `#4EBDC2` — resolved at runtime into a full light and dark scheme; a page names a role (`primary`,
`surface-container-low`, `on-surface`), never a hex.

- **Deep Teal** (`primary`, `#00696d`; dark `#4cd9df`): the filled action, the focus mark, the selected state. `primary-container`
  (`#6ff6fc`) is an emphasised container and the inverse accent, used sparingly; `#4EBDC2` is the seed itself — the identity reference, not a
  surface colour.
- **Slate Teal** (`secondary` `#4a6364`, container `#cce8e9`): the active rail row (`itemActiveBg`) and secondary chips;
  `on-secondary-container` (`#041f20`) states the active row's ink. **Dusty Indigo** (`tertiary` `#4d5f7c`, container `#d5e3ff`) is a
  third-role accent that never competes.
- **Ink** `on-surface` (`#191c1c`, dark `#e0e3e2`); **Slate Ink** `on-surface-variant` (`#3f4949`) for secondary text, overlines and counts;
  **Paper** `background`/`surface` (`#fafdfc`) as the canvas.
- **Surface ramp** `surface-container-lowest` `#ffffff` → low `#f2f4f4` → container `#eceeee` → high `#e6e9e8` → highest `#e0e3e2` (dark
  `#191c1c` → `#323535`): the hierarchy. A band's head sits on *low*, a canvas field on *highest*, a disabled or deceased row on *high* with
  `on-surface-variant` ink.
- **Outline** (`#6f7979`, dark `#899393`) / **Outline Variant** (`#bec8c9`, dark `#3f4949`): the hairline family; `separatorColor` is
  `--q-outline-variant`. **Error** (`#ba1a1a`, dark `#ffb4ab`) for a failed field or a destructive confirm; its generated aliases —
  `positive` `#006c45`, `negative` `#a73a00`, `info` `#24cee1`, `warning` `#dac940` — are the only legitimate source for a figure that moved.

### Status (fixed operational vocabulary)

Five statuses, one meaning each, everywhere: calendar, agenda, list, legend, chip.

| Status | Fill (light) | Fill (dark) | Meaning |
|---|---|---|---|
| `approved` | `#4ade80` | `#14532d` | approved booking or daycare day |
| `rejected` | `#f87171` | `#991b1b` | rejected |
| `canceled` | `#ff5722` | `#9a2c08` | canceled (also a double booking) |
| `pending` | `#9e9e9e` | `#424242` | awaiting a decision |
| `standby` | `#facc15` | `#713f12` | reserve list — yellow always means "reserve" |

Each fill carries its own ink: `on-status-<name>` resolves to the scheme's `--q-on-surface`. One fixed light fill under an ink that flips
with the scheme measures 1.04–2.45:1 in a dark theme across the fills this app shipped, which is why ADR 005 makes a status a pair and not a
hex.

- **Disabled and deceased are not statuses**: a surface step plus reduced emphasis (`surface-container-high` with `on-surface-variant`). A
  sixth status breaks the vocabulary, and a grey *palette* step cannot follow a colour scheme — it read as a bright block on a dark page.
- **Badge hues are tokens too** (`badge-food`, `badge-medicines`, `badge-vaccinations`, `badge-appointment`, `badge-double-booked`), each
  with its own `on-badge-*` ink; **booking-status glyphs are foregrounds, not fills** (`icon-*`, one value per scheme, no ink). **Pet alerts
  carry their own tokens** (`alert-in-heat`, `alert-needs-rest`, `alert-aggressive`, `alert-diabetic`), keyed off the `PET_ALERT_CONDITIONS`
  enum; amber, not yellow, for needs-rest.
- **Announcement types are a word, not a hue**: `priority` and `urgent` share one red already, and a third red would be a sixth hue doing a
  word's job.

### Named Rules

**The Source Rule.** Identity flows from `#4EBDC2` through the runtime theme, never from a hand-picked hex: a new surface reads `primary`,
`surface-container-*`, `on-surface`.

**The Status Meanings Rule.** The five status colours mean exactly one thing each. Green never decorates, grey never means success, yellow
always means "reserve".

**The Status Ink Rule.** A status fill always carries its own ink (`text-on-status-*`), and a colour that sits *on* the surface — a glyph,
an indicator that is not a fill — needs a value that reads in both schemes (`icon-*`), never a mid-shade that washes out on a dark surface.

**The Compatibility Scale Rule.** Pet-to-pet compatibility is a ten-step scale, red → emerald, the one place a red-to-green ramp is
legitimate: it encodes a rating, not a status. It appears only where the rating is shown (the kennel picker's chips and legend), paired with
the number and a band word (Poor / Fair / OK / Good / Great), never as colour alone, and it keeps its hue in both schemes.

## Typography

**Text Font:** Geist (`Geist, system-ui, sans-serif`), variable `wght 100..900`, shipped by the style (`rasterFonts: 'asset'` →
`public/fonts/geist-latin-wght.woff2`, SIL OFL 1.1). **Mono Font:** Geist Mono for figures, ids, dates and the overline voice. **Numerals:**
`font-variant-numeric: tabular-nums` on the body — Geist's digits are proportional by default, so a money column is ragged without it. The
shipped subset has no `zero` feature, so a slashed zero is not claimed.

**Character:** two voices and the roles below. Text is Geist in the 13px body voice; a figure is tabular, in a column that lines up. Hierarchy
comes from weight and one larger page title, not from a ladder of sizes.

| Role | Token | Measure | Used for |
|---|---|---|---|
| Page title (`h1`) | `headlineLarge` + `.q-page h1` | 600 26px/1.15, −0.018em | the route's one visible heading |
| Section (`h2`) | `.q-page h2` (label voice) | 600 13px/1.2, 0.005em | a section inside a page, never a second title |
| Title | `titleMedium` | 500 15px/1.3 | band emphasis, a state message's title |
| Body | `bodyMedium` | 400 13px/1.5 | default copy, list rows, table cells |
| Quiet body | `bodySmall` | 400 12px/1.45 | a sentence under a state title |
| Label / control text | `labelLarge` | 500 13px/1.4 | buttons, field labels, rail rows |
| Compact / meta | `labelMedium` | 500 12px/1.4 | secondary metadata, chips |
| Overline / figure | `labelSmall` | 500 10px/1.6 Geist Mono, 0.12em caps | ids, dates, counts, rail group labels |

The page title is a measure of its own (`styles/raster/page.ts`): the preset's `.text-h*` are rem literals no route declares, so an `h1`
written by a page rendered at the browser default before this rule existed. `26px/−0.018em` lives where the style's other measures live and
reads `--q-font-family`, so a deployment that re-tunes type keeps its title in step.

### Named Rules

**The Overline Rule.** Ids, dates, counts and rail group labels use the mono overline: 10px, weight 500, uppercase, `0.12em` tracking,
`on-surface-variant` ink — a deliberate token, not a missing font.

**The Tabular Rule.** A number in a column renders with `tabular-nums`, and in Geist Mono where the eye compares it down a list.

**The One Title Rule.** One `h1` per page, drawn by the sheet; a section gets an `h2` in the label voice. No `.text-h*` utility, no second
display size, no page heading in the app bar.

## Measure and layout

The spatial model is a page frame: a `q-page` that owns its insets (`.q-page--flush` drops the padding when a page carries its own head band
and rhythm), one head band under the title, and rows that are counted. Wide data surfaces keep a `min-width: 600px` canvas inside horizontal
scroll rather than shrinking below legibility.

| Role | Value | Used for |
|---|---|---|
| Control box, no label | 28px (`controlHeight`) | button, dense field, chip row, toggle host |
| Control target | 44px (`controlTarget`) | the hit area every control grows to, never the painted box |
| Control box, labelled | 48px (`fieldControlHeightLabeled`), 44px dense and auto | a field that stacks label over value |
| Field clearance | 24px (`fieldLabeledPaddingTop`), floated label 8px (7px dense) | the label's clearance above the value |
| One-line row | 30px (`itemMinHeight`), 26px dense (`itemDenseMinHeight`) | rail rows, list rows, context-column rows |
| Two-line row | 36px (`item/rules.ts`) | a row carrying a name and a metadata line |
| Band head | 34px (`bannerMinHeight`) | the ruled head of a section band |
| Toolbar | 40px (`toolbarMinHeight`) | the app bar and the drawer's head |
| Chip | 20px (`chipMinHeight`) | the densest status carrier |
| Drawer insets | 8 / 24 / 40px | a drawer's first, second and third level |
| Spacing ladder | 2 / 4 / 8 / 12 / 16px (`spaceXs…spaceXl`) | every gap a page states; 2px is optical alignment |
| Radii | 2 / 3 / 4 / 6 / 8 / full (`radiusXs…radiusFull`) | `radiusFull` is `calc(infinity * 1px)`, so "rounded" is a pill |
| State layers | 0.04 hover / 0.08 focus / 0.10 press / 0.12 dragged (`hoverOpacity`…) | a tint, not a wash |
| Motion | 80 / 120 / 200ms | `durationShort/Medium/Long` on `cubic-bezier(.2,0,0,1)` |

**The Role Rule.** A page names a role, never a pixel value; a pixel value in a `.vue` file is a ratchet defect.

**The Target Rule.** 28px is the painted box, 44px is the target (`--q-control-target`, an `::after` inset on `q-btn`, `q-toggle`,
`q-checkbox`, `q-radio` and every field's native input). `.q-item::after` carries the box but stays non-interactive, so a row's overshoot
cannot steal its neighbour's click. A labelled field beside a label-less one aligns because 48px and 28px share one row height.

**The Reduced-Motion Rule.** `prefers-reduced-motion: reduce` zeroes the duration tokens; nothing may depend on `transitionend` — no
listener exists in either repo, and one that appears is the bug.

## Contour and depth

Depth is a contour. A resting surface casts **no** shadow (`elevationLevel0` and `elevationLevel1` are both `none`; `btnShadow` is `none`).
Hierarchy is drawn in three moves only: an outline, a surface step, and space.

- **The boundary is a hairline**: `separatorColor`, a band's border, a rail's edge and a field's rest border are `--q-outline-variant` at
  1px. Bands, lists and drawers are ruled, not framed — never boxes inside boxes.
- **The step is the ramp**: a band's head on `surface-container-low`, a canvas field on `surface-container-highest`, a disabled row on
  `surface-container-high` with `on-surface-variant` ink. A second step is earned by state.
- **The elevation scale is for transient layers only**: `elevationLevel2` `0 4px 10px -6px rgba(0,0,0,.22)` for a popover, 3 for a menu or
  dialog, 4–5 for a snackbar and material in motion. Nothing that rests uses one.

**The No Resting Shadow Rule.** A card, a band, a table, a row draw no shadow — a shadow on a surface that is not floating is the same defect as
a border added on top of one. **The One Step Rule.** A surface moves one step on the ramp for one reason; two tints plus a shadow is a third,
unstated elevation system.

## Shapes

Six radii and nothing else: **2px** (`radiusXs`, a field, a push button), **3px** (`radiusSm`, what `btnRadius` resolves to — an outline button and a band), **4px** (`radiusMd`, what `cardRadius` resolves to — a chip and a card), **6px** (`radiusLg`), **8px** (`radiusXl`), **full** (`calc(infinity * 1px)`, a pill). `cornerCircle` is for a round icon button only. Nothing is softly rounded for comfort: a control reads as a ruled box with a corner, and radius is never a per-page variable.

## Components

- **Buttons:** 3px corner (`btnRadius` → `radiusSm`), `btnPaddingY 5px` / `btnPaddingX 10px`, 28px box, 500 12.5px/1.2 label
  (`btnFontSize`), `text-transform: none`. Primary is filled `primary` on `on-primary`, `unelevated`; outline is transparent `on-surface` on a
  1px `outline-variant` border (the "Add" pattern); flat is a quiet `on-surface` action. Focus is a 2px `primary` ring offset 2px
  (`rasterFocusRingRules`).
- **Chips and badges:** `chipMinHeight 20px`, 4px corner, compact type, a status or badge fill with its own ink. A removable selection chip
  carries `primary`; dark mode uses the token pair, so no chip relies on a light 400 shade under a flipping ink.
- **Bands and containers:** 3px corner, 1px `outline-variant` border (`border-solid` is stated because Quasar ships no preflight), head row
  at 34px on `surface-container-low` with its own bottom rule, no shadow, and the band's inset stated once (`SectionBand`) rather than by each
  page.
- **Inputs and fields:** outlined — 2px corner (`cornerExtraSmall`), 1px rest border, 28px control, 13px value, floated label with its
  clearance above. Focus marks the box in `--q-primary` at 2px plus an inner state layer; the `:focus-visible` ring sits on
  `q-field__control`, the box the person sees. Error colour on label and border; disabled drops the container's contrast instead of greying
  text alone.
## Navigation

The rail is grouped and persistent: `FRONT_DESK`, `BACK_OFFICE`, `SETTINGS` and — for a customer — `MY_ACCOUNT` (`navigation.destinations.ts`), rendered as the rail's rows at
30px, the active row on `secondary-container` with `on-secondary-container` ink, and a bar toggle that collapses it to icons and
expands it back. ≥1024 rests it **expanded**: the grouped rows are the navigation, and an icon-only rail that must be opened to recall
what a glyph meant is a rail of guesses. 600–1023 offers the same rail as an overlay;
<600 replaces it with a footer bar carrying the active role's first three destinations plus **More**. An icon-only destination keeps its name
in `aria-label` and a tooltip. An account holding two roles states its switch above the rail (`View as`), stored per account, and the rail and bar re-render for
it. No destination is hidden in an expansion tree, and no navigation lives in the app bar.

A customer is not staff. An account whose roles hold no staff role renders the customer set — never the front desk — and a customer's
destinations group under `My account`, in the customer's own words. The customer surface is `/account` and its five children; the landing
summarises them as five bands (details, pets, next stay, contact people, daycare) rather than repeating the rail as a list of links, and an
empty band carries the first action for that record instead of a bare link. A record a customer reads states its values in full:
`FieldList` wraps rather than ellipsizing, because a truncated birth date is not a birth date and a tooltip does not exist on a phone.
Every page owns its create action where the page states it — the head-band button (`PageHeader`
#actions`, whose shared frame is `ResourceScreen`) or a band action — and **no page carries a
floating button**: the phone layout used to grow one the desktop did not, which makes a control
available to half the people who need it. `/user` is the sign-in page (email, change e-mail,
change password, sign out) with one band that opens `/account`.

### Signature components

- **Section band** (`SectionBand`): a ruled band whose head states the section's `h2`, an optional mono count and the section's own
  controls; rows below are unbordered. It is the box a page's section sits in.
- **Context column** (`ContextColumn`, `q-drawer--right`): the frame's right column, a step below the page surface with the rail's own
  hairline, rows at 30px, header labels in the overline voice. It holds what the person is being asked to decide, and it renders one body
  per role: the back-office queues for staff, `CustomerContextItems` — a booking to approve, a vaccination to check — for a customer.
- **Resource screen** (`ResourceScreen`): the frame every configuration list shares — the `h1`, the create affordance, the states, the band,
  the pager; a page keeps its rows, dialogs and forms.
- **Kennel picker:** rating-tinted occupant chips, the compatibility legend (the one legitimate red-to-green ramp) and a status legend row
  (badge plus overline label) that makes the colour dictionary visible.
- **Month calendar:** day buttons on the 3px corner, today's ring in `primary`, booked days filled by status, adjacent-month days dimmed, a
  period title between `‹`/`›` month destinations.
- **Invoice control** (`InvoiceButton`): one 44px control per booking row, and its state *is* the money — green "Paid in full", orange with
  the balance still due ("€240.00 still due"), the rejected ink for a refund ("€120.00 to refund"), grey when the balance is unknown. The
  amount is in the accessible name, because a coloured icon is not a sentence. No check-and-exclamation pair stacked behind absolute
  positioning, and no duplicate "sync" button beside it.
- **Costs panel** (`BookingCosts`): the lines are the working, the panel is the answer — subtotal, VAT per rate, total, the required down
  payment and what has been paid so far, in the deployment's currency and locale. A missing amount is `-`, never `€NaN` or a fake `€0.00`.
- **A refusal is a sentence, not a 500.** A shop rule the person met ("You cannot cancel dates in the past.") arrives as
  `PRECONDITION_FAILED` with the rule's own words, the client's error notice repeats that sentence, and the page does not add a second
  "something failed" toast to the same event.

## Page grammar

Six archetypes cover every route, and each list is **ordered**: it is the reading order and the tab order, so it is the accessibility
contract as much as the visual one. Every archetype begins with `PageHeader`, the only thing that renders the `h1`: (1) a back control or
breadcrumb when the page is a record reached from a list, (2) the `h1`, (3) one line of context (count, period, identifier) in the meta
voice, (4) page actions end-aligned on the title row (one primary, the rest behind overflow; below 600px the title takes the line and the
actions follow), (5) a filter/search row as a second row when the page is a list. The app bar carries orientation only.

| Archetype | Ordered content |
|---|---|
| **List** | header → actions → filter/search → a `role="status"` count → the records (a table for comparison, a row list for one-at-a-time; never a card grid) → a per-row action where the list *is* the workflow → a summary row when numbers matter |
| **Record** | back → `h1` = the identifying name, identifier in the overline voice → record actions (Edit primary, destructive behind a confirm) → **state as a word**, never icon-plus-tooltip → related sections, each its own `h2`, ordered by what the operator acts on first → a read-only label/value grid → print/export last, behind overflow |
| **Form** | `h1` naming the *task* → one sentence of context when reached from a record → `h2` groups past ~8 fields → fields in the operator's order, `lazy-rules` on every one → inline error in **text** under the field, a summary only after a failed submit with more than one → `Cancel | Save` at the end, Save last → a dirty guard on navigate-away → on success, back to the record with the changed value visible and one status message |
| **Hub** | `h1` → the three or four numbers that answer "how is today" first → one primary action for the moment → destinations as rows with a word for state and a count where it applies → a "needs attention" region last, with a link |
| **Public content** | a visible `h1` → one measure-limited prose column (`max-w-[75ch]` inside the grid, not instead of it) → exactly one action → the shared document renderer → all four states |
| **Print** | a visible `h1` plus the sheet's date in words → the sheet body, no chrome, light tokens → a screen-only back control → count/summary where the design of record asks → no dark variant (print is light by definition) |

### The four states

One component owns them: `PageState`, with `StatusRegion` and `announce()` for the words.

- **Loading** — a skeleton whose box geometry equals the loaded geometry (zero CLS), shown after 150ms and held ≥300ms, so a fast response
  never flashes and the swap never reads as a flicker.
- **Empty** — two states, two sentences, two actions: *first-use* ("No customers yet" → create) and *no-results* ("Nothing matched" → clear
  the filter).
- **Error** — a page-level region with a sentence and Retry; an inline error when one field failed; a toast only for a transient result the
  page already reflects. **Success** — the page itself, plus a status message.

**The One `h1` Rule.** Exactly one visible `h1` per route, owned by the page. A route that renders `PageHeader` declares `meta.pageHeader`;
every other route keeps the shell's `sr-only` heading (`MainLayout`), so the count stays one while the migration completes. Zero or two
`h1`s fails the frame spec.

**The Announced State Rule.** A change the eye would miss is announced: `announce()` writes the shell's one `role="status"` /
`aria-live="polite"` region, clearing the text first so the same sentence twice is still spoken. A silent save is a defect, and
`console.error` as the only error handling is not an error state.

## Petboarding specifics

- `packages/app/vitrify.config.ts` selects `style: Raster` and passes `sourceColor: env.VITE_SOURCE_COLOR` (`#4EBDC2` by default; a
  deployment may override). `presetWebFonts` is an empty map — no build-time font fetch.
- `src/theme-tokens.ts` is the app's extra colour layer (ADR 005): the five status pairs, the four alert conditions, the five badge hues and
  the five foreground glyphs, merged over `/configuration`'s `THEME_COLORS` in `App.vue` and written by `setThemeColors`. The ink is
  `--q-on-surface` and is not stored there.
- `src/navigation/destinations.ts` is the single source for the rail and the phone bar: group, order and roles per destination, with `manager` and `intern` mapped onto the employee set for navigation only.
- A new stay starts **today** at the earliest (`BookingForm.earliestSelectable`); a stay that has already started keeps its own start in
  range for an edit, and staff may reach 14 days back. A stay that starts today is still cancellable — the room is occupied from the start
  time, not from midnight.
- The compatibility scale lives in `KennelPickerDialog.tintForRating`; `PET_ALERT_CONDITIONS` in `packages/tools` is the closed enum behind every alert token. English and Dutch ship equally: every string, date format and flow exists in both.

## Do's and Don'ts

### Do:

- **Do** read a role token (`--q-body-medium`, `--q-surface-container-low`, `--q-on-surface`); a new surface names the role and inherits
  both schemes for free.
- **Do** keep the measure: 13px body, 28px control, 30px row, 48px labelled field — a role, not a pixel.
- **Do** draw hierarchy with the hairline and one step on the surface ramp; `SectionBand` is the shape a section takes.
- **Do** give a status its fill *and* its ink (`on-status-*`), with the five meanings fixed, and render all four states through `PageState`
  and say what changed through `announce()`.
- **Do** own exactly one visible `h1` per route in `PageHeader`, declare `meta.pageHeader` when a route does, and give every state a word: a status is "Standby", not a yellow dot with a tooltip.
- **Do** ship every string, date format and flow equally in English and Dutch.

### Don't:

- **Don't** use `text-h*`, `text-caption`, `text-subtitle*`, `text-overline` or `text-body*`: the roles are `headlineLarge` (page title),
  `titleMedium`, `bodyMedium`, `labelLarge`, `labelMedium`, `labelSmall`.
- **Don't** spend palette steps (`bg-green-2`, `color="warning"`): a status, an alert, a badge or a rating has a token; anything else has no
  colour.
- **Don't** put a shadow on a resting surface, or stack a border on top of one — and don't invent a sixth status, a fourth announcement hue,
  or a radius outside 2 / 3 / 4 / 6 / 8 / full.
- **Don't** wrap body copy in a card, or a record list in a card grid — a list is rows or a table.
- **Don't** leave an interactive control with only its painted 28px box: the target is 44px.
- **Don't** hardcode a hex, radius or spacing value in a `.vue` file, and don't patch Quasar or the preset inside the app: a shared defect
  is fixed upstream in `unocss-preset-quasar` with a changeset, then linked (ADR 002).

## How this is verified

**The ratchets** (`raster-v2-contract.md` §10) — each reports a number, and a page wave reports it: palette steps
(`bg-(green|red|yellow|blue|orange)[-0-9]*`, `color="(red|green|yellow|warning)"`) 0; legacy type utilities (`text-h[1-6]`, `text-caption`,
`text-subtitle[12]`, `text-overline`, `text-body[12]`) 0; one visible `h1` per route with no heading-level jump; unnamed icon-only controls
0; `console.error` as the only error handling 0; every list page rendering all four states; no pixel value in a `.vue` file for a role the
ladder names; the preset's own suite, `tsc`, oxlint, `oxfmt --check` and MD3/MD2 parity green.

**The specs that guard the frame.** `frontend/page-frame.spec.ts` walks every public, employee, admin, account and print route and fails on
a route that is not on the frame: one `h1`, visible, inside `.page-header`, with `q-page--flush` and no page padding.
`frontend/configuration-crud.spec.ts` asserts every configuration screen owns one visible `h1`, creates through its band, and renders the
error state with a retry on a failed request. `frontend/controls.spec.ts` asserts accessible names on header and row controls;
`frontend/header-titles.spec.ts` keeps the count at one; `frontend/mobile-shell.spec.ts` asserts every visible primary control is ≥44px tall
at 375px and that the drawer does not cover the content.

**The preset's parity gate.** `unocss-preset-quasar`'s `test/_parity-snapshot.test.ts` and `test/parity-coverage.test.ts` render a consumer
that keeps MD3/MD2 byte-identically, so a Raster change cannot leak out of the style — the condition every token edit above is made under.

**Where the sheet and this document still differ** (recorded, not hidden):

- `fieldControlHeightLabeled` / `…Dense` / `…Auto` are still literals 48 / 44 / 44px; the contract's form is one `calc()` over the label role's line box.
- `radiusSm` is 3px where the contract's ladder lists 2 / 4 / 6 / 8 / 12 / full; this document states the emitted scale. The mono overline is `labelSmall` at 10px, not the 12px the contract names, and a band's count is stated as `10.5px` in `SectionBand.vue` — ratchet 7's business.
- A band's border, `separatorColor` and the outline button's border are `outline-variant` (1.67:1); the contract (§4.2) makes an *identifying* boundary `--q-outline` (4.38:1). That is a preset change, not a page one.
