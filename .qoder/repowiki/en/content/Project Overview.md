# Project Overview

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [next.config.mjs](file://next.config.mjs)
- [app/layout.jsx](file://app/layout.jsx)
- [app/(staff)/layout.js](file://app/(staff)/layout.js)
- [src/supabaseClient.js](file://src/supabaseClient.js)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/components/StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [app/login/page.jsx](file://app/login/page.jsx)
- [src/utils/scope.js](file://src/utils/scope.js)
- [src/utils/writeGuard.js](file://src/utils/writeGuard.js)
- [src/components/ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [src/pages_components/StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
</cite>

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction
JMISchool Staff Portal is a staff management system for Jeshurun Montessori International School. It provides authenticated access to academic tools such as class and student management, results handling, CBT question creation, lesson plans, notes, participation tracking, reviews, announcements, messaging, and attendance. The portal enforces role-based access through scope resolution based on staff assignments and applies write guards to prevent out-of-scope data mutations.

Key goals:
- Provide a secure, session-aware staff shell with sidebar navigation and contextual actions.
- Enforce permissions via scope resolution and write guards at both UI and network layers.
- Offer core academic features tailored to class teachers and subject teachers.
- Communicate school-wide or class-specific announcements and messages.

[No sources needed since this section doesn't analyze specific files]

## Project Structure
The project uses Next.js App Router with a dedicated staff group layout that wraps all authenticated routes in the staff shell. Authentication is handled by Supabase, and environment variables are configured for Supabase URLs and keys.

Highlights:
- Root layout imports global styles and sets metadata for the portal.
- Staff group layout injects the StaffShell around all authenticated pages.
- Login page renders the StaffLogin component for email/password sign-in.
- Supabase client is initialized from environment variables.

```mermaid
graph TB
A["Root Layout<br/>app/layout.jsx"] --> B["Staff Group Layout<br/>app/(staff)/layout.js"]
B --> C["StaffShell<br/>src/components/StaffShell.jsx"]
C --> D["Pages (Dashboard, Classes, Students, etc.)"]
C --> E["Supabase Client<br/>src/supabaseClient.js"]
A --> F["Login Page<br/>app/login/page.jsx"]
F --> G["StaffLogin<br/>src/components/StaffLogin.jsx"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [src/components/StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)

## Core Components
- StaffShell: Central orchestrator for authentication state, scope resolution, navigation filtering, and context provisioning. It installs the write guard once per session and exposes staff profile and scope via context.
- StaffLogin: Email/password sign-in with password recovery flow using Supabase Auth.
- Scope utilities: fetchStaffScope computes assignment-based permissions; guardWrite enforces table-level write policies; norm helpers normalize class/subject names.
- Write guard: Patches Supabase client methods to intercept writes and block out-of-scope operations with user-friendly errors.
- ScopeGate: Hides or disables UI options outside the current staff member’s scope for verbatim-copied pages.
- Dashboard (StaffHome): Displays today’s attendance status, announcements, and quick links based on scope.

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/components/StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/components/ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)

## Architecture Overview
The portal follows a layered architecture:
- Presentation: Next.js pages and React components render scoped views and actions.
- Shell and Context: StaffShell manages auth lifecycle, resolves staff scope, and provides a unified context to all pages.
- Security: Scope resolution determines allowed classes/subjects; write guards enforce server-bound write policies; ScopeGate restricts UI choices.
- Data: Supabase client performs reads/writes against backend tables; environment configuration centralizes credentials.

```mermaid
sequenceDiagram
participant U as "User"
participant L as "Login Page"
participant SL as "StaffLogin"
participant SB as "Supabase Auth"
participant SS as "StaffShell"
participant SC as "Scope Utilities"
participant WG as "Write Guard"
participant P as "Portal Pages"
U->>L : Open /login
L->>SL : Render login form
U->>SL : Submit email/password
SL->>SB : signInWithPassword()
SB-->>SL : Session established
SL-->>U : Redirect to /home
U->>SS : Navigate to staff routes
SS->>SB : getSession()
SS->>SC : fetchStaffScope(email)
SC-->>SS : {staff, assignments, classTeacherClasses, subjectPairs, allClasses}
SS->>WG : installWriteGuard()
SS-->>P : Provide StaffContext with scope
P->>SB : Read/Write via supabase.*
WG-->>P : Block out-of-scope writes with toast
```

**Diagram sources**
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [src/components/StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Detailed Component Analysis

### StaffShell: Authentication, Scope Resolution, and Navigation
Responsibilities:
- Checks Supabase session and redirects to login if missing.
- Resolves staff record and assignments to compute scope.
- Handles blocked/suspended states and signs out when necessary.
- Installs the write guard once per session to protect writes.
- Renders sidebar filtered by teaching/class teacher roles and provides context to children.

```mermaid
flowchart TD
Start(["Mount StaffShell"]) --> CheckSession["Check Supabase session"]
CheckSession --> |No session| RedirectLogin["Redirect to /login"]
CheckSession --> |Has session| FetchScope["fetchStaffScope(email)"]
FetchScope --> Found{"Staff record found?"}
Found --> |No| SignOut["Sign out and redirect"]
Found --> |Yes| StatusCheck{"status = blocked/suspended?"}
StatusCheck --> |Blocked| ShowBlocked["Show blocked screen"]
StatusCheck --> |Suspended| ShowSuspended["Show suspended screen"]
StatusCheck --> |Active| InstallGuard["installWriteGuard() + setActiveScope()"]
InstallGuard --> Ready["Render shell + provide StaffContext"]
```

**Diagram sources**
- [src/components/StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [src/utils/scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

### StaffLogin: Sign-In and Recovery Flow
Responsibilities:
- Collects email/password and calls Supabase Auth.
- On success, relies on routing to reach the staff shell.
- Supports password reset via email with redirect back to the portal.

```mermaid
sequenceDiagram
participant U as "User"
participant SL as "StaffLogin"
participant SB as "Supabase Auth"
U->>SL : Enter email/password
SL->>SB : signInWithPassword()
SB-->>SL : Success or error
alt Success
SL-->>U : Redirect to /home (handled by router)
else Error
SL-->>U : Show toast with error message
end
```

**Diagram sources**
- [src/components/StaffLogin.jsx:21-50](file://src/components/StaffLogin.jsx#L21-L50)

**Section sources**
- [src/components/StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)

### Scope Resolution and Write Guards
Scope resolution:
- Loads staff profile and current academic session.
- Computes class teacher classes, subject pairs, and all assigned classes.
- Provides helper functions to check mayTeach and subjectsOf.

Write guards:
- Intercepts insert/update/upsert on Supabase client.
- Validates target table and payload against staff scope.
- Blocks out-of-scope writes and returns PostgREST-shaped errors with toast notifications.

```mermaid
classDiagram
class ScopeUtils {
+fetchStaffScope(email)
+guardWrite(scope, table, rows)
+normCls(v)
+normSub(v)
+signOutSupabase()
}
class WriteGuard {
+setActiveScope(scope)
+installWriteGuard()
}
class StaffShell {
+resolve()
+render()
}
StaffShell --> ScopeUtils : "uses"
StaffShell --> WriteGuard : "installs"
WriteGuard --> ScopeUtils : "calls guardWrite()"
```

**Diagram sources**
- [src/utils/scope.js:13-139](file://src/utils/scope.js#L13-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/components/StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

**Section sources**
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

### ScopeGate: UI-Level Scope Enforcement
Purpose:
- For verbatim-copied admin pages, hides or disables select options outside the current staff member’s scope.
- Works alongside network-level write guards to ensure only valid selections can be made.

Behavior:
- Observes DOM changes and prunes options based on allowed classes and subject pairs.
- Shows a restricted message for general staff without assignments.

**Section sources**
- [src/components/ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)

### Dashboard (StaffHome): Scope-Aware Summary
Features:
- Shows today’s gate attendance status for the signed-in staff.
- Lists recent announcements targeted to all staff or the staff’s classes.
- Provides quick links to modules available based on scope.

Data flow:
- Reads staff attendance and announcements from Supabase.
- Uses StaffContext to determine scope and tailor content.

**Section sources**
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)

## Dependency Analysis
Technology stack and configuration:
- Next.js 16.1.0 and React 19.2.3 power the frontend framework and runtime.
- Supabase JS client handles authentication and database interactions.
- Bootstrap and React Bootstrap provide UI styling and components.
- Additional libraries include Chart.js for charts, html5-qrcode for QR scanning, react-icons for icons, react-toastify for notifications, and xlsx for spreadsheet support.
- Environment variables expose Supabase URL and anon key, plus admin and website URLs.

```mermaid
graph LR
A["Next.js 16.1.0"] --> B["React 19.2.3"]
B --> C["Bootstrap / React Bootstrap"]
B --> D["Supabase Client"]
B --> E["Chart.js / react-chartjs-2"]
B --> F["react-toastify"]
B --> G["html5-qrcode"]
B --> H["xlsx"]
I["Environment Config<br/>next.config.mjs"] --> D
```

**Diagram sources**
- [package.json:11-25](file://package.json#L11-L25)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)

## Performance Considerations
- Scope resolution runs once in the staff shell and is cached in context to avoid repeated network calls.
- Write guard installation occurs once per session to minimize overhead while protecting all subsequent writes.
- Dashboard aggregates multiple queries concurrently using Promise.all to reduce load time.
- UI pruning via MutationObserver ensures minimal re-renders when adjusting select options.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Occurs when the logged-in email does not match any staff entry. The shell signs out and prompts to use the Admin Dashboard or contact the school office.
- Account blocked or suspended: The shell displays appropriate screens and prevents portal usage until resolved by administration.
- Out-of-scope writes: The write guard blocks attempts to modify records outside the staff member’s assigned classes/subjects and shows a toast explaining the restriction.
- Login failures: Invalid credentials trigger an error toast; password recovery sends a reset link and directs users to update their password on the Profile page.

Operational tips:
- Ensure environment variables are set correctly for Supabase URL and anon key.
- Verify staff assignments exist for the current academic session to unlock teaching features.
- Use the dashboard to confirm today’s attendance and latest announcements.

**Section sources**
- [src/components/StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [src/components/StaffShell.jsx:142-169](file://src/components/StaffShell.jsx#L142-L169)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [src/components/StaffLogin.jsx:21-50](file://src/components/StaffLogin.jsx#L21-L50)

## Conclusion
The JMISchool Staff Portal delivers a secure, scope-driven experience for staff members at Jeshurun Montessori International School. With Next.js and React powering the interface, Supabase providing authentication and data services, and robust scope resolution plus write guards enforcing role-based access, the portal supports essential academic workflows including class and student management, results, CBT questions, lesson plans, notes, participation, reviews, announcements, messaging, and attendance. The staff shell centralizes authentication and permission logic, while UI-level guards enhance usability by preventing invalid selections. This design balances accessibility for newcomers with strong technical controls for experienced developers.

[No sources needed since this section summarizes without analyzing specific files]