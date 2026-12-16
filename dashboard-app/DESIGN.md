---
name: Command Center
description: One operator's dashboard over the CloudTransition workspace; a navy instrument ground lit by one orange signal.
colors:
  void: "#050b16"
  panel: "#0e1d33"
  panel-deep: "#0a1628"
  panel-hi: "#14294a"
  glass: "rgba(14, 29, 51, 0.72)"
  glass-deep: "rgba(10, 22, 40, 0.8)"
  glass-hi: "rgba(20, 41, 74, 0.74)"
  border: "#223b60"
  border-light: "#182d4c"
  ember: "#ff7a1a"
  ember-deep: "#c95a0a"
  ember-light: "#ffa04d"
  ember-text: "#ff9a47"
  on-ember: "#1c0e02"
  ember-hot: "#fff1ce"
  accent-soft: "rgba(255, 122, 26, 0.16)"
  gold: "#ffc247"
  ink-strong: "#f5f9ff"
  ink: "#dbe6f5"
  ink-mid: "#b4c5dc"
  ink-muted: "#9db1cc"
  bright: "#e9f1fc"
  green: "#5fcf8a"
  yellow: "#f2c14e"
  red: "#ff7b72"
  blue: "#6aa9ff"
  purple: "#aa9cff"
  teal: "#4fd1c5"
  sage: "#86d6a2"
  level-1: "oklch(0.72 0.035 255)"
  level-2: "oklch(0.74 0.1 255)"
  level-3: "oklch(0.8 0.14 248)"
  level-4: "oklch(0.9 0.1 235)"
typography:
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    letterSpacing: "-0.2px"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  readout:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "20px"
    fontWeight: 600
    fontFeature: "tnum"
  data:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "12px"
    fontWeight: 400
    fontFeature: "tnum"
  prose:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.8
rounded:
  none: "0px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "18px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.on-ember}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-primary-hover:
    backgroundColor: "{colors.ember-light}"
    textColor: "{colors.on-ember}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-ghost-hover:
    backgroundColor: "{colors.border-light}"
  card:
    backgroundColor: "{colors.glass-hi}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "20px 22px"
  card-note:
    backgroundColor: "{colors.glass-deep}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "20px 22px"
  input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
    padding: "7px 9px"
    height: "44px"
  badge:
    backgroundColor: "{colors.panel-deep}"
    textColor: "{colors.ink-mid}"
    typography: "{typography.label}"
    rounded: "{rounded.xl}"
    padding: "4px 9px"
  nav-tab:
    backgroundColor: "transparent"
    textColor: "{colors.bright}"
    rounded: "{rounded.sm}"
    padding: "6px 7px"
  nav-tab-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.ember-light}"
---

# Design System: Command Center

Normative tokens live in the frontmatter above and in `static/tokens.css`, which is the single source for the dashboard, the reader and the skill registry. Technical rationale, shell layers, per-tab layout, motion timings and pinned contracts stay in [`.impeccable/design-full.md`](.impeccable/design-full.md); read the section you need there.

## Overview

**Creative North Star: "The Ember Instrument"**

A deep navy ground sits under every tab, and one orange signal is the only voice that rises from it. Everything else is instrument: translucent navy panels marked by ember corner brackets, telemetry rows with hairlines and mono values, and ink that steps down from near-white to a muted blue-grey. The page stays quiet until something needs the operator; then it speaks in orange, or in a state hue whose meaning the text already states.

The system is dense but calm. Each tab leads with one focal instrument and keeps detail one step away. Data is drawn from real values (bars, rings, arcs), never from image assets, and no value pretends to a precision the source file does not have. Depth comes from glass layering over the navy ground, not from drop shadows.

**Key Characteristics:**
- One navy world across all tabs; one orange signal.
- Colour is state: every coloured mark repeats something the text says.
- Square glass panels with two 10px ember corner brackets.
- Inter for all interface text; JetBrains Mono with tabular numerals for every measured value.
- Gold is reserved for focus.

## Colors

