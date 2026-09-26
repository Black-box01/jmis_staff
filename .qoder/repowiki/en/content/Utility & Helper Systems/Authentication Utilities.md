# Authentication Utilities

<cite>
**Referenced Files in This Document**
- [authUtils.js](file://src/utils/authUtils.js)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [layout.js](file://app/(staff)/layout.js)
- [page.jsx](file://app/page.jsx)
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
This document explains the authentication and authorization utilities that power the staff portal. It covers how users sign in, how sessions are observed and persisted by Supabase, how staff roles and teaching scope are resolved, and how write operations are guarded to enforce permissions. It also documents security best practices, error handling patterns, and how authenticated users transition through permission levels (general staff, subject teacher, class teacher, admin, secretary, developer).

## Project Structure
The authentication and authorization logic is split across a small set of focused modules:
- Client-side authentication UI and session observation
- Supabase client configuration
- Role-based access helpers for administrative and developer accounts
- Staff scope resolution based on assignments and academic session
- A defensive write guard that intercepts database mutations and enforces scope rules

```mermaid
graph TB
subgraph "App Entry"
Root["Root page<br/>Redirects based on session"]
StaffLayout["Staff layout<br/>Wraps routes with shell"]
end
subgraph "Auth UI"
Login["Staff login form<br/>Sign-in + password reset"]
end
subgraph "Shell & State"
Shell["Staff shell<br/>Session observer + scope resolver"]
end
subgraph "Utilities"
SB["Supabase client"]
AuthRoles["Role helpers<br/>admin/teacher/secretary/dev"]
Scope["Staff scope resolver<br/>assignments + session"]
Guard["Write guard<br/>intercepts insert/update/upsert"]
end
Root --> |redirect| Login
Root --> |redirect| StaffLayout
StaffLayout --> Shell
Login --> SB
Shell --> SB
Shell --> Scope
Shell --> Guard
Guard --> Scope
Shell --> AuthRoles
```

**Diagram sources**
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

**Section sources**
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

## Core Components
- Supabase client initialization
- Staff login flow
- Session observation and shell state machine
- Role helpers for admin/teacher/secretary/developer
- Staff scope resolver for class/subject permissions
- Defensive write guard for data mutation safety

Key responsibilities:
- Authenticate users via email/password using Supabase
- Observe session changes and resolve staff scope once signed in
- Provide role checks for administrative and development features
- Resolve per-user teaching scope from assignments and current academic session
- Intercept and block unauthorized writes before they reach the server

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Architecture Overview
The system uses Supabase’s built-in session persistence and provides a React-based shell that observes auth state, resolves staff scope, and installs a write guard to protect mutations.

```mermaid
sequenceDiagram
participant User as "User"
participant Login as "StaffLogin"
participant SB as "Supabase Client"
participant Root as "Root Page"
participant Layout as "Staff Layout"
participant Shell as "Staff Shell"
participant Scope as "Scope Resolver"
participant Guard as "Write Guard"
User->>Login : Enter email/password
Login->>SB : signInWithPassword()
SB-->>Login : Session created or error
Login-->>User : Success or toast error
User->>Root : Navigate to app root
Root->>SB : getSession()
alt Has session
Root->>Layout : Redirect to /home
Layout->>Shell : Render shell
Shell->>SB : getSession()
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : { staff, assignments, session }
Shell->>Guard : installWriteGuard()
Shell-->>User : Portal ready
else No session
Root->>User : Redirect to /login
end
Note over Shell,Guard : All subsequent writes are intercepted by Guard
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [page.jsx:11-15](file://app/page.jsx#L11-L15)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### Supabase Client Configuration
- Initializes the Supabase client with environment variables for URL and anon key.
- Provides a single shared instance used across the app.

Security notes:
- Uses the anon key; sensitive operations should be enforced server-side where possible.
- Environment variables must be configured securely at runtime.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Staff Login Flow
- Collects email and password, calls Supabase sign-in, and shows user feedback via toast notifications.
- Supports password recovery flow with a redirect back to the profile page after reset.

Error handling:
- Displays user-friendly messages for invalid credentials or failed recovery requests.

Integration points:
- Uses the shared Supabase client for authentication.
- On success, relies on Next.js routing and the root page redirection to navigate to the dashboard.

**Section sources**
- [StaffLogin.jsx:21-50](file://src/components/StaffLogin.jsx#L21-L50)
- [StaffLogin.jsx:52-131](file://src/components/StaffLogin.jsx#L52-L131)

### Session Observation and Staff Shell
Responsibilities:
- Checks for an existing session and redirects unauthenticated users to login.
- Resolves staff scope using the signed-in user’s email.
- Handles special account states: blocked, suspended, missing staff record.
- Installs the write guard once scope is available.
- Subscribes to auth state changes to react to sign-in/sign-out events.

State machine:
- checking → ready | blocked | suspended | signedout | error

Navigation:
- Redirects to /login when no session exists or when signing out.
- Renders the staff shell with sidebar navigation filtered by scope.

```mermaid
stateDiagram-v2
[*] --> Checking
Checking --> Ready : "session found + scope resolved"
Checking --> SignedOut : "no session"
Checking --> Blocked : "staff status = blocked"
Checking --> Suspended : "staff status = suspended"
Checking --> Error : "scope resolution failed"
Ready --> SignedOut : "sign out"
Suspended --> SignedOut : "sign out"
Error --> Checking : "retry"
```

**Diagram sources**
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)

**Section sources**
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)
- [StaffShell.jsx:102-113](file://src/components/StaffShell.jsx#L102-L113)
- [StaffShell.jsx:122-169](file://src/components/StaffShell.jsx#L122-L169)

### Role Helpers (Admin/Teacher/Secretary/Developer)
Purpose:
- Provide role checks for administrative and development features.
- Load role membership from dedicated tables and merge fallback developer emails.

Key functions:
- Fetches role lists from multiple tables concurrently and normalizes developer emails.
- Boolean helpers for admin, teacher, secretary, and developer roles.
- Convenience helpers for attendance-related permissions.

Behavioral notes:
- Developer role includes hardcoded fallback emails normalized case-insensitively.
- Secretary role uses normalized comparison for robust matching.

**Section sources**
- [authUtils.js:15-36](file://src/utils/authUtils.js#L15-L36)
- [authUtils.js:38-57](file://src/utils/authUtils.js#L38-L57)

### Staff Scope Resolver
Purpose:
- Derive a staff member’s teaching scope from their profile and assignments for the current academic session.

Data model:
- Loads staff profile fields including designation, department, assigned class, subjects, and status.
- Loads assignments filtered by current academic session (or legacy rows without a session).
- Computes derived properties:
  - Classes where the staff is a class teacher
  - Subject pairs (class, subject) where the staff is a subject teacher
  - All classes the staff may interact with
  - Flags and helpers for general mode and specific permissions

Helper utilities:
- Normalization functions for class and subject names to handle schema inconsistencies.
- A comprehensive write guard function that validates whether a given write operation is allowed for the current scope.

```mermaid
flowchart TD
Start(["fetchStaffScope(email)"]) --> CheckEmail{"Email provided?"}
CheckEmail --> |No| ReturnNull["Return null"]
CheckEmail --> |Yes| LoadStaff["Load staff row by email"]
LoadStaff --> StaffFound{"Staff found?"}
StaffFound --> |No| ReturnNull
StaffFound --> |Yes| LoadSession["Load current academic session"]
LoadSession --> LoadAssignments["Load assignments for staff"]
LoadAssignments --> FilterSession["Filter by current session (or legacy)"]
FilterSession --> ComputeScope["Compute classTeacherClasses, subjectPairs, allClasses"]
ComputeScope --> ReturnScope["Return scope object with helpers"]
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Defensive Write Guard
Purpose:
- Intercept Supabase insert/update/upsert calls and validate them against the active staff scope before sending to the server.

Mechanism:
- Patches the prototype methods for insert, update, and upsert on the Supabase table builder.
- If an active scope exists, it runs the scope-based validation logic.
- If blocked, returns a PostgREST-shaped error object so existing error-handling flows continue to work.
- Emits a user-facing toast explaining why the action was blocked.

Usage pattern:
- The shell installs the guard once scope is resolved.
- Pages can remain unchanged while still being protected by this layer.

```mermaid
flowchart TD
Call["insert/update/upsert(rows)"] --> Patched["Patched method"]
Patched --> Builder["Call original builder(rows)"]
Builder --> ScopeCheck{"activeScope present?"}
ScopeCheck --> |No| Chain["Return chainable builder"]
ScopeCheck --> |Yes| Validate["guardWrite(scope, table, rows)"]
Validate --> Allowed{"Allowed?"}
Allowed --> |Yes| Chain
Allowed --> |No| Block["Attach then() that resolves with error payload"]
Block --> Toast["toast.error(reason)"]
Toast --> Chain
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Root Page Routing
- Checks for an active session and redirects to the dashboard if present, otherwise to login.

**Section sources**
- [page.jsx:11-15](file://app/page.jsx#L11-L15)

## Dependency Analysis
The following diagram maps the primary dependencies between components and utilities:

```mermaid
graph LR
SB["supabaseClient.js"] --> Login["StaffLogin.jsx"]
SB --> Shell["StaffShell.jsx"]
Scope["scope.js"] --> Shell
Scope --> Guard["writeGuard.js"]
AuthRoles["authUtils.js"] --> Shell
Layout["(staff)/layout.js"] --> Shell
Root["app/page.jsx"] --> SB
```

**Diagram sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)

## Performance Considerations
- Concurrent role loading: Role helpers load multiple tables concurrently using Promise.allSettled to minimize latency and tolerate missing tables gracefully.
- Single scope resolution: The shell resolves staff scope once per session and caches it in context, avoiding repeated network calls.
- Lazy guard installation: The write guard is installed only after scope is resolved, preventing unnecessary overhead during early rendering.
- Minimal client-side computation: Scope normalization and filtering are lightweight; heavy authorization decisions are enforced both client-side (guard) and server-side (via RLS and DB policies not shown here).

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid email or password:
  - The login form displays a toast error and keeps the user on the login screen.
  - Verify credentials and ensure the account exists in the identity provider.
- Password reset link not received:
  - The recovery flow sends a reset email and shows a success toast; check inbox/spam and follow the link to set a new password.
- No staff record found:
  - The shell signs the user out and shows an error message directing them to contact administration.
- Account blocked or suspended:
  - The shell renders a dedicated screen and prevents access to portal features.
- Write blocked by scope:
  - The write guard intercepts unauthorized mutations and shows a toast explaining the restriction.
  - Ensure the user has appropriate class/subject assignments for the target resource.

Operational tips:
- Use the shell’s reload function to re-resolve scope after administrative changes.
- Confirm that the current academic session is set correctly if assignment filtering appears incorrect.

**Section sources**
- [StaffLogin.jsx:21-50](file://src/components/StaffLogin.jsx#L21-L50)
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [StaffShell.jsx:142-169](file://src/components/StaffShell.jsx#L142-L169)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)

## Conclusion
The authentication and authorization utilities provide a robust foundation for the staff portal:
- Supabase handles session persistence and lifecycle events.
- The shell orchestrates authentication state, resolves staff scope, and installs a defensive write guard.
- Role helpers enable administrative and developer feature gating.
- The scope resolver translates assignments into fine-grained permissions for teaching resources.
- The write guard ensures that even verbatim pages cannot perform unauthorized writes.

Together, these layers deliver secure, predictable behavior for authenticated users transitioning through different permission levels, while providing clear error handling and user feedback throughout the flow.

[No sources needed since this section summarizes without analyzing specific files]