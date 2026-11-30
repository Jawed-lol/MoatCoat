---
name: Moat Coat
description: Six security headers, 100 points, one grade band — scored on the server and stamped like a field inspection report.
colors:
  board: "#123026"
  board-deep: "#0c1f19"
  board-edge: "#1d4536"
  stock: "#f4f0e6"
  stock-shade: "#e8e1d1"
  stock-raised: "#fbf9f3"
  ink: "#221f1a"
  ink-soft: "#4b463c"
  ink-faint: "#6f6759"
  ink-on-board: "#d8d2c4"
  ink-faint-on-board: "#a9a294"
  alarm: "#9a2c22"
  alarm-deep: "#7a2119"
  alarm-on-board: "#e07363"
  slate: "#3b5964"
  slate-deep: "#27414b"
  slate-on-board: "#8fb0ba"
  stamp-pass: "#1d5a45"
  stamp-mid: "#221f1a"
  stamp-fail: "#9a2c22"
  rule: "#cec7b5"
  rule-quiet: "#ded7c6"
  rule-strong: "#221f1a"
typography:
  display:
    fontFamily: "Oswald Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(2rem, 4.5vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.08em"
  body:
    fontFamily: "Source Serif 4 Variable, Georgia, serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  ref:
    fontFamily: "JetBrains Mono Variable, ui-monospace, Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0.02em"
rounded:
  radius-sm: "4px"
  radius-sheet: "2px"
  radius-md: "12px"
  radius-lg: "12px"
  radius-xl: "16px"
  radius-full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.board}"
    textColor: "{colors.stock}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.board-edge}"
    textColor: "{colors.stock}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-alarm:
    backgroundColor: "{colors.alarm}"
    textColor: "{colors.stock}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  sheet:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "24px"
  input:
    backgroundColor: "{colors.stock-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px"
---

# Design System: Moat Coat

## Overview

**Creative North Star: "The Medical Inspector's Field Chart"**

Everything in Moat Coat is an inspection that has been filed. The screen is not a dashboard; it is a clipboard of cream stock clipped to a dark bottle-green board, ruled in ink, with the result stamped into the bottom edge like a rubber stamp on a public-health certificate. The metaphor is literal where it counts — six headers are six ruled rows, weights are bars drawn to an 8pt rule, the grade is one of three stamp inks — and stops there.

The system is deliberately arid: no gradients, no glow, no decorative blobs, no icons riding headings. Density comes from rules and from the reference typeface carrying the numbers, so the eye reads a score the way it reads a certificate. Motion is nearly absent: an ink stamp settles once on arrival (280ms, a 1deg rotation), an erratum slip drops onto a sheet once, and controls fade their colours on hover and focus (120ms). Nothing moves or slides. Everything is accessible: board-coloured selection, caret, scrollbars and focus rings are all part of the chart.

**Key Characteristics:**
- Bottle-green board, cream clipped stock, iron-gall ink, oxblood alarm — three stamp inks and no more.
- Ruled rows over rounded cards: 1px rules carry the structure that shadows carry elsewhere.
- The grade is a rotated rubber stamp in one of three inks; that is the loudest thing on any page.
- Reference/mono numerals everywhere numbers matter (tabular numerals, never decorative).
- Self-hosted variable fonts, bundled by the build — no hosted stylesheet, no network fetch.

## Colors

A two-part palette: a dark ground (the board) and one light sheet (the stock), with a single alarm colour and one secondary field. Nothing carries colour that isn't carrying information.