A deep navy ground with three navy faces, a five-step cool ink ladder, one orange signal, and seven state hues re-lit to hold contrast on the panels.

### Primary
- **Signal Ember** (`ember`): the one signal. Active tab, primary button, progress fills, counts, corner brackets, live marks. Hover lifts to **Lit Ember** (`ember-light`); pressed and borders use **Banked Ember** (`ember-deep`). Orange text on a panel uses **Ember Text** (`ember-text`, 6.8:1+), and text on an orange fill uses **Coal Ink** (`on-ember`, 8:1). **White-Hot Ember** (`ember-hot`) is light, not colour: the bright centre of the boot screen's ignition line only, never text, state or a fill.

### Secondary
- **Focus Gold** (`gold`): the focus ring on every focusable control and the active week step. Never decoration, never a fill.

### Tertiary
State hues, each ≥ 4.5:1 on the panels and mirrored by `SAFE_HUES` in `core/config.py` (a test pins the pairing):
- **Healthy Green** (`green`): done, healthy, progressing.
- **Caution Yellow** (`yellow`): warns, needs action, paid.
- **Alarm Coral** (`red`): critical, overdue, blocked.
- **Planned Blue** (`blue`): information, planned, new.
- **Category inks** (`purple`, `teal`, `sage`): realm and group identity only.
- **Proficiency ladder** (`level-1` to `level-4`): one blue hue rising in lightness and chroma for skill level. A level is not a verdict, so it never uses red or green.
- **Money flow inks** (`flow-in`, `flow-out-1` to `flow-out-4`, `flow-debt`, `flow-kept`): Money tab only, group identity for where a dollar goes. Cash in is cyan, spending steps down one violet hue by section, debt is rose, savings is mint; each repeats an adjacent name through an 8px swatch. Fills mix the ink into `panel` (hatched = draft amount, solid = verified) and carry `ink-strong` labels (4.9:1+); swatches hold 3.3:1+ on the panels.

Each hue has a 12–16% tint in `tokens.css` (`--green-light` and siblings) for badge grounds.

### Neutral
- **Deep Void Navy** (`void`): the page ground.
- **Instrument Navy** (`panel`), **Recess Navy** (`panel-deep`), **Lifted Navy** (`panel-hi`): raised, recessed and focused faces. They are the contrast baseline; on screen the faces render as their glass equivalents (`glass`, `glass-deep`, `glass-hi`) frosted by `blur(14px) saturate(130%)`.
- **Hairline** (`border`) and **Inner Rule** (`border-light`): 1px panel edges and dividers inside a panel.
- Ink ladder: **Headline White** (`ink-strong`), **Body Ink** (`ink`), **Secondary Ink** (`ink-mid`), **Faint Ink** (`ink-muted`, ≥ 6.4:1 on every panel, contract-tested), and **Ground Text** (`bright`) for text sitting directly on the void.

### Named Rules
**The One Signal Rule.** Orange marks the active, the primary and the live. If two orange things compete on one screen, one of them is wrong.

**The Colour Is State Rule.** Hue never decorates. Every coloured mark repeats something the adjacent text already says; remove the colour and no meaning is lost.

**The Gold Is Focus Rule.** Gold appears only where keyboard focus or the active week step is.

## Typography

**Display Font:** none; the system has no display tier.
**Body Font:** Inter (with -apple-system, BlinkMacSystemFont, sans-serif), self-hosted variable font.
**Label/Mono Font:** JetBrains Mono (with Fira Code, monospace), self-hosted.

**Character:** A neutral grotesque that recedes behind the data, paired with a mono that makes every number line up like an instrument readout.

### Hierarchy
- **Headline** (700, 24px, -0.2px tracking): page titles in the header, one per tab.
- **Title** (700, 16px): panel titles, with a 1px inner rule underneath.
- **Body** (400, 14px, 1.5–1.6 leading): prose, descriptions, notes.
- **Label** (600, 12–13px): buttons (12.5px), navigation tabs (13px), badges (12px), metadata. Nothing on screen goes under 12px.
- **Readout** (mono 600, 20px, tabular): header telemetry values.
- **Data** (mono 400, 12px, tabular): ids, dates, counts, paths, measured values and form inputs.

