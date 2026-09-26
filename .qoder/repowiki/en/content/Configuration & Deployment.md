# Configuration & Deployment

<cite>
**Referenced Files in This Document**
- [next.config.mjs](file://next.config.mjs)
- [package.json](file://package.json)
- [eslint.config.mjs](file://eslint.config.mjs)
- [jsconfig.json](file://jsconfig.json)
- [.gitignore](file://.gitignore)
- [supabaseClient.js](file://src/supabaseClient.js)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
This document explains how to configure, build, and deploy the Next.js application. It covers environment configuration, package management, ESLint setup, JavaScript project settings, and production deployment strategies. It also includes guidance for environment variable management, performance optimization, monitoring, logging, and maintenance.

## Project Structure
The repository is a Next.js application with:
- App Router pages under app/
- Shared components and utilities under src/
- Build and tooling configuration at the root (Next.js config, ESLint, JSConfig, package scripts)
- Environment variables are injected via Next.js env configuration and consumed by client code

```mermaid
graph TB
A["Root Config"] --> B["Next.js Config<br/>next.config.mjs"]
A --> C["Package Scripts<br/>package.json"]
A --> D["ESLint Config<br/>eslint.config.mjs"]
A --> E["JSConfig Paths<br/>jsconfig.json"]
A --> F[".gitignore"]
G["App Pages"] --> H["Components"]
H --> I["Supabase Client<br/>src/supabaseClient.js"]
I --> J["Environment Variables"]
```

**Diagram sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [package.json:1-36](file://package.json#L1-L36)
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)
- [jsconfig.json:1-8](file://jsconfig.json#L1-L8)
- [.gitignore:1-7](file://.gitignore#L1-L7)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [package.json:1-36](file://package.json#L1-L36)
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)
- [jsconfig.json:1-8](file://jsconfig.json#L1-L8)
- [.gitignore:1-7](file://.gitignore#L1-L7)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Core Components
- Next.js configuration: exposes public environment variables to the browser at build time.
- Package scripts: standard dev, build, start, and lint commands.
- ESLint: uses Next.js recommended configs for web vitals and TypeScript support; customizes ignores.
- JSConfig: sets path aliases for IDE/tooling convenience.
- Supabase client: reads environment variables to initialize the database client.

Key responsibilities:
- next.config.mjs: define NEXT_PUBLIC_* variables for client access.
- package.json: manage dependencies, scripts, and versions.
- eslint.config.mjs: enforce code quality and ignore generated artifacts.
- jsconfig.json: enable @/* path aliasing.
- .gitignore: exclude sensitive files and build outputs.
- supabaseClient.js: consume environment variables to connect to Supabase.

**Section sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [package.json:1-36](file://package.json#L1-L36)
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)
- [jsconfig.json:1-8](file://jsconfig.json#L1-L8)
- [.gitignore:1-7](file://.gitignore#L1-L7)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Architecture Overview
Environment variables flow from the runtime into the Next.js build and then into the client bundle where they are used by the Supabase client.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant Env as "Runtime Env Vars"
participant Next as "Next.js Build"
participant Bundle as "Client Bundle"
participant SB as "Supabase Client"
Dev->>Env : Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
Dev->>Next : Run build/start
Next->>Next : Read env via next.config.mjs
Next-->>Bundle : Inject public env vars
Bundle->>SB : Initialize with URL and anon key
SB-->>Dev : Ready for API calls
```

**Diagram sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### Next.js Configuration
- Purpose: Expose selected environment variables to the client bundle using the env field.
- Behavior: Variables prefixed with NEXT_PUBLIC_ are embedded into the client bundle at build time.
- Current variables:
  - NEXT_PUBLIC_SUPABASE_URL
  - NEXT_PUBLIC_SUPABASE_ANON_KEY
  - NEXT_PUBLIC_ADMIN_URL
  - NEXT_PUBLIC_WEBSITE_URL

Recommendations:
- Keep only necessary variables in env to reduce bundle size and exposure.
- Validate required variables at startup or build time to fail fast on misconfiguration.

**Section sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

### Environment Variables and Supabase Integration
- The Supabase client reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from process.env and initializes the client.
- Ensure these variables are set in your deployment platform’s environment configuration.

Operational notes:
- Do not commit .env.local or any secrets to version control.
- Use platform-specific secret managers or CI/CD variables for production.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

### Package Management and Scripts
- Scripts:
  - dev: Start development server with hot reloading.
  - build: Create optimized production build.
  - start: Serve the production build locally.
  - lint: Run ESLint via Next.js integration.
- Dependencies:
  - Runtime: Next.js, React, Supabase client, UI libraries, charting, QR scanning, Excel export, toast notifications.
  - Dev: ESLint, Next.js ESLint config, React types, Node types, TypeScript (for type tooling).

Version compatibility:
- Next.js and its ESLint config should be aligned to avoid rule mismatches.
- React and ReactDOM must match major versions.

Best practices:
- Pin exact versions for critical packages in CI to ensure reproducible builds.
- Regularly update dependencies and run tests/lint before merging.

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)

### ESLint Configuration
- Uses Next.js core-web-vitals and TypeScript configs.
- Overrides default ignores to include common Next.js output directories and generated files.

Tips:
- Add custom rules if needed for team standards.
- Integrate ESLint into CI to block low-quality changes.

**Section sources**
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)

### JavaScript Project Settings
- Path alias @/* maps to the project root, enabling cleaner imports across components and utilities.
- Useful for consistent import paths in both IDE and build tools.

Usage:
- Import modules using @/... instead of relative paths for clarity.

**Section sources**
- [jsconfig.json:1-8](file://jsconfig.json#L1-L8)

### Ignored Files and Secrets
- node_modules, .next, out, .env*.local, .vercel, and TypeScript build info are ignored.
- Ensures clean repositories and prevents accidental secret leaks.

Operational advice:
- Store local secrets in .env.local (ignored by git).
- Configure deployment platforms to inject environment variables securely.

**Section sources**
- [.gitignore:1-7](file://.gitignore#L1-L7)

## Dependency Analysis
High-level dependency relationships relevant to configuration and deployment:

```mermaid
graph LR
P["package.json"] --> N["next"]
P --> R["react / react-dom"]
P --> S["@supabase/supabase-js"]
P --> E["eslint + eslint-config-next"]
C["next.config.mjs"] --> V["NEXT_PUBLIC_* vars"]
V --> SC["src/supabaseClient.js"]
```

**Diagram sources**
- [package.json:1-36](file://package.json#L1-L36)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Performance Considerations
- Prefer static generation or incremental static regeneration where possible to reduce server load.
- Minimize client-side bundles by avoiding heavy libraries unless necessary.
- Use image optimization and lazy loading for media assets.
- Enable compression and caching headers at the hosting layer.
- Monitor Core Web Vitals and address bottlenecks identified by Lighthouse or similar tools.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing environment variables:
  - Symptom: Runtime errors when initializing Supabase client.
  - Resolution: Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in the runtime environment.
- Build-time variable injection:
  - Symptom: Variables not available in the client bundle.
  - Resolution: Confirm variables are defined in next.config.mjs env mapping and are present during build.
- Linting failures:
  - Symptom: CI blocks due to ESLint errors.
  - Resolution: Fix reported issues or adjust eslint.config.mjs rules/ignores as appropriate.
- Unexpected file inclusion:
  - Symptom: Large bundle or unexpected files in output.
  - Resolution: Review next.config.mjs and dependencies; remove unused packages.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)

## Conclusion
This project uses a minimal but effective configuration:
- Next.js env configuration exposes only the necessary public variables.
- Standard npm scripts streamline development and deployment.
- ESLint enforces quality with Next.js best practices.
- JSConfig simplifies imports with path aliases.
- .gitignore protects secrets and keeps the repo clean.

For production:
- Provide environment variables through your deployment platform.
- Run the build and serve with the provided scripts.
- Monitor performance and logs, and maintain dependencies regularly.

[No sources needed since this section summarizes without analyzing specific files]