### Primary
- **Bottle green** (#123026): the board every page is clipped to — body background, masthead rail, primary button. Its deep edge (#0c1f19) is the button's own dark edge; the raised edge (#1d4536) is its hover.
- **Iron-gall ink** (#221f1a): text and rules on stock. It is the mid stamp ink too — the neutral outcome is ink, not grey.

### Secondary
- **Slate** (#3b5964): the secondary field — secondary tags, weight bars for partial headers, the highlight under text selection. On board it lifts to a pale #8fb0ba. Its deep form (#27414b) is the masthead's lower edge.
- **Oxblood alarm** (#9a2c22): fail stamps, fail tags and weight bars for missing headers, field errors, destructive buttons. Exactly one alarm colour; deep #7a2119 is its hover; #e07363 is where it must read on the dark board.

### Neutral
- **Stock** (#f4f0e6): every sheet, card and panel. The page is dark so the sheet is the only light.
- **Stock shade / raised** (#e8e1d1 / #fbf9f3): recessed surfaces (table strips, field bands) and inputs raised slightly above the sheet.
- **Rule / rule quiet / rule strong** (#cec7b5 / #ded7c6 / #221f1a): chart rules. Strong rules divide data rows; quiet rules sit under a caption.

### Named Rules
**The Three Inks Rule.** A grade is stamped in exactly one of three inks — pass #1d5a45, mid #221f1a, fail #9a2c22. No intermediate green, no amber, no grey. Colour on this product means outcome, and outcome has three states.
**The One Sheet Rule.** The board is dark and there is exactly one light surface: stock. Sheets do not float on tinted backgrounds, and nothing nests a second light surface inside another.
**The Alarm Is Rare Rule.** Oxblood appears where a header is missing or a form field is wrong — never as decoration, never on both a stamp and its row.

## Typography

**Display Font:** Oswald Variable (fallback Arial Narrow), 600, uppercase, 0.08em tracking — condensed industrial grotesque, stretched never decorative.
**Body Font:** Source Serif 4 Variable (fallback Georgia), 1rem/1.55, 72ch measure.
**Label/Mono Font:** JetBrains Mono Variable, 0.8125rem, 0.02em tracking, tabular numerals — every number: scores, weights, dates, URLs, citations.

**Character:** A certificate voice. The serif body reads as prose that was written down; the condensed display voice is what the label on the clipboard was typed with; the mono is what the inspector's field notes were typed in. No face carries more than one job.

### Hierarchy
- **Display** (600, clamp(2rem, 4.5vw, 3.25rem), 1.1 line-height): page titles and the lede — "Six headers decide your grade."
- **Headline** (600, clamp(1.5rem, 3vw, 2.25rem)): section headings inside a page ("What the inspection covers").
- **Title** (600, 1.25rem): card and sheet headings.
- **Body** (400, 1rem/1.55): prose, capped at 72ch.
- **Label** (600, 0.8125rem, 0.08em, uppercase): field labels, table headers, stub captions, eyebrows of a row.

### Named Rules
**The Numbers Are Reference Rule.** Any figure that compares against another figure (scores, weights, dates, IDs, URLs) is set in the mono face with tabular numerals. A number is never set in the display voice.
**The Three-Voice Rule.** Headings in condensed display, prose in serif, data in mono. No fourth voice, no display face doing body copy, no serif as a label.

## Layout

Content sits in a 1240px container, centred, with 48px vertical rhythm between major sections. The signature arrangement is the **inspection grid**: a 1fr 2fr split — the argument and the action on the left, the clipboard transcript on the right — which collapses to one column below 900px. The inspection grid is the `.grid-chart` class. Inside a sheet, the **ruled row** is the atomic unit (the report's transcript row): a 10–14rem label column, a flexible middle for the weight bar, and auto columns for the score and tag; rows are divided by rules, never by cards with gaps. The secondary grid `.grid-3` uses `repeat(auto-fit, minmax(260px, 1fr))` so sheets reflow to the board without a breakpoint lottery. Space is spaced 4/8/16/24/32/48 and everything is placed on that scale — no 3px, 7px or 13px nudges.

## Elevation & Depth

Depth is flat with one exception: sheets sit on the board. Shadows exist to lift a sheet of stock off the dark ground — an offset ink shadow plus a soft diffuse one, never a drop shadow alone. No hover lift, no scale on hover, no blur layers.

### Shadow Vocabulary
- **shadow-sm** (`1px 1px 0 rgb(12 31 25 / 0.06), 3px 3px 8px rgb(12 31 25 / 0.08)`): a sheet at rest inside another sheet (a field band, a row hover).
- **shadow** (`2px 2px 0 rgb(12 31 25 / 0.06), 8px 8px 18px rgb(12 31 25 / 0.12)`): the standard sheet on the board.
- **shadow-lg** (`3px 3px 0 rgb(12 31 25 / 0.05), 16px 16px 30px rgb(12 31 25 / 0.16)`): the focal sheet — the transcript on the marketing hero, the shared report.

The token names are the contract; a rename in code is a rename here.

### Named Rules
**The Paper-Is-Clipped Rule.** Sheets are square (2px radius) like clipped paper. Only interactive controls carry the 12px radius floor. A rounded card is a bug.
**The Offset Rule.** Every shadow carries an offset term. Shadows are ink on board, not light from above.

## Shapes

Everything is a rectangle. Paper is clipped square (2px); interactive controls — buttons, inputs, stamps, tags — carry a 12px radius, with 16px for the largest interactive sheet and 4px for the smallest (stamp boxes, crests). Borders are 1px rules; an erratum slip carries a 3px slate band painted across its top edge, and the hovered or open transcript row a slate left stripe. There are no circles except scrollbar thumbs, no masks faking organic edges, and no clipped corners.

## Components

### Buttons
- **Shape:** 12px radius, squared corners on paper elsewhere.
- **Primary:** board fill (#123026) with stock text, 1px board-deep border; uppercase condensed display; 16px horizontal padding, 8px vertical.
- **Hover / Focus:** a step to the raised edge (#1d4536) and the small shadow. No translate, no scale.
- **Quiet:** transparent with a quiet rule border and soft ink text; darkens on hover.
- **Alarm:** oxblood fill for destructive actions (delete a standing order); hover goes to the deep oxblood.

### Stamps (the signature component)
A grade band, rotated −2deg, uppercase condensed display, a 2px border in its own ink, padded 8–24px. The grade is clamped to 4rem at its largest and never larger. It settles once on arrival — 280ms, a −3deg → −2deg rotation with a 1.12 → 1 scale — and never re-animates. Three inks only (see Colors). A row stamp sits beside its row; the hero stamp carries the score beside it in mono.

### Cards / Containers (the sheet)
- **Corner Style:** 2px (clipped paper). Internal sheets are sheets, not cards.
- **Background:** stock #f4f0e6, 1px rule border.
- **Shadow Strategy:** the standard shadow, or the large one for a focal sheet.
- **Border:** 1px rule; a strong rule divides data rows; missing data reads through its alarm tag and bar, not an edge accent.
- **Internal Padding:** 24px, or 16px inside the ruled-row grid.

### Inputs / Fields
- **Style:** raised stock background (#fbf9f3), 1px rule border, 12px radius, mono face at 0.9375rem.
- **Focus:** the only glowing thing on the page — a 2px slate outline, offset 2px, rounded 4px. Browser caret is oxblood.
- **Error / Disabled:** the field label turns oxblood (`.field-error`), the border darkens; disabled is 0.5 opacity, no layout shift.

### Tags
A reference-weight label in the mono face: pass is ink-green, mid is ink, fail is oxblood, secondary info is slate. Tags mark status, never importance — no pill-rarity badges, no "NEW".

### Weight bars
10px tall, 1px strong-rule border, raised-shade track; the fill is the header's own ink by status (pass/mid/fail) and is drawn at its final width — no width animation.

### Navigation
The masthead is a strip of stock clipped to the board top edge, with the wordmark (a 1.5px ruled window device — the moat/coat grid), and routes in condensed display uppercase. Current route is marked by a rule, not by a coloured underline. The colophon repeats the strip at the foot, in reference type, with the server-scoring promise.

### The erratum slip
A note that interrupts a finished sheet — the report card's citation-and-fix slip for the open header row, and the landing page's demo-data disclaimer. Raised stock, a 3px slate band painted across the top edge, 220ms drop, padding 24px.

## Do's and Don'ts

### Do:
- **Do** stamp the grade with `.stamp` in one of the three inks, rotated −2deg, and let it be the loudest element.
- **Do** set every number in the mono reference face with tabular numerals.
- **Do** divide data with 1px strong rules; divide sections with 48px of space; place surfaces with the 4/8/16/24/32/48 scale.
- **Do** mark the missing thing with an alarm tag and an alarm weight bar, and label synthetic transcripts as synthetic.

### Don't:
- **Don't** use a gradient, a glow, an accent blob, or a decorative image. The sheet carries the page.
- **Don't** use pill buttons, emoji icons, icon-plus-heading card grids, or spaced-out uppercase eyebrows.
- **Don't** use a system display face as the display voice, Inter, or near-black-plus-neon.
- **Don't** animate anything but the stamp settle, the slip drop and the 120ms colour fade on controls. Nothing slides in.
- **Don't** mark a card with a thick coloured side edge; status belongs in the tag, the bar, and the stamp.
- **Don't** let a rounded surface hold data rows — paper is clipped square; only controls round.
