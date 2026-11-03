# Moat Cat: Phase 4 — Charts + Scheduling + Polish

**Date:** 2025-01-15  
**Prerequisite:** Phase 3 (Compare + Share) complete

---

## Intent

Complete the portfolio piece with visualization, automation, and polish.

---

## Goals

1. **Charts**: Score-over-time line chart on history page (Chart.js)
2. **Scheduled Rescans**: Background cron worker for recurring scans
3. **PDF Export**: Client-side report generation
4. **Polish**: Loading states, animations, empty states, responsive fixes

## Non-Goals

- Email notifications (requires SMTP/provider)
- Multi-user scheduled scan management UI (admin only)
- Advanced chart types (stick to line chart for MVP)

---

## Data Model Extensions

### ScheduledScan (from Phase 3, now implemented)
```typescript
interface ScheduledScan {
  _id: ObjectId;
  userId: ObjectId;
  url: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  nextRunAt: Date;
  lastRunAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### ScanHistory (extended with chart data)
```typescript
interface ScanHistory {
  // ... existing
  chartData?: { date: string; score: number }[]; // precomputed for charts
}
```

---

## API Endpoints (New)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/schedules` | ✅ | Create scheduled scan |
| GET | `/api/schedules` | ✅ | List user's schedules |
| PATCH | `/api/schedules/:id` | ✅ | Update schedule (pause/resume/freq) |
| DELETE | `/api/schedules/:id` | ✅ | Delete schedule |
| GET | `/api/history/chart/:url` | ✅ | Chart data for URL |

---

## Frontend Pages (New/Updated)

| Route | Component | Update |
|-------|-----------|--------|
| `/history` | `HistoryComponent` | Add chart above list |
| `/schedule` | `ScheduleComponent` | Full CRUD for schedules |
| `/scan` | `ReportCardComponent` | Add PDF export button |

---

## Implementation Order

1. **Backend**: ScheduledScan model + CRUD endpoints
2. **Backend**: Cron worker (separate process, runs every minute)
3. **Backend**: Chart data endpoint
4. **Frontend**: Chart.js integration on history page
4. **Frontend**: Schedule page (create/list/pause/delete)
5. **Frontend**: PDF export on report card
6. **Polish**: Animations, skeletons, responsive fixes

---

## Chart.js Integration

- Line chart: X = date, Y = score (0-100)
- Grade bands as background zones (A+/A/B/C/D/F colors)
- Tooltip: date, score, grade
- Responsive, works on mobile

---

## Cron Worker

- Runs every minute (separate Node process)
- Finds due schedules (`nextRunAt <= now` and `isActive`)
- Calls scan service, saves to history with `scheduledScanId`
- Updates `lastRunAt` and computes `nextRunAt`
- Logs errors, continues on failure

---

## PDF Export

- Client-side using jsPDF or browser print
- Includes: grade badge, score, all headers with explanations, cat message
- Styled for print (A4, clean margins)