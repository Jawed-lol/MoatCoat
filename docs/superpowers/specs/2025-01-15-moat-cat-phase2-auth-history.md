# Moat Cat: Phase 2 — Auth + Scan History

**Date:** 2025-01-15  
**Prerequisite:** Phase 1 (MVP + Scoring) complete

---

## Intent

Add user accounts and scan persistence so users can track their site's security posture over time.

---

## Goals

- User registration + login (JWT-based)
- Authenticated scans auto-save to history
- History page: paginated list of past scans with grade/date
- Scan detail view from history
- Protected routes (history requires auth)
- Logout

## Non-Goals

- Password reset email flow
- Social login (GitHub, Google)
- Scan comparison (Phase 3)
- Scheduled rescans (Phase 3)
- Public shareable links (Phase 3)

---

## Data Model

### User
```typescript
interface User {
  _id: ObjectId;
  email: string;           // unique, lowercase
  passwordHash: string;    // bcrypt
  createdAt: Date;
  updatedAt: Date;
}
```

### ScanHistory
```typescript
interface ScanHistory {
  _id: ObjectId;
  userId: ObjectId;        // ref User
  url: string;
  scannedAt: Date;
  grade: string;
  score: number;
  maxScore: number;
  headers: HeaderResult[]; // same as scan response
  catMessage: string;
}
```

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Get current user |
| POST | `/api/scan` | ✅* | Scan + save to history if auth |
| GET | `/api/history` | ✅ | Paginated scan history |
| GET | `/api/history/:id` | ✅ | Single scan detail |

*Optional auth: if `Authorization` header present, save to user's history

---

## Auth Flow

1. **Register**: POST `/api/auth/register` `{ email, password }` → 201 `{ user, token }`
2. **Login**: POST `/api/auth/login` `{ email, password }` → 200 `{ user, token }`
3. **Authenticated requests**: `Authorization: Bearer <token>`
4. **Token**: JWT, 7-day expiry, HS256

---

## Frontend Pages

| Route | Component | Auth |
|-------|-----------|------|
| `/login` | `LoginComponent` | Public |
| `/register` | `RegisterComponent` | Public |
| `/history` | `HistoryComponent` | Protected |
| `/history/:id` | `ReportCardComponent` | Protected |

---

## Security

- Passwords: bcrypt (cost 12)
- JWT: HS256, secret from env, 7d expiry
- Rate limit auth endpoints: 5/min/IP
- CORS: configured for frontend origin
- HTTPS only in production

---

## Implementation Order

1. Backend: User model, auth service, JWT middleware
2. Backend: Register/login endpoints + tests
3. Backend: ScanHistory model, history endpoints + tests
4. Backend: Update `/api/scan` to save history when authed
5. Frontend: Auth service, token storage (httpOnly cookie or localStorage)
6. Frontend: Login/Register components + forms
7. Frontend: Auth guard for protected routes
8. Frontend: History component (list + pagination)
9. Frontend: Update scan form to include token
10. Integration test: register → login → scan → history