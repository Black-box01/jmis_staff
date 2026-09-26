---
kind: dependency_management
name: NPM Dependency Management via package.json + Lockfile
category: dependency_management
scope:
    - '**'
source_files:
    - package.json
    - package-lock.json
---

## Approach

This Next.js App Router project uses the standard NPM ecosystem for dependency management:
- `package.json` declares runtime and development dependencies.
- `package-lock.json` pins exact transitive resolutions (the lockfile is committed to the repo).
- No vendoring, no private registry configuration, no `.npmrc`, no `pnpm-lock.yaml`, no `yarn.lock` — NPM is the sole package manager.

## Key Files

- `package.json` — single source of truth for declared dependencies and scripts (`dev`, `build`, `start`, `lint`).
- `package-lock.json` — deterministic resolution snapshot; ensures reproducible installs across environments.
- `next.config.mjs` — Next.js build config that may reference external packages but does not declare them.
- `eslint.config.mjs` — ESLint v9 flat config used as a devDependency.

## Declared Dependencies

Runtime dependencies in `dependencies`:
- Framework: `next@16.1.0`, `react@19.2.3`, `react-dom@19.2.3`
- UI: `bootstrap@^5.3.8`, `react-bootstrap@^2.10.10`, `react-icons@^5.5.0`, `react-toastify@^11.0.5`
- Data/auth: `@supabase/supabase-js@^2.89.0`
- Utilities: `chart.js@^4.5.1`, `react-chartjs-2@^5.3.1`, `html5-qrcode@^2.3.8`, `xlsx@^0.18.5`, `@emailjs/browser@^4.4.1`

Development dependencies in `devDependencies`:
- Tooling: `eslint@^9`, `eslint-config-next@16.1.0`, `eslint-plugin-react-hooks@7.0.1`, `typescript@^5.9.3`
- Type declarations: `@types/node@^20`, `@types/react@^19`, `@types/react-dom@^19`

## Versioning Strategy

- Core framework packages (`next`, `react`, `react-dom`, `eslint-config-next`) are pinned to exact versions without a caret (`^`), ensuring the app runs against a known major/minor/patch combination.
- Third-party libraries use semver ranges with the caret (`^`) prefix, allowing patch and minor updates while blocking breaking changes within the same major version.
- The lockfile (`package-lock.json`) resolves these ranges into exact versions at install time.

## Conventions Observed

- All third-party code enters through NPM; there is no manual vendoring under `node_modules` or elsewhere.
- The repository has no `.npmrc`, no `registry` overrides, and no `GOPRIVATE` equivalent — all packages resolve from the public npm registry.
- Scripts in `package.json` delegate all operations to `next` CLI commands rather than invoking tools directly, keeping tool invocation centralized.
- The project is marked `"private": true`, preventing accidental publication to the npm registry.
- Dev-only tooling (ESLint, TypeScript, type definitions) is isolated in `devDependencies` so they do not ship to production.