### Named Rules
**The Measured Value Rule.** Anything that was counted, dated, timed or addressed is set in JetBrains Mono with tabular numerals. Words stay in Inter.

**The Twelve-Pixel Floor Rule.** No interface text below 12px. The printable prep sheet is a paper document and is measured in points instead.

### Reader

The reader is a Read-mode document surface and the one place with a reading face: Newsreader 400–700 sets prose, headings and quotes, while its chrome (search, file tree, keys, buttons) uses the same self-hosted Inter and JetBrains Mono as the dashboard. The serif never appears in application chrome. Prose blocks cap at a 68ch measure with 1.8 leading, and the twelve-pixel floor holds throughout the reader's chrome.

Its reading scale is a document scale, not the interface ramp: 34px h1, 24px h2, 18px italic h4, 16px prose and lists, 15px quotes. It exists only inside the reader's content column; interface chrome stays on the Label and Data roles.

## Layout

Every tab follows a perimeter-HUD composition. A header carries the title and one line of context on the left and the page's figures on the right as a telemetry readout. A command bar under it holds filters, segmented controls and the page's main action. The stage is a 12-column grid: one focal panel (8 or 12 columns) first in source order, 4-column wings beside it, full-width docks below. The week sits in a fold column on the left of every tab.

Spacing follows a 4-based scale (4, 8, 12, 16, 24, 32, 48): tight inside a group, generous between groups. List–detail tabs (Interviews, Agents) put a sticky filterable list (4 columns) beside the selected item (8).

Responsive: the stage collapses to one column under 960px, or under 780px of page width through a container query. The header readout wraps under the title under 900px. Navigation scrolls sideways under 640px with 44px targets. Keyboard-hint docks hide on touch and under 960px. List–detail stacks the list above the detail with a "Back to list" control under 960px. Per-tab focal and wing assignments are in design-full.md §4.

## Elevation & Depth

Depth is glass layering over the navy ground, not shadow. Panels are translucent navy faces frosted by a 14px blur, so the ground shows through every surface. A raised card adds a cool 160° sheen on its upper-left edge, a faint ember dot grid, and a 1px inset top highlight; nothing casts a drop shadow. There is no Z-axis: Today's panels sit in the same flat scrolling grid as every other tab.

### Shadow Vocabulary
- **Top highlight** (`box-shadow: 0 1px 0 rgba(106, 169, 255, 0.12) inset`): the lit top edge of every card.
- **Note rule** (`box-shadow: inset 0 2px 0 #ff7a1a`): the orange top edge of a standing note (`card-dark`), used instead of corner brackets.
- **Active tab underline** (`box-shadow: inset 0 -1px 0 #ff7a1a`): the signal under the active navigation tab.

### Named Rules
**The No Drop Shadow Rule.** Surfaces never float on a cast shadow. Separation comes from the glass face, the 1px hairline and the inset highlight.

**The One Frost Rule.** Blur the outer surface only. Never stack backdrop blur on nested panels.

## Shapes

Instrument geometry. Panels, readouts and stat boxes are square (0px) with a 1px hairline and two 10px ember corner brackets, top-left and bottom-right, 2px thick. Standing notes drop the brackets for a 2px orange top rule. Small controls round gently: buttons, inputs, selects and navigation tabs at 6px. Badges and pills are fully round (18px). Cards inside the list–detail deck keep the 10px radius and no brackets; the 14px step is declared but unused. New panels are square.

## Components

### Buttons
Compact and decisive; one orange button per decision.
- **Shape:** gently rounded (6px), 1px border.
- **Primary:** Signal Ember fill, Coal Ink text, 600 weight at 12.5px, 7px × 14px padding, Banked Ember border.
- **Hover / Focus:** hover lifts the fill to Lit Ember (dark ink holds 9:1 on it); press scales to 0.97; focus draws a 2px Focus Gold outline offset 2px. Transitions run 120ms on the standard ease.
- **Ghost:** transparent fill, Body Ink text, Hairline border; hover fills with Inner Rule. Use for every secondary action.
- **Disabled:** 40% opacity, no transform.

