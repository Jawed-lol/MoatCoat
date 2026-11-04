# ADR 0004: Weighted scoring model and grade boundaries

## Status
Accepted

## Context
Moat Coat grades sites A+ → F based on six security headers, each contributing a
different weight to the total score. The weights and grade boundaries are the
product's IP and must be explicit, versioned, and consistent between backend
scoring and frontend report-card rendering.

## Decision
Weights and boundaries live in `scan/scoring/constants.ts` as the single source
of truth:

- CSP 30, HSTS 25, XFO 15, XCTO 10, RP 10, PP 10 (total 100).
- Each header is scored `full` / `partial` / `zero` per evaluator
  (`scan/scoring/criteria.ts`); `scoreHeaders` sums them to `totalScore`.
- Grade boundaries (`GRADE_BOUNDARIES`): A+ 97–100, A 93–96, A- 90–92, B+ 87–89,
  B 83–86, B- 80–82, C+ 77–79, C 73–76, C- 70–72, D+ 67–69, D 63–66, D- 60–62,
  F 0–59.
- `gradeFromScore` returns the matching letter; `getCatMessage` maps grade to
  brand-aligned copy.

`scan/scoring/scoring.ts` imports only from `constants.ts` and re-declares no
weights or thresholds (ADR: constants.ts is the single source; scoring.ts may not
redefine them).

## Consequences
- Positive: Weights and boundaries are explicit, centralized, and easy to audit
  or adjust in one file.
- Positive: Pure scoring functions are trivially unit-tested
  (`test/scoring.test.ts`).
- Negative: Changing a weight alters historical grade comparability; any weight
  change is a deliberate product decision, not a routine edit.

## Related
- scan/scoring/constants.ts
- scan/scoring/scoring.ts
- test/scoring.test.ts
- GLOSSARY.md (score, grade, header status)
