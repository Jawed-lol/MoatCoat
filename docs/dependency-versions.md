# Dependency version check — MoatCoat

Checked against primary sources (npm `latest` dist-tag via registry.npmjs.org, official project releases). Generated 2026-11-03.

## Backend — Bun + TypeScript

Runtime: Bun **1.4.4** (bun.com / oven-sh/bun releases).

### Production dependencies

| Package | package.json | Latest stable | Status |
|---|---|---|---|
| bcrypt | ^6.0.0 | 6.0.0 | current |
| cors | ^2.8.6 | 2.8.6 | current |
| express | ^5.3.0 | 5.3.0 | current |
| helmet | ^8.3.0 | 8.3.0 | current |
| jsonwebtoken | ^9.0.3 | 9.0.3 | current |
| mongodb | ^7.8.0 | 7.8.0 | current |
| swagger-ui-express | ^5.0.1 | 5.0.1 | current |
| undici | ^8.12.3 | 8.12.3 | current |
| uuid | ^14.0.3 | 14.0.3 | current |
| zod | ^4.6.7 | 4.6.7 | current |

### Dev dependencies / tooling

| Package | package.json | Latest stable | Status |
|---|---|---|---|
| @types/bcrypt | ^6.0.0 | 6.0.0 | current |
| @types/cors | ^2.8.19 | 2.8.19 | current |
| @types/express | ^5.0.6 | 5.0.6 | current |
| @types/jsonwebtoken | ^9.0.10 | 9.0.10 | current |
| @types/node | ^26.6.6 | 26.6.6 | current |
| @types/supertest | ^7.2.1 | 7.2.1 | current |
| @types/swagger-ui-express | ^4.1.8 | 4.1.8 | current |
| @types/uuid | ^10.0.0 | 11.0.0 | update available (range excludes 11.x) |
| @eslint/js | ^10.0.1 | 10.0.1 | current |
| @typescript-eslint/eslint-plugin | ^8.72.1 | 8.72.1 | current |
| @typescript-eslint/parser | ^8.72.1 | 8.72.1 | current |
| eslint | ^10.14.0 | 10.14.0 | current |
| eslint-config-prettier | ^10.1.8 | 10.1.8 | current |
| eslint-plugin-prettier | ^5.5.7 | 5.5.7 | current |
| globals | ^17.14.0 | 17.14.0 | current |
| mongodb-memory-server | ^11.3.0 | 11.3.0 | current |
| prettier | ^3.9.10 | 3.9.10 | current |
| supertest | ^7.3.1 | 7.3.1 | current |
| typescript | "6" (^6.0.0) | 7.0.2 | OUTDATED — TypeScript 7 available |
| typescript-eslint | ^8.72.1 | 8.72.1 | current |

## Frontend — Angular 22 (npm@12.2.1)

### Dependencies

| Package | package.json | Latest stable | Status |
|---|---|---|---|
| @angular/common | ^22.2.0 | 22.2.4 | update available (minor) |
| @angular/compiler | ^22.2.0 | 22.2.4 | update available (minor) |
| @angular/core | ^22.2.0 | 22.2.4 | update available (minor) |
| @angular/forms | ^22.2.0 | 22.2.4 | update available (minor) |
| @angular/platform-browser | ^22.2.0 | 22.2.4 | update available (minor) |
| @angular/router | ^22.2.0 | 22.2.4 | update available (minor) |
| chart.js | ^4.6.1 | 4.6.1 | current |
| html2canvas | ^1.4.1 | 1.4.1 | current |
| jspdf | ^4.2.1 | 4.2.1 | current |
| rxjs | ~7.8.0 | 7.8.2 | current (satisfies ~7.8.0) |
| tslib | ^2.3.0 | 2.9.1 | update available |

### Dev dependencies

| Package | package.json | Latest stable | Status |
|---|---|---|---|
| @angular/build | ^22.2.2 | 22.2.5 | update available (minor) |
| @angular/cli | ^22.2.2 | 22.2.5 | update available (minor) |
| @angular/compiler-cli | ^22.2.0 | 22.2.4 | update available (minor) |
| @types/chart.js | ^2.9.41 | — | (types stub; latest chart.js 4.6.1 current) |
| jsdom | ^30.0.0 | 30.1.3 | current (satisfies ^30.0.0) |
| prettier | ^3.8.1 | 3.9.10 | update available (minor) |
| typescript | ~6.0.2 | 7.0.2 | OUTDATED — TypeScript 7 available |
| vitest | ^5.0.0 | 5.1.0 | update available (minor) |
| packageManager | npm@12.2.1 | 12.2.1 | current |

## Summary

- **All runtime production dependencies are already on their latest stable version** within their declared semver ranges (Express 5.3.0, Zod 4.6.7, MongoDB driver 7.8.0, bcrypt 6.0.0, Helmet 8.3.0, etc.).
- **Updates available (minor, low risk):** `@types/uuid` (10→11), Angular core family (`^22.2.0` → 22.2.4), `@angular/cli` & `@angular/build` (`^22.2.2` → 22.2.5), `tslib` (`^2.3.0` → 2.9.1), `vitest` (`^5.0.0` → 5.1.0), frontend `prettier` (`^3.8.1` → 3.9.10).
- **Major version available — evaluate before upgrading:** TypeScript is at 7.0.2, but both package.json files pin the 6.x line (`"6"` / `~6.0.2`). TypeScript 7 is a major release; upgrading requires a migration review, not a drop-in bump. Do not change this without a ticket and regression test coverage.

## Security note

MongoDB Node driver: CVE-2026-119179 affects v6.11.0–6.21.x and v7.0.0–7.7.x (connection-pool desynchronization after `timeoutMS`). Version 7.8.0 is patched; backend already declares `^7.8.0`. See mongodb/node-mongodb-native releases (v6.22.0 / v7.8.0 advisories).

## Sources

- npm registry (`latest` dist-tag): https://registry.npmjs.org/<package> — queried for every package above.
- Bun: https://bun.com/ ; https://github.com/oven-sh/bun/releases (v1.4.4)
- Angular releases: https://angular.dev/reference/releases ; https://github.com/angular/angular/tags
- MongoDB driver: https://github.com/mongodb/node-mongodb-native/releases
- TypeScript: https://www.typescriptlang.org/download/ ; https://github.com/microsoft/TypeScript/releases (7.0.2)
- Zod: https://zod.dev ; https://github.com/colinhacks/zod/releases (4.6.7)
