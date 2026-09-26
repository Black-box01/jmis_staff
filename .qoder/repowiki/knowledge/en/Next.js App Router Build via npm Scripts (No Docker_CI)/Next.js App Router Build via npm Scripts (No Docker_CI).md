---
kind: build_system
name: Next.js App Router Build via npm Scripts (No Docker/CI)
category: build_system
scope:
    - '**'
source_files:
    - package.json
    - next.config.mjs
    - eslint.config.mjs
    - jsconfig.json
---

## Build System Overview

This repository is a Next.js 16 / React 19 application with a minimal build setup driven entirely by npm scripts and Next.js's built-in tooling. There are no Makefiles, Dockerfiles, shell build scripts, CI pipelines, or release automation present.

## Toolchain & Entry Points

- **Framework**: Next.js 16.1.0 (`next`), using the App Router (`app/` directory).
- **Package manager**: npm (lockfile `package-lock.json`).
- **Build commands** (from `package.json`):
  - `npm run dev` → `next dev`
  - `npm run build` → `next build` (produces `.next/` output)
  - `npm run start` → `next start` (serves the production build)
  - `npm run lint` → `next lint` (ESLint via `eslint-config-next`)
- **Runtime dependencies**: Supabase client, Bootstrap/react-bootstrap, Chart.js, html5-qrcode, xlsx, react-toastify, emailjs.
- **Dev dependencies**: ESLint 9, `eslint-config-next`, TypeScript types, `@types/node`, `@types/react`, `@types/react-dom`.

## Configuration Files

- `next.config.mjs` — only configures env var exposure to the browser: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_WEBSITE_URL`. No custom webpack, image, or output overrides.
- `eslint.config.mjs` — extends `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`; explicitly ignores `.next/**`, `out/**`, `build/**`, `next-env.d.ts`.
- `jsconfig.json` — sets path alias `@/*` → `./*` for IDE resolution.
- `.gitignore` — standard Next.js ignores (`.next/`, etc.).

## Versioning Strategy

- The package declares `"version": "0.1.0"` and `"private": true` in `package.json`, indicating it is not published to npm.
- No changelog, tag, or release script exists; version bumps are manual edits to `package.json`.

## Conventions Observed

- All build/dev/lint/start operations go through `npm run <script>`; there are no top-level shell wrappers.
- Environment variables intended for the browser bundle are whitelisted in `next.config.mjs` under `env.*` as `NEXT_PUBLIC_*`.
- Linting uses the Next.js recommended ESLint preset (core web vitals + TypeScript rules) rather than custom rules.
- Path aliases use `@/` mapped to the project root via `jsconfig.json`.

## Not Absent

- No `Dockerfile`, `docker-compose.yml`, or containerization configuration was found.
- No `.github/workflows/`, GitHub Actions, Jenkinsfile, CircleCI, or other CI pipeline files were found.
- No `Makefile`, `build.sh`, `deploy.sh`, or release automation scripts exist at the repository root.
- No cross-compilation targets or platform-specific build logic are present.