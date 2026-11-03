# Routing & Logic Fix Plan — MoatCoat

Status: **PLANNED, not executed.** Awaiting your go-ahead.

---

## Issues Summary

### 1. Missing Frontend Routes (High)
- `/compare` — CompareComponent exists but no route
- `/schedule` — ScheduleComponent exists (stub) but no route; backend has full CRUD
- `/share/:token` — Backend public endpoint exists; no frontend route or component

### 2. Schedule Feature Incomplete (Medium)
- Frontend `ScheduleComponent` is empty stub
- `ApiService` has all schedule methods but nothing uses them
- No UI for creating, listing, editing, deleting scheduled scans

### 3. Public Share View Missing (Medium)
- Backend: `GET /api/share/:token` returns full scan (public, no auth)
- Frontend: No route, no component to display shared scan

### 4. Auth Redirect UX (Low)
- Login/Register redirect to `/` (marketing) — could redirect to `/scan` or `/history` based on context

---

## Plan

### Stage 1: Add Missing Routes & Basic Components (High)
**Files to change:**
- `frontend/src/app/app.routes.ts` — add `/compare`, `/schedule`, `/share/:token` routes
- `frontend/src/app/compare/compare.ts` — already exists, just needs route
- `frontend/src/app/share/share.ts` — **new component** for public share view
- `frontend/src/app/share/share.html` / `.scss` — new template/styles

**Acceptance:**
- `ng build` green
- Routes accessible: `/compare`, `/schedule`, `/share/abc123`
- Compare works with query params (`?scanId1=...&scanId2=...`) or route params (`/compare/id1/id2`)

---

### Stage 2: Implement Schedule UI (Medium)
**Files to change:**
- `frontend/src/app/schedule/schedule.ts` — replace stub with full implementation
- `frontend/src/app/schedule/schedule.html` — template for list/create/edit/delete
- `frontend/src/app/schedule/schedule.scss` — styles
- Use `ApiService` methods: `getSchedules`, `createSchedule`, `getSchedule`, `updateSchedule`, `deleteSchedule`

**Acceptance:**
- Authenticated users can create daily/weekly/monthly scheduled scans
- List shows all schedules with next run time, status (active/inactive)
- Can toggle active, edit frequency, delete
- `ng build` green

---

### Stage 3: Implement Public Share View (Medium)
**Files to change:**
- `frontend/src/app/share/share.ts` — fetch via `ApiService.getSharedScan(token)` (no auth header needed)
- `frontend/src/app/share/share.html` — render same as `ReportCardComponent` but with "Shared scan" badge
- `frontend/src/app/share/share.scss` — styles

**Acceptance:**
- Visiting `/share/:token` shows scan result without login
- Same visual as report card (grade, score, headers, cat message)
- `ng build` green

---

### Stage 4: Auth Redirect Polish (Low, optional)
**Files to change:**
- `frontend/src/app/login/login.ts` — redirect to `/scan` or `/history` instead of `/`
- `frontend/src/app/register/register.ts` — same
- Optional: preserve `returnUrl` query param

**Acceptance:**
- After login/register, user lands on scan form or history (not marketing page)

---

## Rollback
Each stage is independent. `git revert <commit>` or `git checkout HEAD -- <files>` reverts that stage.

---

## Scope Decision

Which stages to execute?

1. **Stage 1 only** — Add missing routes + share view (unblocks Compare & public links)
2. **Stages 1–2** — Above + full Schedule UI
3. **Stages 1–3** — Above + Public Share view
4. **All 4** — Complete routing + logic fix
5. **Custom** — Pick specific stages

Tell me which and I'll execute.