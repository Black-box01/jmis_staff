# Authentication & Authorization System

<cite>
**Referenced Files in This Document**
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [page.jsx (login)](file://app/login/page.jsx)
- [layout.js (staff group)](file://app/(staff)/layout.js)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
- [serverAuth.js](file://src/utils/serverAuth.js)
- [route.js (staff-self API)](file://app/api/staff-self/route.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [MyClasses.jsx](file://src/pages_components/MyClasses.jsx)
</cite>

## Update Summary
**Changes Made**
- Added comprehensive documentation for server-side authentication utilities in src/utils/serverAuth.js
- Documented service-role authentication and anonymous client creation patterns
- Added new section covering secure API route implementation with staff-self endpoint
- Updated architecture diagrams to include server-side authentication flow
- Enhanced security considerations section with environment variable management

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Server-Side Authentication Utilities](#server-side-authentication-utilities)
7. [Dependency Analysis](#dependency-analysis)
8. [Performance Considerations](#performance-considerations)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)
11. [Appendices](#appendices)

## Introduction
This document explains the staff authentication and authorization system built on Supabase Auth and a custom role/scope model. It covers:
- Staff login flow using Supabase email/password
- Session management and account status handling (blocked/suspended)
- Role-based access control for class teacher vs subject teacher
- Scope resolution and permission calculation
- Write guard that protects database mutations
- Server-side authentication utilities for secure API routes
- StaffShell as the central authentication hub with context provider patterns
- Protected routes, custom permission checks, error handling, security considerations, session persistence, and logout

## Project Structure
The staff portal is organized under Next.js App Router:
- Login page at app/login/page.jsx renders StaffLogin
- All authenticated routes are grouped under app/(staff) and wrapped by StaffShell via app/(staff)/layout.js
- StaffShell provides StaffContext with user scope and sign-out
- Server-side authentication utilities in src/utils/serverAuth.js handle secure API operations
- Utilities implement scope resolution and write guards
- UI components like ScopeGate enforce client-side restrictions
- API routes use service-role authentication for privileged operations

```mermaid
graph TB
A["app/login/page.jsx"] --> B["src/components/StaffLogin.jsx"]
C["app/(staff)/layout.js"] --> D["src/components/StaffShell.jsx"]
D --> E["src/utils/scope.js"]
D --> F["src/utils/writeGuard.js"]
D --> G["src/supabaseClient.js"]
H["src/components/ScopeGate.jsx"] --> E
I["src/pages_components/MyClasses.jsx"] --> D
J["app/api/staff-self/route.js"] --> K["src/utils/serverAuth.js"]
K --> L["Service Role Client"]
K --> M["Anonymous Client"]
```

**Diagram sources**
- [page.jsx (login):1-6](file://app/login/page.jsx#L1-L6)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [layout.js (staff group):1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [route.js (staff-self API):1-79](file://app/api/staff-self/route.js#L1-L79)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)

**Section sources**
- [page.jsx (login):1-6](file://app/login/page.jsx#L1-L6)
- [layout.js (staff group):1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)

## Core Components
- StaffShell: Central hub that authenticates users, resolves their scope, enforces account status, installs write guards, and exposes a React context with permissions and utilities.
- StaffLogin: Email/password sign-in and password recovery using Supabase Auth.
- Server-side authentication utilities: Provide service-role and anonymous clients for secure API operations with bearer token validation.
- Scope utilities: Compute per-user scope based on staff assignments and current academic session; provide helpers to check permissions.
- Write guard: Intercepts Supabase insert/update/upsert calls and blocks out-of-scope writes.
- ScopeGate: Client-side UI guard that hides options outside the user's scope.

**Section sources**
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)

## Architecture Overview
The system combines Supabase Auth for identity, server-side authentication utilities for secure API operations, and a server-backed staff assignment model for authorization. The shell resolves the user's scope once per session and patches Supabase writes to enforce policies before requests leave the browser.

```mermaid
sequenceDiagram
participant U as "User"
participant L as "StaffLogin"
participant S as "Supabase Auth"
participant R as "Next Router"
participant SH as "StaffShell"
participant SC as "scope.js"
participant WG as "writeGuard.js"
participant SA as "serverAuth.js"
participant API as "API Routes"
U->>L : Enter email/password
L->>S : signInWithPassword()
S-->>L : Session or error
alt Success
L-->>R : Navigate to /home (via layout)
R->>SH : Render StaffShell
SH->>S : getSession()
SH->>SC : fetchStaffScope(email)
SC-->>SH : {staff, assignments, helpers}
SH->>WG : installWriteGuard(), setActiveScope(scope)
SH-->>U : Portal UI with scoped navigation
else Error
L-->>U : Show toast error
end
Note over API,SA : Secure API Operations
API->>SA : requireStaffCaller(request)
SA->>S : Validate bearer token
S-->>SA : User object or null
SA-->>API : Authenticated user
API->>SA : serviceClient()
SA->>S : Service role operations
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [serverAuth.js:29-38](file://src/utils/serverAuth.js#L29-L38)
- [route.js (staff-self API):11-79](file://app/api/staff-self/route.js#L11-L79)

## Detailed Component Analysis

### StaffShell: Authentication Hub and Context Provider
Responsibilities:
- Check active session via Supabase
- Resolve staff scope and handle account statuses: blocked, suspended, general staff, ready
- Install write guard and set active scope
- Provide StaffContext with scope, signOut, and reload
- Manage navigation visibility based on roles and assignments
- Handle auth state changes (sign-in/sign-out)

Key behaviors:
- On no session: redirect to login
- On missing staff record: sign out and redirect
- On blocked: sign out and show blocked screen
- On suspended: allow limited view with message
- On ready: enable full portal and patch Supabase writes

```mermaid
flowchart TD
Start(["Mount StaffShell"]) --> CheckSession["Get Supabase session"]
CheckSession --> |No session| RedirectLogin["Redirect to /login"]
CheckSession --> |Has session| FetchScope["fetchStaffScope(email)"]
FetchScope --> |No staff record| SignOut["Sign out"] --> RedirectLogin
FetchScope --> |Blocked| ShowBlocked["Show blocked screen"]
FetchScope --> |Suspended| ShowSuspended["Show suspended screen"]
FetchScope --> |Ready| InstallGuard["installWriteGuard()<br/>setActiveScope(scope)"]
InstallGuard --> Ready["Render portal UI<br/>Provide StaffContext"]
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:115-169](file://src/components/StaffShell.jsx#L115-L169)

**Section sources**
- [StaffShell.jsx:34-113](file://src/components/StaffShell.jsx#L34-L113)
- [StaffShell.jsx:115-179](file://src/components/StaffShell.jsx#L115-L179)

### StaffLogin: Supabase Email/Password Flow
- Uses supabase.auth.signInWithPassword
- Shows toast errors on failure
- Supports password reset via resetPasswordForEmail with redirect to profile
- After successful sign-in, Next routing leads to the staff layout which wraps pages with StaffShell

```mermaid
sequenceDiagram
participant U as "User"
participant L as "StaffLogin"
participant SA as "Supabase Auth"
U->>L : Submit credentials
L->>SA : signInWithPassword()
SA-->>L : {error?}
alt Error
L-->>U : Toast error
else Success
L-->>U : Redirect to staff area
end
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffLogin.jsx:35-50](file://src/components/StaffLogin.jsx#L35-L50)

**Section sources**
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [page.jsx (login):1-6](file://app/login/page.jsx#L1-L6)

### Scope Resolution and Role-Based Access Control
Scope is derived from:
- jmis_staff row for the logged-in email
- Current academic session settings
- jmis_staff_assignments filtered by session

Computed values:
- classTeacherClasses: classes where the user is class teacher
- subjectPairs: pairs of (class, subject) where the user is subject teacher
- allClasses: union of all assigned classes
- isGeneral: true when no assignments exist
- Helpers: isClassTeacherOf, subjectsOf, mayTeach

Permissions:
- Class teacher: full access to students, attendance, results, notes, assignments, participation, reviews for that class across all subjects
- Subject teacher: limited to specific subject within assigned class
- General staff: restricted to profile and announcements

```mermaid
flowchart TD
A["email"] --> B["Find jmis_staff by email"]
B --> C{"Found?"}
C --> |No| N["Return null"]
C --> |Yes| D["Load current session from settings"]
D --> E["Fetch jmis_staff_assignments for staff_id"]
E --> F["Filter by current session"]
F --> G["Compute classTeacherClasses, subjectPairs, allClasses"]
G --> H["Expose helpers: isClassTeacherOf, subjectsOf, mayTeach"]
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)

### Write Guard: Protecting Database Mutations
Purpose:
- Intercept Supabase insert/update/upsert calls
- Validate payload against the active staff scope
- Block out-of-scope writes with a PostgREST-shaped error and toast notification

Behavior:
- Patched methods return a builder that, when awaited, yields an error object if blocked
- Tables like audit logs and own attendance records are exempt
- Specific tables have tailored rules:
  - Results: must belong to assigned class
  - CBT: must belong to assigned class+subject pair
  - Announcements: audience must be all_staff or one of assigned classes; created_by must match current user
  - Notes/Assignments/Lesson Plans/Scheme of Work: must target allowed class/subject
  - Participation/Reviews: must target allowed class/subject
  - Attendance: only class teachers can take attendance

```mermaid
flowchart TD
Start(["Supabase insert/update/upsert"]) --> Patch["Patched method called"]
Patch --> CheckScope{"activeScope exists?"}
CheckScope --> |No| Proceed["Proceed normally"]
CheckScope --> |Yes| Guard["guardWrite(scope, table, rows)"]
Guard --> Allowed{"Allowed?"}
Allowed --> |Yes| Proceed
Allowed --> |No| Block["Return PostgREST-like error<br/>Show toast"]
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### ScopeGate: Client-Side UI Enforcement
- Wraps verbatim-copied admin pages (e.g., Result, CbtQuestions)
- Hides select/datalist options outside the user's scope
- Observes DOM changes to keep UI consistent
- For general staff, shows a restricted message

```mermaid
sequenceDiagram
participant SG as "ScopeGate"
participant DOM as "DOM"
participant SC as "scope.js"
SG->>SC : Read allClasses, subjectPairs, classTeacherClasses
loop Observe DOM
SG->>DOM : Find selects/datalists
SG->>SG : Hide/disable out-of-scope options
end
```

**Diagram sources**
- [ScopeGate.jsx:18-67](file://src/components/ScopeGate.jsx#L18-L67)

**Section sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)

### Protected Routes and Navigation Guards
- StaffShell filters navigation items based on role requirements:
  - teaching: requires non-general staff
  - classTeacher: requires at least one class assignment
- Non-authenticated users are redirected to login
- Auth state changes trigger re-resolution or redirect

```mermaid
flowchart TD
Nav["Navigation items"] --> Filter{"Need 'teaching' or 'classTeacher'?"}
Filter --> |No| Show["Show item"]
Filter --> |Yes| CheckRole{"Check scope"}
CheckRole --> |Pass| Show
CheckRole --> |Fail| Hide["Hide item"]
```

**Diagram sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:173-179](file://src/components/StaffShell.jsx#L173-L179)

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:173-179](file://src/components/StaffShell.jsx#L173-L179)

### Custom Permission Checks
- Role helpers in authUtils.js provide reusable checks for admin, teacher, secretary, developer, and feature-specific permissions like attendance taking and management
- These can be used in new pages to gate features consistently

Examples:
- canTakeAttendance: allows admin, teacher, or developer
- canManageStaffAttendance: allows admin or developer only

**Section sources**
- [authUtils.js:15-57](file://src/utils/authUtils.js#L15-L57)

### Logout Functionality
- StaffShell.signOut clears active scope, signs out via Supabase, sets phase to signedout, and redirects to login
- Account status flows ensure blocked users are signed out immediately

**Section sources**
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)
- [StaffShell.jsx:81-89](file://src/components/StaffShell.jsx#L81-L89)

## Server-Side Authentication Utilities

### Overview
The server-side authentication utilities provide secure API route functionality through service-role authentication and bearer token validation. This enables privileged operations that require elevated permissions while maintaining security boundaries between client and server.

### Key Components

#### Anonymous Client Creation
The `anonClient()` function creates a Supabase client configured for server-side anonymous operations without session persistence or automatic token refresh. This is used for validating bearer tokens without exposing sensitive configuration.

#### Service Role Client Creation
The `serviceClient()` function creates a Supabase client with service-role privileges using the `SUPABASE_SERVICE_ROLE_KEY` environment variable. This key must be configured on the server and never exposed to the browser.

#### Staff Caller Validation
The `requireStaffCaller()` function extracts and validates bearer tokens from incoming requests, returning the authenticated user object or null if validation fails.

```mermaid
flowchart TD
Request["Incoming API Request"] --> Extract["Extract Authorization Header"]
Extract --> Token{"Bearer token present?"}
Token --> |No| Null["Return null"]
Token --> |Yes| Validate["Validate token with Supabase"]
Validate --> Valid{"Valid token?"}
Valid --> |No| Null
Valid --> |Yes| User["Return user object"]
```

**Diagram sources**
- [serverAuth.js:29-38](file://src/utils/serverAuth.js#L29-L38)

### Implementation Details

#### Environment Configuration
The utilities rely on three environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`: Public Supabase URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Public anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Secret service role key (server-only)

#### Security Model
- Service role operations run exclusively on the server
- Bearer tokens are validated using the anonymous client
- No session persistence or automatic token refresh in server clients
- Environment variables are strictly separated between public and secret keys

**Section sources**
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)

### API Route Integration Example

The staff-self API route demonstrates proper usage of server-side authentication utilities for secure self-service operations:

#### Self-Service Email Update Flow
1. **Authentication**: Validates the caller's bearer token using `requireStaffCaller()`
2. **Authorization**: Verifies the caller has an active staff profile linked to their auth account
3. **Validation**: Ensures the new email is valid and not already in use
4. **Privileged Operation**: Uses `serviceClient()` to update both Supabase Auth and staff records
5. **Security**: Maintains data integrity by updating related tables atomically

```mermaid
sequenceDiagram
participant Client as "Staff Portal"
participant API as "staff-self API"
participant SA as "serverAuth.js"
participant SUP as "Supabase"
Client->>API : PATCH /api/staff-self {newEmail}
API->>SA : requireStaffCaller(request)
SA->>SUP : Validate bearer token
SUP-->>SA : User object or null
SA-->>API : Authenticated user
API->>API : Validate email format & uniqueness
API->>SA : serviceClient()
SA->>SUP : Create service role client
API->>SUP : Update auth user + staff records
SUP-->>API : Success response
API-->>Client : {ok : true, email}
```

**Diagram sources**
- [route.js (staff-self API):11-79](file://app/api/staff-self/route.js#L11-L79)
- [serverAuth.js:13-38](file://src/utils/serverAuth.js#L13-L38)

**Section sources**
- [route.js (staff-self API):1-79](file://app/api/staff-self/route.js#L1-L79)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)

## Dependency Analysis
Key dependencies and relationships:
- StaffShell depends on Supabase client, scope resolution, and write guard installation
- Server-side authentication utilities depend on environment variables and Supabase client creation
- API routes depend on server-side authentication utilities for secure operations
- Scope utilities depend on Supabase tables for staff and assignments
- Write guard depends on scope utilities to validate payloads
- ScopeGate depends on scope data to prune UI elements
- Login page depends on Supabase Auth

```mermaid
graph LR
SL["StaffShell.jsx"] --> SC["scope.js"]
SL --> WG["writeGuard.js"]
SL --> SUP["supabaseClient.js"]
SA["serverAuth.js"] --> SUP
API["API Routes"] --> SA
SG["ScopeGate.jsx"] --> SC
W["Pages using ScopeGate"] --> SG
LG["StaffLogin.jsx"] --> SUP
```

**Diagram sources**
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [route.js (staff-self API):1-79](file://app/api/staff-self/route.js#L1-L79)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [route.js (staff-self API):1-79](file://app/api/staff-self/route.js#L1-L79)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Performance Considerations
- Scope resolution runs once per session in StaffShell; subsequent navigations reuse context
- Write guard interception avoids unnecessary network calls by blocking invalid operations early
- ScopeGate uses MutationObserver to minimize re-renders while pruning UI dynamically
- Using maybeSingle and filtering assignments by session reduces query overhead
- Server-side authentication utilities avoid session overhead by disabling persistence and auto-refresh
- Service role operations benefit from elevated permissions but should be used judiciously

## Troubleshooting Guide
Common issues and strategies:
- No staff record found: Shell signs out and redirects; verify email matches a staff record
- Blocked account: User is signed out and shown a blocked screen; contact administrator
- Suspended account: Limited view with messaging; contact administrator to restore
- Out-of-scope writes: Write guard returns a structured error with code indicating scope block; toast informs user
- General staff restrictions: ScopeGate displays restricted message; ask admin to assign classes/subjects
- Missing service role key: API routes return specific error messages when SUPABASE_SERVICE_ROLE_KEY is not configured
- Invalid bearer tokens: Server-side authentication returns null for unauthenticated requests

Error handling highlights:
- StaffLogin shows toast messages for auth errors
- StaffShell catches scope resolution failures and offers retry
- Write guard surfaces a PostgREST-like error object for consistent handling in existing flows
- Server-side authentication utilities throw descriptive errors for missing environment configuration

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [StaffShell.jsx:133-169](file://src/components/StaffShell.jsx#L133-L169)
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [serverAuth.js:19-27](file://src/utils/serverAuth.js#L19-L27)
- [route.js (staff-self API):71-78](file://app/api/staff-self/route.js#L71-L78)

## Conclusion
The staff portal implements a robust authentication and authorization system:
- Supabase Auth handles identity and sessions
- StaffShell orchestrates login, scope resolution, account status, and context provision
- Server-side authentication utilities provide secure API operations with service-role privileges
- Role-based access distinguishes class teachers and subject teachers with precise scoping
- Write guard enforces security policies at the client layer before mutations reach the server
- ScopeGate enhances UX by hiding unauthorized options
- Clear error handling and logout flows improve reliability and usability
- Environment-based security ensures separation between client and server credentials

## Appendices

### Security Considerations
- Always rely on server-side policies in addition to client-side guards; the write guard is a defense-in-depth measure
- Ensure environment variables for Supabase URL and anon key are correctly configured
- Use HTTPS and secure redirects for password reset flows
- Validate and sanitize inputs on the server side regardless of client checks
- Never expose SUPABASE_SERVICE_ROLE_KEY to the browser
- Use service-role operations judiciously and only for privileged server-side tasks
- Implement proper error handling for missing environment configuration

### Session Persistence
- Supabase maintains sessions automatically; StaffShell listens to auth state changes to react to sign-in/sign-out events
- On sign-out, active scope is cleared and user is redirected to login
- Server-side authentication utilities disable session persistence to avoid unnecessary overhead

**Section sources**
- [StaffShell.jsx:102-113](file://src/components/StaffShell.jsx#L102-L113)
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)
- [serverAuth.js:13-27](file://src/utils/serverAuth.js#L13-L27)

### Examples of Protected Routes and Custom Checks
- Navigation items use need flags to hide features not permitted for general staff or those without class assignments
- New pages should use authUtils helpers for consistent permission checks
- API routes should use server-side authentication utilities for privileged operations

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [authUtils.js:15-57](file://src/utils/authUtils.js#L15-L57)
- [route.js (staff-self API):11-79](file://app/api/staff-self/route.js#L11-L79)

### Environment Variable Configuration
Required environment variables for complete functionality:
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Public anonymous key for client operations
- `SUPABASE_SERVICE_ROLE_KEY`: Secret service role key for server operations
- `NEXT_PUBLIC_ADMIN_URL`: Admin panel URL (if applicable)
- `NEXT_PUBLIC_WEBSITE_URL`: Main website URL (if applicable)

**Section sources**
- [serverAuth.js:10-11](file://src/utils/serverAuth.js#L10-L11)
- [supabaseClient.js:4-5](file://src/supabaseClient.js#L4-L5)
- [next.config.mjs:3-8](file://next.config.mjs#L3-L8)