# Graph Report - MoatCoat  (2026-11-17)

## Corpus Check
- 96 files · ~27,882 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 703 nodes · 1241 edges · 58 communities (37 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App components
- App configuration
- Compare scans
- Database access
- HTTP fetch service
- Docker database
- Scoring constants
- Design system rules
- Auth controller
- Scan scheduling
- Express server
- Dev dependencies
- Backend TypeScript config
- MongoDB client
- Frontend dependencies
- Frontend TypeScript config
- Auth dependencies
- Scan history UI
- Backend package
- ESLint globals
- Report card UI
- Rate limiting
- Product docs
- Auth secrets
- Core stack
- Frontend package
- Agent docs
- Validation schemas
- Backend build scripts
- Issue tracker docs
- Frontend build scripts
- Compare component
- README docs
- Domain docs
- Share page
- Project reference docs
- ESLint prettier config
- ESLint core config
- ESLint prettier plugin
- TypeScript
- TypeScript ESLint
- Grading & trends
- Security headers
- Swagger types
- Triage labels
- Container entrypoint
- Redis rate limiting
- ADR docs
- Repo structure
- Frontend stack
- App favicon
- Page colophon
- Page masthead
- App router
- Marketing page
- App root
- Favicon reference

## God Nodes (most connected - your core abstractions)
1. `@angular/core` - 26 edges
2. `@angular/router` - 21 edges
3. `AuthService` - 20 edges
4. `ApiService` - 19 edges
5. `HistoryComponent` - 17 edges
6. `compilerOptions` - 16 edges
7. `compilerOptions` - 16 edges
8. `@angular/common` - 15 edges
9. `express` - 14 edges
10. `ReportCardComponent` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Public share token view` --semantically_similar_to--> `mongodb`  [INFERRED] [semantically similar]
  frontend/src/app/share/share.html → backend/package.json
- `Score trend chart` --semantically_similar_to--> `Grade bands A+ to F`  [INFERRED] [semantically similar]
  frontend/src/app/history/history.html → PRODUCT.md
- `Sign-in form` --semantically_similar_to--> `JWT_SECRET`  [INFERRED] [semantically similar]
  frontend/src/app/login/login.html → README.md
- `Angular 22 frontend` --references--> `Moat Coat — Frontend`  [EXTRACTED]
  README.md → frontend/README.md
- `Domain docs` --references--> `Glossary`  [EXTRACTED]
  AGENTS.md → docs/agents/domain.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Core scan flow** — frontend_src_app_scan_form_url_entry, frontend_src_app_report_card, frontend_src_app_history_register [EXTRACTED 0.95]

## Communities (58 total, 21 thin omitted)

### Community 0 - "App components"
Cohesion: 0.06
Nodes (33): App, appConfig, routes, LoginStub, ChartDataPoint, HistoryItem, PaginatedHistory, LoginComponent (+25 more)

### Community 1 - "App configuration"
Cohesion: 0.05
Nodes (43): build, serve, test, builder, configurations, defaultConfiguration, options, cli (+35 more)

### Community 2 - "Compare scans"
Cohesion: 0.14
Nodes (24): compareController(), computeDiff(), getQueryParam(), publicShareController(), revokeShareController(), shareController(), getScansCollection(), historyChartController() (+16 more)

### Community 3 - "Database access"
Cohesion: 0.15
Nodes (23): getDB(), saveScan(), CronWorker, startCronWorker(), createScheduleController(), deleteScheduleController(), getScheduleController(), listSchedulesController() (+15 more)

### Community 4 - "HTTP fetch service"
Cohesion: 0.15
Nodes (21): assertPublicHost(), dispatcher, FetchError, fetchHeaders(), FetchResult, fetchWithTimeout(), isBlockedAddressError(), safeLookup() (+13 more)

### Community 5 - "Docker database"
Cohesion: 0.07
Nodes (28): build, depends_on, environment, ports, context, dockerfile, command, condition (+20 more)

### Community 6 - "Scoring constants"
Cohesion: 0.14
Nodes (25): GRADE_BOUNDARIES, GRADE_MESSAGES, HeaderEvaluation, HeaderName, HeaderResult, HeaderRule, HeaderStatus, HSTS_MAX_AGE_1_YEAR (+17 more)

### Community 7 - "Design system rules"
Cohesion: 0.07
Nodes (27): Buttons, Cards / Containers (the sheet), Colors, Components, Design System: Moat Coat, Do:, Do's and Don'ts, Don't: (+19 more)

### Community 8 - "Auth controller"
Cohesion: 0.15
Nodes (22): loginController(), loginSchema, meController(), registerController(), registerSchema, authMiddleware(), AuthRequest, optionalAuthMiddleware() (+14 more)

### Community 9 - "Scan scheduling"
Cohesion: 0.12
Nodes (3): ScheduleComponent, ScheduledScan, ApiService

### Community 10 - "Express server"
Cohesion: 0.15
Nodes (9): server, shutdown(), mountSpa(), setupSwagger(), swaggerDocument, LogEntry, logger, LogLevel (+1 more)

### Community 11 - "Dev dependencies"
Cohesion: 0.11
Nodes (19): devDependencies, eslint@^10.14.0, prettier@^3.9.10, @types/bun@^1.4.4, @types/cors@^2.8.19, @types/express@^5.0.6, @types/node@^26.6.6, @types/supertest@^7.2.1 (+11 more)

### Community 12 - "Backend TypeScript config"
Cohesion: 0.11
Nodes (18): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, lib, module, moduleResolution (+10 more)

### Community 13 - "MongoDB client"
Cohesion: 0.26
Nodes (12): mongodb-memory-server@^11.3.0, attach(), closeDB(), connectDB(), connectWithRetry(), isDBHealthy(), scheduleReconnect(), setTestDB() (+4 more)

### Community 14 - "Frontend dependencies"
Cohesion: 0.11
Nodes (18): dependencies, @angular/common@^22.2.4, @angular/compiler@^22.2.4, @angular/core@^22.2.4, @angular/forms@^22.2.4, @angular/platform-browser@^22.2.4, @angular/router@^22.2.4, chart.js@^4.6.1 (+10 more)

### Community 15 - "Frontend TypeScript config"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+9 more)

### Community 16 - "Auth dependencies"
Cohesion: 0.12
Nodes (16): dependencies, bcrypt@^6.0.0, cors@^2.8.6, express@^5.3.0, helmet@^8.3.0, ioredis@^6.0.0, jsonwebtoken@^9.0.3, mongodb@^7.8.0 (+8 more)

### Community 18 - "Backend package"
Cohesion: 0.13
Nodes (14): author, description, supertest@^7.3.1, @types/bcrypt@^6.0.0, @types/jsonwebtoken@^9.0.10, keywords, license, main (+6 more)

### Community 19 - "ESLint globals"
Cohesion: 0.14
Nodes (14): globals@^17.14.0, globals, devDependencies, @angular/build@^22.2.5, @angular/cli@^22.2.5, globals@^17.14.0, jsdom@^30.0.0, prettier@^3.9.10 (+6 more)

### Community 21 - "Rate limiting"
Cohesion: 0.33
Nodes (9): cleanupMemoryStore(), getClientIP(), getRedis(), incrementWithRedis(), memoryStore, rateLimit(), rateLimitExceeded(), setRateLimitHeaders() (+1 more)

### Community 22 - "Product docs"
Cohesion: 0.18
Nodes (10): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Principles (+2 more)

### Community 23 - "Auth secrets"
Cohesion: 0.20
Nodes (10): JWT_SECRET, Frontend features, Side-by-side scan comparison, Inspection register, Sign-in form, Create account form, Per-scan results and grade, URL entry and scan submission (+2 more)

### Community 24 - "Core stack"
Cohesion: 0.20
Nodes (9): Express on Bun backend, Angular 22 frontend, Moat Coat security-header scanner, Getting started, Moat Coat — Frontend, Project structure, Related, Tech stack (+1 more)

### Community 25 - "Frontend package"
Cohesion: 0.22
Nodes (8): @fontsource-variable/source-serif-4@^5.3.1, @angular/compiler-cli@^22.2.4, name, packageManager, private, version, @angular/compiler-cli, @fontsource-variable/source-serif-4

### Community 26 - "Agent docs"
Cohesion: 0.25
Nodes (7): Agent skills, Domain docs, Issue tracker, Triage labels, Glossary, GitHub issues, Triage label mapping

### Community 28 - "Validation schemas"
Cohesion: 0.33
Nodes (6): zod@^4.6.7, httpUrlSchema, parseUrl(), scanRequestSchema, validateScanRequest(), zod

### Community 29 - "Backend build scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, test:watch

### Community 30 - "Issue tracker docs"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 31 - "Frontend build scripts"
Cohesion: 0.29
Nodes (7): scripts, build, lint, ng, start, test, watch

### Community 33 - "README docs"
Cohesion: 0.29
Nodes (6): Development, Environment variables, Full stack in containers (podman), Moat Coat, Repository layout, Running it

### Community 34 - "Domain docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 36 - "Project reference docs"
Cohesion: 0.67
Nodes (3): Scoring constants, Design system, Product truth

### Community 37 - "ESLint prettier config"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

### Community 38 - "ESLint core config"
Cohesion: 0.67
Nodes (3): @eslint/js@^10.0.1, @eslint/js, @eslint/js@^10.0.1

### Community 39 - "ESLint prettier plugin"
Cohesion: 0.67
Nodes (3): eslint-plugin-prettier@^5.5.7, eslint-plugin-prettier, eslint-plugin-prettier@^5.5.7

### Community 40 - "TypeScript"
Cohesion: 0.67
Nodes (3): typescript@5.9.2, typescript, typescript@~6.0.2

### Community 41 - "TypeScript ESLint"
Cohesion: 0.67
Nodes (3): typescript-eslint@^8.72.1, typescript-eslint, typescript-eslint@^8.72.1

## Knowledge Gaps
- **28 isolated node(s):** `Scoring constants`, `Design system`, `Six security headers`, `Grade bands A+ to F`, `Redis rate limiter` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 279 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@angular/core` connect `App components` to `Frontend package`, `Frontend dependencies`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **What connects `Scoring constants`, `Design system`, `Six security headers` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App components` be split into smaller, more focused modules?**
  _Cohesion score 0.060083594566353184 - nodes in this community are weakly interconnected._
- **Why does `@angular/router` connect `App components` to `Frontend package`, `Frontend dependencies`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `App configuration` be split into smaller, more focused modules?**
  _Cohesion score 0.04756871035940803 - nodes in this community are weakly interconnected._
- **Why does `mongodb` connect `MongoDB client` to `Compare scans`, `Database access`, `Auth controller`, `Auth dependencies`, `Backend package`, `Auth secrets`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Compare scans` be split into smaller, more focused modules?**
  _Cohesion score 0.13793103448275862 - nodes in this community are weakly interconnected._