### Chips
- **Style:** badges are round pills (18px) on Recess Navy with a Hairline border and Secondary Ink text at 12px/600; a state badge swaps to its hue's ink on that hue's 12–16% tint.
- **State:** segmented filters on list–detail tabs mark the pressed segment (`aria-pressed`) with a 9% white wash and an inset top highlight, not the signal, and carry a 12px count in Faint Ink.

### Cards / Containers
- **Corner Style:** square (0px) with ember corner brackets.
- **Background:** Lifted glass (`glass-hi`) with the cool sheen and dot grid; standing notes use Recess glass (`glass-deep`) and the orange top rule.
- **Shadow Strategy:** inset highlight only (see Elevation & Depth).
- **Border:** 1px Hairline; the panel title sits over a 1px Inner Rule.
- **Internal Padding:** 20px × 22px, 16px between cards.

### Inputs / Fields
- **Style:** Instrument Navy face, 1px Hairline, 6px radius, mono 12px text, 44px minimum height, an ember caret. Placeholders use Faint Ink at full opacity.
- **Focus:** 2px Focus Gold outline offset 1px.
- **Error / Disabled:** errors are stated in words in an adjacent `role="status"` line, never by colour alone.

### Navigation
Fifteen tabs in four groups (Operate, Career, Learning, System) in a frosted masthead, one divider between groups. Tabs are 13px/600 Ground Text, transparent with a 6px radius; hover takes a 14% blue wash. The active tab is the one filled pill (13% ember wash, Lit Ember text, ember border and a 1px ember underline) at the same weight as its neighbours, so the row never shifts. Reader keeps a dashed outline because it leaves the app.

### Telemetry Readout
The signature component. A header `<dl>` of figures set in mono 20px/600 Headline White over small labels, framed like a panel with its own corner brackets. It replaces rows of stat boxes on every tab; under 900px it wraps into a grid under the title.

## Token deviations

Intentional departures from `tokens.css`, each with its reason. Anything absent from this list is drift, not style.

- **Mobile input guard (16px).** Under 640px the Run page's text fields and selects set 16px instead of the 12px Data role, because iOS zooms the page when a focused field is under 16px. A platform guard, not a change to the type scale.
- **Reader reading face.** Newsreader for prose only (see Typography → Reader). It is a Read-mode reading serif, never a second identity, and never reaches chrome.
- **Cool sheen literal.** The sheen `rgba(106, 169, 255, …)` appears as a light value for an optical effect in `ground.css` / `neon-today.css`; it never carries text, state or identity.
- **`--deck-*`.** Aliases of canonical tokens for the deck cards only; never a second palette.

## Do's and Don'ts

### Do:
- **Do** read every colour, type and shape value from `static/tokens.css`; components alias tokens, never re-declare them (the `--deck-*` tokens are aliases only).
- **Do** pair every coloured mark with a word that carries the same meaning.
- **Do** set every measured value (dates, counts, ids, paths, money) in JetBrains Mono with tabular numerals.
- **Do** give every focusable control the 2px Focus Gold outline.
- **Do** set `font-family: var(--sans)` on buttons and other form controls; they do not inherit it from the body.
- **Do** keep hit targets at 44px on touch.

### Don't:
- **Don't** introduce a second accent or let a state hue decorate; orange is the only signal.
- **Don't** use drop shadows or stack backdrop blur on nested panels.
- **Don't** round panels; only controls (6px) and pills (18px) are rounded.
- **Don't** use a coloured side border thicker than 1px to mark identity; use an 8px swatch.
- **Don't** use red or green for proficiency levels; use the blue `level-1` to `level-4` ladder.
- **Don't** set interface text below 12px.
- **Don't** use image assets for data; draw charts, rings and arcs from the real values.
