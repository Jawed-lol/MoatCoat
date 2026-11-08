---
version: 1
slug: "frontend-src-app-marketing-marketing-ts"
primary_target: "frontend/src/app/marketing/marketing.ts"
related_targets: ["frontend/src/app/app.html","frontend/src/app/scan-form/scan-form.ts","frontend/src/app/report-card/report-card.ts","frontend/src/app/history/history.ts","frontend/src/app/compare/compare.ts","frontend/src/app/schedule/schedule.ts","frontend/src/app/share/share.ts","frontend/src/app/login/login.ts","frontend/src/app/register/register.ts"]
---

# Surface brief

scope: whole site (app shell plus every route) · visitor mode: persuade
audience: developers and indie hackers scanning their own public sites
job: get a URL graded against six scored headers
action: enter a URL, read the verdict, act on a fix, re-scan
proof: the scanner itself — a real scan, six weighted rows, grade band from
`backend/src/scan/scoring/constants.ts` · constraints: no fabricated claims,
synthetic report cards labelled synthetic, server owns every score
direction: The Medical Inspector's Field Chart
memorable moment: six ruled weight bars summing to the stamped grade band · signature: The Erratum Slip (select a header rule, get its citation and fix clipped to the margin, re-inspect stamps the new grade over the old)
unresolved: whether history and compare pages share the ruled-sheet language

## Direction contract

THESIS: headers audited by the department, not by a badge. Refuses the
category default — hero headline left, scan box right, three feature cards
below, an A+ medal bolted on top.

OWN-WORLD: bottle-green (#123026) ground with cream (#f4f0e6) clipped stock;
oxblood (#9a2c22) is the only alarm colour; slate (#3b5964) is the only
secondary field. Every surface is a clipped sheet on the board — rules,
citation text, and stamp impressions ruled at 8pt, no card chrome, no
floating panels, no gradient. Display voice is a condensed industrial
grotesque (stretched, not decorative); body is a ledger workhorse serif with
real small-caps. The A+ is a rubber stamp, never a floating badge.

STORY: the visitor believes inspection is arithmetic they can audit. They
enter a URL, see six rows each carrying a header rule, its weighted max, its
scored mark, its citation, and its fix — and understand that the grade came
from 30/25/15/10/10/10, not from a vibe.

FIRST VIEWPORT: one full-bleed inspection sheet. A cream field-chart rule runs
the whole width under a stamped masthead ("MOAT COAT", with the department
stamp edge visible at right). Left third stands the inspection's argument
alone on rag paper: the offer in one line, then the reference number stamped
in as a scan field with its plain working action beneath it. Right two thirds
holds the clipboard — six ruled rows, each with weight bar, citation, and fix,
the four open rows struck through as non-compliant, the first row carrying the
repro scan's URL as a pencil annotation at the sheet's margin. The grade band
is the inspector's rubber stamp at the sheet's bottom edge, rotated 2°, the
total read at 96pt against the six bars.

SIGNATURE INTERACTION: The Erratum Slip. Selecting any header rule drops that
row's citation and fix onto a clipped erratum slip pinned at the sheet's right
margin, and the row's weight bar re-inks to show what the fix would recover;
the slip carries the re-inspect action, which re-runs the scan and stamps the
new grade band over the previous one, the changed bar animating once. Motion
grammar: ink settles, nothing slides; one authored moment per page, the stamp.

FORM: candidate 1 of my seven, ordered by resonance. seed:39647cb6ddb533d5

FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance
