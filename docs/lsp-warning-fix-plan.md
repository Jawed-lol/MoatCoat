# LSP Warning Fix Plan — MoatCoat

Status: **PLANNED, not executed.** Awaiting your go-ahead.

Source: `lens_diagnostics` (LSP + ast-grep) — 69 diagnostics (12 errors, 57 warnings).

---

## Errors (12 — must fix)

| # | File | Error | Fix |
|---|------|-------|-----|
| 1–4 | `backend/test/*.test.ts` (4 files) | Cannot find module `bun:test` | Add `@types/bun` dev dependency or declare module |
| 5–12 | `frontend/src/app/*/*.spec.ts` (8 files) | Module has no exported member | Component files don't export the class; fix exports or remove spec files |

---

## Warnings (57 — by category)

### 1. `no-non-null-assertion` (18)
Non-null assertions (`!`) used — prefer explicit null checks or optional chaining.
**Files:** `auth.controller.ts`, `auth.service.ts`, `user.model.ts`, `compare.controller.ts` (4), `history.controller.ts` (3), `scan.controller.ts`, `schedule.controller.ts` (5), `schedule.service.ts` (cron worker)

### 2. `no-console-except-error` (12)
`console.log/debug/warn` in production code — use logger or `console.error` only in catch.
**Files:** `mongo.ts`, `index.ts` (3), `cron.worker.ts` (7), `swagger.ts`, `main.ts`

### 3. `find-import-file-without-extension` (16)
ESM imports of relative paths without `.ts` extension.
**Files:** `app.routes.ts` (8), `compare.ts`, `report-card.ts`, `scan-form.ts`, `schedule.ts`, `share.ts`, `api.service.ts`, `auth.service.ts`, `scan.service.ts`, `main.ts`

### 4. `ts-double-negation` (6)
`!!value` to coerce boolean — use `Boolean(value)` or truthiness directly.
**File:** `scan.service.ts` (6 occurrences in header present checks)

### 4. `switch-without-default` (1)
Switch has no default clause — add default (even throwing).
**File:** `schedule.service.ts` (`calculateNextRun`)

### 5. `redundant-state` (1)
Variable only used to return — inline it.
**File:** `fetch.service.ts` (`addresses` variable)

---

## Plan

### Stage 1: Errors (must fix)
1. **Backend tests**: Add `@types/bun` or declare `bun:test` module in `tsconfig.json` types
2. **Frontend specs**: Either export component classes or remove orphaned spec files

### Stage 2: Non-null assertions (18)
Replace `!` with optional chaining (`?.`) or explicit null checks where appropriate.

### Stage 3: Console statements (12)
Replace `console.log/debug/warn` with a simple logger utility or remove; keep `console.error` in catch blocks.

### Stage 4: Import extensions (16)
Add `.ts` extension to all relative ESM imports in frontend.

### Stage 5: Double negation (6)
Replace `!!value` with `Boolean(value)` in `scan.service.ts`.

### Stage 6: Switch default (1)
Add `default: throw new Error(...)` to `calculateNextRun`.

### Stage 6: Redundant state (1)
Inline `addresses` variable in `fetch.service.ts`.

---

## Rollback
Each stage is independently revertable. `git revert <commit>` or `git checkout HEAD -- <files>`.

---

## Acceptance
- `lens_diagnostics` shows 0 errors, 0 warnings (or only acceptable ones)
- `bun test` 74 pass
- `ng build` green

---

## Scope Decision

Which stages to execute?

1. **Errors only** (Stage 1) — unblocks CI/typecheck
2. **Errors + high-impact warnings** (Stages 1–3) — errors, non-null assertions, console cleanup
3. **All stages** — complete cleanup
4. **Custom** — pick specific categories