# Moat Cat: Phase 3 — Compare + Share + Schedule

**Date:** 2025-01-15  
**Prerequisite:** Phase 2 (Auth + Scan History) complete

---

## Intent

Add features that make Moat Cat a complete portfolio piece:
- Side-by-side scan comparison
- Shareable public reports
- Scheduled rescans with email/notification
- Score history charts

---

## Goals

1. **Compare**: Two scan IDs → diff view with aligned headers, grade/score deltas
2. **Share**: Public link `/share/:token` → read-only report card (no auth required)
3. **Schedule**: Cron-like recurring scans per user per URL (daily/weekly/monthly)
4. **Charts**: Score-over-time line chart on history page

## Non-Goals

- Email notifications (out of scope — requires SMTP/provider)
- Comparison with "popular sites" database (manual entry for now)
- PDF export (use browser print → PDF)

---

## Data Model Extensions

### ScanHistory (extended)
```typescript
interface ScanHistory {
  // ... existing fields
  isPublic: boolean;           // for shareable links
  shareToken?: string;         // unique token for public access
  scheduledScanId?: ObjectId;  // link to schedule if from scheduled scan
}
```

### ScheduledScan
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

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/compare?scanId1=...&scanId2=...` | ✅ | Compare two scans |
| POST | `/api/scans/:id/share` | ✅ | Generate share token |
| GET | `/api/share/:token` | ❌ | Public shared report |
| DELETE | `/api/scans/:id/share` | ✅ | Revoke share token |
| POST | `/api/schedules` | ✅ | Create scheduled scan |
| GET | `/api/schedules` | ✅ | List user's schedules |
| PATCH | `/api/schedules/:id` | ✅ | Update schedule (pause/resume/freq) |
| DELETE | `/api/schedules/:id` | ✅ | Delete schedule |

---

## Compare Response Format

```json
{
  "scan1": { "id": "...", "url": "...", "grade": "B", "score": 85, "scannedAt": "..." },
  "scan2": { "id": "...", "url": "...", "grade": "A-", "score": 92, "scannedAt": "..." },
  "diff": {
    "gradeDelta": "+1",
    "scoreDelta": "+7",
    "headers": [
      {
        "name": "Content-Security-Policy",
        "scan1": { "status": "partial", "score": 15 },
        "scan2": { "status": "full", "score": 30 },
        "delta": "+15"
      }
      // ... all 6 headers
    ]
  }
}
```

---

## Frontend Pages

| Route | Component | Auth |
|-------|-----------|------|
| `/compare` | `CompareComponent` | ✅ |
| `/compare/:id1/:id2` | `CompareComponent` | ✅ |
| `/share/:token` | `ReportCardComponent` | Public |
| `/schedule` | `ScheduleComponent` | ✅ |

---

## Implementation Order

1. **Backend**: Compare endpoint + share token generation/revocation
2. **Backend**: ScheduledScan model + CRUD + cron worker (separate process)
3. **Frontend**: Compare page with diff view
4. **Frontend**: Share button on report card → copy link
5. **Frontend**: Schedule page (create/list/pause/delete)
6. **Charts**: Add Chart.js to history page (score over time)
7. **Polish**: Animations, loading states, empty states