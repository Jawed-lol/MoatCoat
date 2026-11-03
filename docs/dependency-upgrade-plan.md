# Dependency upgrade plan — MoatCoat

Status: **PLANNED, not executed.** Awaiting your go-ahead before any `package.json`/`package-lock.json` edits or installs.

Source of truth for versions: `docs/dependency-versions.md` (queried from npm registry `latest` dist-tags and official releases).

## What needs updating

### Backend — `backend/package.json` (Bun + TypeScript)

| Package | Current | Target | Kind | Risk |
|---|---|---|---|---|
| `@types/uuid` | `^10.0.0` | `^11.0.0` | devDep, minor | Low |
| `typescript` | `"6"` / `~6.0.0` | `^7.0.2` | devDep, **major** | High |

All other backend production deps (express 5.3.0, zod 4.6.7, mongodb 7.8.0, bcrypt 6.0.0, helmet 8.3.0, cors 2.8.6, swagger-ui-express 5.0.1, undici 8.12.3, uuid 14.0.3) and dev deps are already at latest within range.

### Frontend — `frontend/package.json` (Angular 22, npm@12.2.1)

| Package | Current | Target | Kind | Risk |
|---|---|---|---|---|
| `@angular/common` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/compiler` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/core` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/forms` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/platform-browser` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/router` | `^22.2.0` | `^22.2.4` | dep, minor | Low |
| `@angular/build` | `^22.2.2` | `^22.2.5` | devDep, minor | Low |
| `@angular/cli` | `^22.2.2` | `^22.2.5` | devDep, minor | Low |
| `@angular/compiler-cli` | `^22.2.0` | `^22.2.4` | devDep, minor | Low |
| `tslib` | `^2.3.0` | `^2.9.1` | dep, minor | Low |
| `vitest` | `^5.0.0` | `^5.1.0` | devDep, minor | Low |
| `prettier` | `^3.8.1` | `^3.9.10` | devDep, minor | Low |
| `typescript` | `~6.0.2` | `^7.0.2` | devDep, **major** | High |

`rxjs` (7.8.2 satisfies `~7.8.0`), `chart.js`, `html2canvas`, `jspdf`, `jsdom` are current.

## Risk assessment

**High risk — TypeScript 6 → 7 (both workspaces).** TypeScript 7 is a major release. Not a drop-in bump: breaking language/compiler changes may surface in `bun build` / `ng build` / `tsc` and in type-level test code. Requires a migration review, not just a version edit.

**Low risk — Angular 22.2.x minor bumps.** Handled by `ng update @angular/core@22 @angular/cli@22`, which keeps peer deps aligned and runs the Angular migration schematic.

**Low risk — `@types/uuid` 10 → 11, tslib, vitest, prettier.** Patch/minor bumps; verify via existing test suites.

## Forward path (expand → migrate → verify)

Per migration contract: expand (add new version range), migrate (run installs + migration tools), verify (build + test), then contract (pin ranges, remove deprecated code if any). Destructive steps are explicit and require separate authorization — none are in this plan.

### Stage 0 — Baseline (prerequisite, do first)
1. Ensure a clean tree: `git status` clean, on `main` (or current default branch).
2. Create a feature branch: `git checkout -b chore/upgrade-dependencies`.
3. Record baseline: run backend `bun test` and frontend `ng test` (headless) / `npm run build` to capture green state. Save output as evidence.

### Stage 1 — Frontend minor updates (Angular 22.2.x, low risk)
1. `cd frontend`
2. `npm install @angular/common@22.2.4 @angular/compiler@22.2.4 @angular/core@22.2.4 @angular/forms@22.2.4 @angular/platform-browser@22.2.4 @angular/router@22.2.4` (updates runtime deps; npm keeps `^22.2.0` ranges satisfied).
3. `npx ng update @angular/core@22 @angular/cli@22` — aligns `@angular/build`, `@angular/compiler-cli`, `tslib`, and runs migrations.
4. `npm install vitest@5.1.0 prettier@3.9.10`
5. `npm run build` and `npm test` (headless). Must pass before moving on.

### Stage 2 — Backend `@types/uuid` minor update (low risk)
1. `cd backend`
2. `npm install -D @types/uuid@11.0.0` (or edit `^10.0.0` → `^11.0.0` then `bun install`).
3. `bun test`. Must pass.

### Stage 3 — TypeScript 6 → 7 migration (high risk, separate gate)
This is the only breaking change. Do it alone, in its own stage, with its own verification.

1. Edit `backend/package.json`: `"typescript": "6"` → `"typescript": "^7.0.2"`.
2. Edit `frontend/package.json`: `"typescript": "~6.0.2"` → `"typescript": "^7.0.2"`.
3. `cd backend && bun install` then `bun build src/index.ts --outdir dist` and `bun test`.
4. `cd frontend && npm install` then `npm run build` and `npm test`.
5. If type errors appear, fix them incrementally (one error family at a time), committing after each fix so rollback is granular.
6. **Rollback:** if TS7 introduces unrecoverable breakage, revert `package.json` TS entries to the 6.x line, reinstall, and re-verify green.

## Rollback path

At any stage: `git checkout main -- <package files>` or `git reset --hard <baseline-commit>`, then reinstall (`bun install` / `npm install`) and re-run the stage's verification commands. Because stages are sequential and each requires a green build+test before proceeding, rollback never loses more than one stage's work.

## Mixed-version / CI safety

- No runtime breaking changes except TypeScript (compile-time only). Frontend Angular 22.2.x and backend Express/Zod/MongoDB remain on already-declared ranges, so dependent services see no API change.
- `bun.lockb` is not present (backend uses `bun install` without a lockfile committed? verify); frontend `package-lock.json` will be rewritten by npm — commit the new lockfile as part of this change.
- Do not bump TypeScript in the same PR as Angular minors; keep them separable so a TS7 rollback doesn't undo Angular updates.

## Acceptance conditions (must all be green before declaring done)

- [ ] `git status` clean on the upgrade branch; baseline build+test captured.
- [ ] Backend: `bun build` succeeds; `bun test` passes (all existing tests green).
- [ ] Frontend: `npm run build` succeeds; `npm test` passes headless.
- [ ] `package.json` ranges reflect the targets above; `package-lock.json` committed.
- [ ] TypeScript 7 stage has its own green build+test in both workspaces, OR is explicitly deferred as a follow-up ticket.

## What I need from you before executing

Confirm one of:

1. **Proceed with Stages 1–2 only** (Angular minors + @types/uuid), defer TypeScript 7 as a separate ticket.
2. **Proceed with all stages including TypeScript 6 → 7** (highest risk; I'll keep TS7 in its own gated stage).
3. **Abort / change scope** (e.g., only update production deps, pin exact versions, etc.).

Nothing has been modified yet. Tell me which option and I'll execute.
