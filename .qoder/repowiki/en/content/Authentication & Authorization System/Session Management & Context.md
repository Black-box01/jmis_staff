# Session Management & Context

<cite>
**Referenced Files in This Document**
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [layout.js](file://app/(staff)/layout.js)
- [layout.jsx](file://app/layout.jsx)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [authUtils.js](file://src/utils/authUtils.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
- [StaffStudents.jsx](file://src/pages_components/StaffStudents.jsx)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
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
This document explains how the Staff Portal manages user sessions and provides global staff context using a React context provider pattern centered on the StaffShell component. It covers authentication flow, session persistence via Supabase Auth, scope resolution for permissions, logout and cleanup procedures, automatic handling of blocked or suspended accounts, and how child components consume staff context to render feature-specific UIs safely. It also includes guidance on memory management, context optimization, and debugging session-related issues.

## Project Structure
The staff portal routes are grouped under app/(staff), which wraps all authenticated pages with a shared layout that renders StaffShell. The root layout sets up global styles and metadata. Authentication is handled by a login page that uses Supabase Auth; once signed in, navigation flows into the staff group where StaffShell resolves the current session and staff scope before rendering protected content.

```mermaid
graph TB
Root["Root Layout<br/>app/layout.jsx"]
StaffGroup["Staff Group Layout<br/>app/(staff)/layout.js"]
Shell["StaffShell Provider<br/>src/components/StaffShell.jsx"]
Login["Login Page<br/>src/components/StaffLogin.jsx"]
Home["Staff Home<br/>src/pages_components/StaffHome.jsx"]
Students["Students Page<br/>src/pages_components/StaffStudents.jsx"]
Scope["Scope Utilities<br/>src/utils/scope.js"]
WriteGuard["Write Guard<br/>src/utils/writeGuard.js"]
Supabase["Supabase Client<br/>src/supabaseClient.js"]
Root --> StaffGroup
StaffGroup --> Shell
Login --> Root
Shell --> Home
Shell --> Students
Shell --> Scope
Shell --> WriteGuard
Shell --> Supabase
```

**Diagram sources**
- [layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffLogin.jsx:1-96](file://src/components/StaffLogin.jsx#L1-L96)
- [StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

## Core Components
- StaffShell: Central authentication hub and context provider. It checks the active session, resolves staff scope, handles account states (blocked/suspended), installs write guards, and exposes a unified context value including sign-out and reload helpers.
- StaffContext and useStaff: A React context and hook that provide read-only access to the resolved staff scope and actions like signOut and reload throughout the staff portal.
- Scope utilities: Fetch staff assignments for the current academic session, compute derived permissions, and enforce defensive write guards across tables.
- Write guard: Patches Supabase client methods to block out-of-scope writes at the client layer and surface meaningful errors.
- Supabase client: Configured client used for auth and data operations.
- Login: Email/password sign-in flow that triggers session establishment and subsequent redirection into the staff shell.

Key responsibilities:
- Session lifecycle: check, subscribe to changes, handle sign-in/sign-out events.
- Scope resolution: fetch staff record and assignments, derive permissions, set active scope for write guard.
- UI state machine: checking → ready/blocked/suspended/error/signedout.
- Global context: expose staff profile, session, permissions, and actions to all child components.

**Section sources**
- [StaffShell.jsx:34-120](file://src/components/StaffShell.jsx#L34-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:12-49](file://src/utils/writeGuard.js#L12-L49)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)

## Architecture Overview
The staff portal follows a clear separation of concerns:
- Authentication and session persistence are delegated to Supabase Auth.
- StaffShell orchestrates session checks, scope resolution, and global context provision.
- Child pages consume StaffContext to render scoped UI and perform guarded writes.
- WriteGuard ensures that any attempt to modify data outside the staff member’s assignment scope is rejected early.

```mermaid
sequenceDiagram
participant User as "User"
participant Login as "StaffLogin"
participant Auth as "Supabase Auth"
participant Shell as "StaffShell"
participant Scope as "Scope Utils"
participant Guard as "Write Guard"
participant Pages as "Child Pages"
User->>Login : Enter email/password
Login->>Auth : signInWithPassword()
Auth-->>Login : Session established
Login-->>User : Redirect to /home
User->>Shell : Navigate to staff route
Shell->>Auth : getSession()
Auth-->>Shell : Session or null
alt No session
Shell-->>User : Redirect to /login
else Has session
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : { staff, assignments, permissions }
Shell->>Guard : setActiveScope(scope), installWriteGuard()
Shell-->>Pages : Provide StaffContext value
Pages->>Guard : supabase.from(...).insert/update/upsert()
Guard-->>Pages : Allow or block based on scope
end
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### StaffShell: Authentication Hub and Context Provider
StaffShell performs:
- Initial session check and redirect if unauthenticated.
- Staff scope resolution from email, including current academic session filtering.
- Handling of special account states: blocked (sign out and show message), suspended (read-only messaging), general staff mode (limited features).
- Installation of write guard and setting active scope for client-side enforcement.
- Subscription to Supabase auth state changes to react to sign-in/sign-out events.
- Providing a context value containing staff profile, permissions, signOut, and reload functions.

```mermaid
flowchart TD
Start(["Render StaffShell"]) --> CheckSession["Check Supabase session"]
CheckSession --> |No session| RedirectLogin["Redirect to /login"]
CheckSession --> |Has session| ResolveScope["fetchStaffScope(email)"]
ResolveScope --> |No staff record| SignOutAndLogin["Sign out and redirect"]
ResolveScope --> |Blocked| ShowBlocked["Show blocked screen"]
ResolveScope --> |Suspended| ShowSuspended["Show suspended screen"]
ResolveScope --> |Active| SetScope["Set active scope + install write guard"]
SetScope --> Ready["Render shell with StaffContext.Provider"]
Ready --> SignOut["User clicks sign out"]
SignOut --> ClearScope["Clear active scope"]
ClearScope --> Logout["Sign out via Supabase"]
Logout --> RedirectLogin
```

**Diagram sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)

**Section sources**
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)
- [StaffShell.jsx:171-240](file://src/components/StaffShell.jsx#L171-L240)

### Context Provider Pattern and Usage in Child Components
- StaffContext is created and exported; useStaff hook provides convenient access.
- Child pages import StaffContext or useStaff to read staff profile, class assignments, and permission helpers.
- Example usage patterns:
  - Dashboard reads staff name, designation, session, and displays announcements relevant to assigned classes.
  - Student roster page filters students by class teacher assignments and shows only accessible classes.

```mermaid
classDiagram
class StaffShell {
+state phase
+scope
+resolve()
+signOut()
+render()
}
class StaffContext {
+value
}
class UseStaff {
+useContext(StaffContext)
}
class StaffHome {
+context scope
}
class StaffStudents {
+context scope
}
StaffShell --> StaffContext : "Provider"
UseStaff <.. StaffHome : "consumes"
UseStaff <.. StaffStudents : "consumes"
```

**Diagram sources**
- [StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [StaffHome.jsx:21-27](file://src/pages_components/StaffHome.jsx#L21-L27)
- [StaffStudents.jsx:14-22](file://src/pages_components/StaffStudents.jsx#L14-L22)

**Section sources**
- [StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [StaffHome.jsx:21-27](file://src/pages_components/StaffHome.jsx#L21-L27)
- [StaffStudents.jsx:14-22](file://src/pages_components/StaffStudents.jsx#L14-L22)

### Session Persistence and Automatic Expiration Handling
- Supabase Auth persists sessions automatically in the browser storage; StaffShell subscribes to auth state changes to respond to sign-in and sign-out events.
- If a session expires server-side or is invalidated, the next auth state change will trigger re-resolution or redirect to login.
- Blocked or suspended statuses are enforced during scope resolution; blocked accounts are signed out immediately, while suspended accounts see a restricted message.

```mermaid
sequenceDiagram
participant Auth as "Supabase Auth"
participant Shell as "StaffShell"
Auth-->>Shell : onAuthStateChange("SIGNED_OUT")
Shell-->>Shell : setState({ phase : "signedout" })
Shell-->>User : Redirect to /login
Note over Auth,Shell : On next request, getSession() returns no session
```

**Diagram sources**
- [StaffShell.jsx:102-113](file://src/components/StaffShell.jsx#L102-L113)
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)

**Section sources**
- [StaffShell.jsx:102-120](file://src/components/StaffShell.jsx#L102-L120)

### Logout Functionality and Cleanup Procedures
- The signOut function clears the active scope, signs out via Supabase, updates UI state, and redirects to login.
- Write guard active scope is cleared to prevent stale permissions after logout.
- Navigation ensures users cannot access protected routes without an active session.

```mermaid
sequenceDiagram
participant User as "User"
participant Shell as "StaffShell"
participant Guard as "Write Guard"
participant Auth as "Supabase Auth"
User->>Shell : Click "Sign out"
Shell->>Guard : setActiveScope(null)
Shell->>Auth : signOut()
Shell-->>User : Redirect to /login
```

**Diagram sources**
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)
- [writeGuard.js:15-17](file://src/utils/writeGuard.js#L15-L17)

**Section sources**
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)
- [writeGuard.js:15-17](file://src/utils/writeGuard.js#L15-L17)

### Accessing Staff Context in Child Components
- Import StaffContext or useStaff hook to read staff profile, assignments, and permission helpers.
- Example patterns:
  - Display staff name/designation/session in headers or dashboards.
  - Filter UI elements based on isGeneral, classTeacherClasses, subjectPairs, and mayTeach.
  - Use reload to refresh scope when needed (e.g., after admin updates assignments).

```mermaid
flowchart TD
Child["Child Component"] --> GetCtx["useStaff() or useContext(StaffContext)"]
GetCtx --> ReadScope["Read staff, assignments, permissions"]
ReadScope --> RenderUI["Render scoped UI"]
RenderUI --> Actions["Perform actions with write guard"]
```

**Diagram sources**
- [StaffHome.jsx:21-27](file://src/pages_components/StaffHome.jsx#L21-L27)
- [StaffStudents.jsx:14-22](file://src/pages_components/StaffStudents.jsx#L14-L22)

**Section sources**
- [StaffHome.jsx:21-27](file://src/pages_components/StaffHome.jsx#L21-L27)
- [StaffStudents.jsx:14-22](file://src/pages_components/StaffStudents.jsx#L14-L22)

### Implementing Session-Aware Components
- Always guard against missing scope: return null or loading state until scope is available.
- Use permission helpers to conditionally render features (e.g., class teacher vs subject teacher).
- For write operations, rely on the installed write guard; do not bypass it. Errors will include scope reasons.

Best practices:
- Avoid duplicating auth logic in child components; delegate to StaffShell.
- Use reload sparingly; prefer event-driven updates from auth state changes.
- Keep UI responsive by separating loading states from error states.

**Section sources**
- [StaffShell.jsx:122-170](file://src/components/StaffShell.jsx#L122-L170)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Dependency Analysis
StaffShell depends on:
- Supabase Auth for session management and persistence.
- Scope utilities to resolve staff assignments and permissions.
- Write guard to enforce client-side authorization for data mutations.
- Next.js routing for navigation and redirects.

Child components depend on:
- StaffContext for reading staff scope and actions.
- Scope utilities for normalization and permission checks.
- Supabase client for data queries and mutations (guarded by write guard).

```mermaid
graph LR
Shell["StaffShell"] --> Auth["Supabase Auth"]
Shell --> Scope["Scope Utils"]
Shell --> Guard["Write Guard"]
Pages["Child Pages"] --> Context["StaffContext"]
Pages --> Scope
Pages --> Auth
Guard --> Scope
```

**Diagram sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [StaffHome.jsx:21-27](file://src/pages_components/StaffHome.jsx#L21-L27)
- [StaffStudents.jsx:14-22](file://src/pages_components/StaffStudents.jsx#L14-L22)

**Section sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Performance Considerations
- Context stability: The context value includes stable references for signOut and reload to avoid unnecessary re-renders in deep trees.
- Memoization: Child components should memoize derived lists (e.g., filtered student rosters) to minimize recalculations.
- Network requests: Batch or debounce requests where possible; leverage Supabase query optimizations and limit result sets.
- Write guard overhead: Minimal since it patches only insert/update/upsert and runs quick checks; ensure rows passed are normalized to reduce string comparisons.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- “No staff record found”: Ensure the logged-in email matches a staff entry; otherwise, sign out and contact admin.
- Account blocked: Immediate sign out and redirect to login; inform admin to review account status.
- Account suspended: Restricted UI shown; instruct user to contact admin to restore access.
- Out-of-scope writes blocked: Review scope assignments and ensure resources target allowed classes/subjects; write guard returns detailed reasons.
- Session expired unexpectedly: Verify Supabase configuration and network connectivity; rely on auth state changes to re-resolve or redirect.

Debugging tips:
- Inspect toast messages for scope guard reasons.
- Log scope values in child components to verify permissions.
- Use browser dev tools to inspect Supabase client calls and responses.
- Confirm environment variables for Supabase URL and anon key.

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
StaffShell serves as the central authentication hub and context provider for the staff portal, ensuring secure session management, robust scope resolution, and consistent UI behavior across components. By leveraging Supabase Auth for persistence, implementing a write guard for client-side authorization, and exposing a clean context API, child components can focus on domain logic while remaining safe and efficient. Proper logout handling, cleanup procedures, and awareness of account states provide a resilient user experience. Following the recommended patterns and troubleshooting steps will help maintain performance and reliability as the application evolves.