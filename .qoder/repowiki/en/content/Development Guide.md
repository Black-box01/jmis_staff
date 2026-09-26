# Development Guide

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [next.config.mjs](file://next.config.mjs)
- [eslint.config.mjs](file://eslint.config.mjs)
- [app/layout.jsx](file://app/layout.jsx)
- [app/page.jsx](file://app/page.jsx)
- [app/(staff)/layout.js](file://app/(staff)/layout.js)
- [src/supabaseClient.js](file://src/supabaseClient.js)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/components/StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [src/utils/authUtils.js](file://src/utils/authUtils.js)
- [src/utils/scope.js](file://src/utils/scope.js)
- [src/utils/writeGuard.js](file://src/utils/writeGuard.js)
- [app/(staff)/home/page.jsx](file://app/(staff)/home/page.jsx)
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
10. [Appendices](#appendices)

## Introduction
This guide documents the development workflow, coding standards, and best practices for the staff portal built with Next.js and Supabase. It covers environment setup, code organization patterns, component architecture guidelines, testing strategies, debugging techniques, performance optimization approaches, Git workflow, code review processes, contribution guidelines, common development tasks, error handling patterns, refactoring strategies, and automated quality tools.

## Project Structure
The project follows a feature-based layout under app routes and shared logic under src:
- app: Next.js App Router pages and layouts
  - Root layout sets global styles and metadata
  - Root page redirects to dashboard or login based on session
  - (staff) group layout wraps authenticated routes with StaffShell
- src: Shared components, utilities, styles, and API clients
  - components: Shell, login, reusable UI
  - utils: Auth helpers, scope resolution, write guard
  - styles: Global and component-specific CSS
  - supabaseClient.js: Centralized Supabase client initialization

```mermaid
graph TB
A["Root Layout<br/>app/layout.jsx"] --> B["Root Page<br/>app/page.jsx"]
B --> C{"Session?"}
C --> |Yes| D["Staff Group Layout<br/>app/(staff)/layout.js"]
C --> |No| E["Login Page<br/>app/login/page.jsx"]
D --> F["StaffShell<br/>src/components/StaffShell.jsx"]
F --> G["Pages under (staff)/..."]
F --> H["Supabase Client<br/>src/supabaseClient.js"]
F --> I["Scope & Write Guard<br/>src/utils/scope.js<br/>src/utils/writeGuard.js"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/page.jsx:1-23](file://app/page.jsx#L1-L23)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/page.jsx:1-23](file://app/page.jsx#L1-L23)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

## Core Components
- StaffShell: Authentication shell that resolves staff scope, manages navigation, and provides context to child pages. It also installs the write guard and handles sign-out flows.
- StaffLogin: Email/password authentication using Supabase with toast feedback.
- Scope utilities: Resolve staff assignments and compute permissions per class/subject/session.
- Write guard: Intercepts Supabase writes to enforce scope rules before requests are sent.
- Supabase client: Centralized configuration using environment variables.

Key responsibilities:
- Authentication flow and session management
- Role and assignment resolution
- Defensive write authorization
- Global UI shell and navigation

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/components/StaffLogin.jsx:1-33](file://src/components/StaffLogin.jsx#L1-L33)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Architecture Overview
The application uses Next.js App Router with a client-side shell for authenticated routes. Supabase provides authentication and data access. The staff portal enforces fine-grained permissions via scope resolution and a defensive write guard.

```mermaid
sequenceDiagram
participant U as "User"
participant R as "Root Page<br/>app/page.jsx"
participant L as "Login<br/>src/components/StaffLogin.jsx"
participant S as "StaffShell<br/>src/components/StaffShell.jsx"
participant SC as "Scope<br/>src/utils/scope.js"
participant WG as "Write Guard<br/>src/utils/writeGuard.js"
participant SB as "Supabase Client<br/>src/supabaseClient.js"
U->>R : Open app
R->>SB : getSession()
alt No session
R-->>U : Redirect to /login
U->>L : Sign in
L->>SB : signInWithPassword()
SB-->>L : Success/Failure
else Session exists
R-->>U : Redirect to /home
U->>S : Enter staff routes
S->>SB : getSession()
S->>SC : fetchStaffScope(email)
SC-->>S : {staff, assignments, helpers}
S->>WG : installWriteGuard()
S-->>U : Render shell + pages
end
```

**Diagram sources**
- [app/page.jsx:1-23](file://app/page.jsx#L1-L23)
- [src/components/StaffLogin.jsx:1-33](file://src/components/StaffLogin.jsx#L1-L33)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### StaffShell
Responsibilities:
- Resolve current session and staff scope
- Manage UI phases (checking, ready, blocked, suspended, signedout, error)
- Provide StaffContext to all child pages
- Install write guard once scope is resolved
- Handle sign-out and navigation

Error handling:
- Toast notifications for errors and user guidance
- Graceful fallbacks when scope resolution fails

```mermaid
flowchart TD
Start(["Mount StaffShell"]) --> CheckSession["Check Supabase session"]
CheckSession --> HasSession{"Session exists?"}
HasSession --> |No| RedirectLogin["Redirect to /login"]
HasSession --> |Yes| FetchScope["fetchStaffScope(email)"]
FetchScope --> ScopeOk{"Scope resolved?"}
ScopeOk --> |No| ShowError["Show error state + Retry"]
ScopeOk --> |Yes| SetActive["Set active scope + installWriteGuard()"]
SetActive --> Ready["Render shell + children"]
Ready --> Events["Listen auth state changes"]
Events --> SignedOut{"Signed out event?"}
SignedOut --> |Yes| ClearState["Clear scope + redirect /login"]
SignedOut --> |No| Ready
```

**Diagram sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

### StaffLogin
Responsibilities:
- Collect email/password
- Call Supabase authentication
- Display toast messages on success/failure
- Manage loading states

Best practices:
- Use try/catch around auth calls
- Avoid exposing sensitive details in UI

**Section sources**
- [src/components/StaffLogin.jsx:1-33](file://src/components/StaffLogin.jsx#L1-L33)

### Scope Resolution and Write Guard
Scope resolution:
- Loads staff profile and current academic session
- Computes assignments and helper methods (e.g., mayTeach, subjectsOf)
- Normalizes class/subject names for comparisons

Write guard:
- Patches Supabase insert/update/upsert to validate payloads against scope
- Returns PostgREST-shaped errors so existing flows handle them gracefully
- Prevents out-of-scope writes and shows user-friendly toasts

```mermaid
classDiagram
class Scope {
+fetchStaffScope(email)
+normCls(v)
+normSub(v)
+guardWrite(scope, table, rows)
+signOutSupabase()
}
class WriteGuard {
+setActiveScope(scope)
+installWriteGuard()
}
class SupabaseClient {
+from(table)
}
Scope --> SupabaseClient : "queries"
WriteGuard --> Scope : "uses guardWrite()"
WriteGuard --> SupabaseClient : "patches methods"
```

**Diagram sources**
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

### Auth Utilities
Provides role helpers for admin, teacher, secretary, and developer accounts. Useful for new features requiring role checks beyond staff scope.

Usage patterns:
- Load roles once and pass into guards
- Normalize emails for case-insensitive checks

**Section sources**
- [src/utils/authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

### Routing and Shell Integration
- Root layout applies global styles and metadata
- Root page redirects based on session
- Staff group layout wraps authenticated routes with StaffShell
- Example route delegates to a page component

```mermaid
flowchart LR
RootLayout["Root Layout<br/>app/layout.jsx"] --> RootPage["Root Page<br/>app/page.jsx"]
RootPage --> Login["Login Page<br/>app/login/page.jsx"]
RootPage --> StaffGroup["Staff Group Layout<br/>app/(staff)/layout.js"]
StaffGroup --> HomeRoute["Home Route<br/>app/(staff)/home/page.jsx"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/page.jsx:1-23](file://app/page.jsx#L1-L23)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/page.jsx:1-23](file://app/page.jsx#L1-L23)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)

## Dependency Analysis
External dependencies and their roles:
- next: Framework runtime and build tooling
- react/react-dom: UI library
- @supabase/supabase-js: Backend integration
- react-toastify: User feedback
- bootstrap/react-bootstrap: UI styling
- chart.js/react-chartjs-2: Data visualization
- xlsx: Spreadsheet import/export
- html5-qrcode: QR scanning
- @emailjs/browser: Email notifications

Dev dependencies:
- eslint/eslint-config-next: Linting and web vitals rules
- typescript/types: Type definitions

Environment variables:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- NEXT_PUBLIC_ADMIN_URL
- NEXT_PUBLIC_WEBSITE_URL

```mermaid
graph TB
PKG["package.json"] --> NEX["Next.js"]
PKG --> RCT["React"]
PKG --> SB["@supabase/supabase-js"]
PKG --> RTF["react-toastify"]
PKG --> BS["Bootstrap"]
PKG --> CH["Chart.js"]
PKG --> XLSX["xlsx"]
PKG --> QR["html5-qrcode"]
PKG --> EJ["@emailjs/browser"]
CFG["next.config.mjs"] --> ENV["Environment Variables"]
```

**Diagram sources**
- [package.json:1-36](file://package.json#L1-L36)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

## Performance Considerations
- Prefer server-side data fetching where possible; use client components only when interactivity requires it.
- Minimize re-renders by memoizing expensive computations and avoiding unnecessary state updates.
- Defer heavy libraries (charts, QR scanner) to lazy imports if not needed on initial load.
- Keep Supabase queries selective and indexed at the database level.
- Use environment variables to avoid leaking secrets and reduce config overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication failures: Verify Supabase credentials and network connectivity; check toast messages for error details.
- Scope resolution errors: Ensure staff record exists for the logged-in email and that assignments are configured for the current academic session.
- Blocked/Suspended accounts: Account status is enforced by the shell; contact administrators to restore access.
- Write guard blocks: Out-of-scope writes are intercepted; verify class/subject assignments and ensure payload fields match expected values.

Debugging tips:
- Inspect console logs for scope resolution and Supabase errors.
- Temporarily log scope and active tables being written to confirm guard behavior.
- Use browser devtools to inspect network requests and Supabase responses.

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Conclusion
This guide outlines the development workflow, architecture, and best practices for maintaining a secure, performant, and maintainable staff portal. By following the coding standards, leveraging the scope and write guard mechanisms, and adhering to the Git and code review processes, teams can deliver high-quality features consistently.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Coding Standards
- Use functional React components with hooks.
- Keep components small and focused; extract reusable logic into utils.
- Prefer explicit prop types or JSDoc comments for clarity.
- Use consistent naming conventions for files, functions, and variables.
- Avoid inline styles; prefer CSS modules or global styles where appropriate.

[No sources needed since this section provides general guidance]

### Development Workflow
- Local setup:
  - Install dependencies using package manager
  - Configure environment variables for Supabase and public URLs
  - Run development server
- Code quality:
  - Run linter before committing
  - Follow ESLint rules defined in the project
- Testing strategy:
  - Unit tests for utility functions (scope, auth helpers)
  - Integration tests for critical flows (login, scope resolution, write guard)
  - Visual regression tests for key UI components if applicable

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)

### Git Workflow and Contribution Guidelines
- Branching model:
  - Feature branches from main for each change
  - Prefix branches with feature/, fix/, chore/
- Commit conventions:
  - Use clear, imperative commit messages
  - Reference issue numbers where applicable
- Pull requests:
  - Include description, screenshots if UI changes, and test coverage notes
  - Request reviews from at least one maintainer
- Code review checklist:
  - Security: No secrets in code; scope and write guard respected
  - Performance: No unnecessary re-renders or heavy synchronous work
  - Accessibility: Proper labels and keyboard navigation
  - Maintainability: Clear structure and comments

[No sources needed since this section provides general guidance]

### Environment Setup
- Required environment variables:
  - NEXT_PUBLIC_SUPABASE_URL
  - NEXT_PUBLIC_SUPABASE_ANON_KEY
  - NEXT_PUBLIC_ADMIN_URL
  - NEXT_PUBLIC_WEBSITE_URL
- Configuration exposure:
  - next.config.mjs exposes public env variables to the client

**Section sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

### Error Handling Patterns
- Use toast notifications for user-facing errors
- Wrap async operations in try/catch and surface meaningful messages
- Leverage scope guard to prevent invalid writes and provide actionable feedback

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

### Refactoring Strategies
- Extract complex logic into utils (e.g., scope, auth helpers)
- Split large components into smaller, composable pieces
- Standardize API interactions through centralized clients
- Introduce guards and validators early to prevent regressions

[No sources needed since this section provides general guidance]

### Automated Quality Tools
- Linting:
  - ESLint with Next.js recommended configs and TypeScript support
  - Web Vitals rules enabled
- Scripts:
  - dev, build, start, lint available in package scripts

**Section sources**
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)
- [package.json:1-36](file://package.json#L1-L36)