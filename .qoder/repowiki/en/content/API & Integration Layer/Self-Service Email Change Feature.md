# Self-Service Email Change Feature

<cite>
**Referenced Files in This Document**
- [route.js](file://app/api/staff-self/route.js)
- [StaffProfile.jsx](file://src/pages_components/StaffProfile.jsx)
- [serverAuth.js](file://src/utils/serverAuth.js)
- [auditLog.js](file://src/api/auditLog.js)
- [page.jsx](file://app/(staff)/profile/page.jsx)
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
This document explains the self-service email change feature for staff users. It allows a signed-in staff member to replace their provisional, admin-created login email with their personal email from the Staff Profile page. The implementation uses:
- A client-side profile form that validates input and calls a Next.js API route.
- A server-only API route that verifies identity, enforces business rules, updates authentication and database records, and returns user-friendly results.
- Audit logging to record successful changes without blocking the user flow.

The design keeps sensitive operations server-side while preserving sign-in continuity by allowing full-name sign-in even if the email is mistyped.

## Project Structure
The feature spans three layers:
- UI layer: Staff Profile page renders the “Change sign-in email” form.
- API layer: `/api/staff-self` handles PATCH requests to update the logged-in staff member’s login email.
- Security and data layer: Server helpers validate the caller and use a service-role Supabase client to perform privileged updates.

```mermaid
graph TB
subgraph "Client"
SP["StaffProfile.jsx<br/>Email form + validation"]
end
subgraph "Next.js App Router"
R["route.js<br/>PATCH /api/staff-self"]
end
subgraph "Security & Data"
SA["serverAuth.js<br/>requireStaffCaller()"]
AL["auditLog.js<br/>logAction()"]
DB["Supabase<br/>jmis_staff<br/>auth.users<br/>jmis_teacherauth"]
end
SP --> |"fetch('/api/staff-self', {Authorization})"| R
R --> SA
R --> DB
SP --> AL
```

**Diagram sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [route.js:11-70](file://app/api/staff-self/route.js#L11-L70)
- [serverAuth.js:31-38](file://src/utils/serverAuth.js#L31-L38)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/profile/page.jsx#L1-L7)
- [StaffProfile.jsx:1-197](file://src/pages_components/StaffProfile.jsx#L1-L197)
- [route.js:1-79](file://app/api/staff-self/route.js#L1-L79)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

## Core Components
- Staff Profile UI component: Provides the email change form, performs client-side validation, attaches the current session token, and logs the action on success.
- API route: Validates the request, resolves the authenticated staff caller, checks account status, prevents duplicates, updates authentication and related tables, and returns consistent JSON responses.
- Server auth helper: Extracts and verifies the bearer token and creates a service-role Supabase client for privileged operations.
- Audit logger: Records actions asynchronously without failing the main flow.

Key responsibilities:
- Client-side validation ensures only well-formed, matching emails are submitted.
- Server-side validation and authorization protect against unauthorized or unsafe changes.
- Database synchronization keeps the staff profile and teacher access table aligned with the new login email.
- Audit trail captures the event for compliance and troubleshooting.

**Section sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [route.js:11-70](file://app/api/staff-self/route.js#L11-L70)
- [serverAuth.js:19-38](file://src/utils/serverAuth.js#L19-L38)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Architecture Overview
The end-to-end flow for changing a staff login email is as follows:

```mermaid
sequenceDiagram
participant User as "Staff User"
participant UI as "StaffProfile.jsx"
participant API as "route.js"
participant Auth as "serverAuth.js"
participant DB as "Supabase"
participant Audit as "auditLog.js"
User->>UI : Enter new email + confirm
UI->>UI : Validate format + match
UI->>API : PATCH /api/staff-self {newEmail}<br/>Authorization : Bearer <token>
API->>Auth : requireStaffCaller(request)
Auth-->>API : User object or null
API->>DB : Find staff profile by auth_user_id or email
DB-->>API : Staff record (id, email, status)
API->>DB : Check uniqueness of new email
DB-->>API : Clash or none
API->>DB : Update auth.user email
DB-->>API : Success or error
API->>DB : Update jmis_staff.email
API->>DB : Update jmis_teacherauth.email (best-effort)
API-->>UI : {ok, email} or {error}
UI->>Audit : logAction({action : "staff_email_change", ...})
UI-->>User : Success toast or error message
```

**Diagram sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [route.js:11-70](file://app/api/staff-self/route.js#L11-L70)
- [serverAuth.js:31-38](file://src/utils/serverAuth.js#L31-L38)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Staff Profile UI: Email Change Form
Responsibilities:
- Collects two email inputs and validates them client-side.
- Retrieves the current session token and sends it in the Authorization header.
- Calls the API endpoint and handles success/failure states.
- Logs the action and refreshes context after success.

Validation and UX:
- Rejects invalid email formats.
- Requires both fields to match.
- Disables the submit button while busy or when inputs are empty.
- Shows contextual messages for unchanged or updated emails.

Error handling:
- Catches network or response errors and displays user-friendly messages.
- Ensures loading state is cleared in all paths.

Audit logging:
- On success, logs an audit entry with the new email and previous email snapshot.

```mermaid
flowchart TD
Start(["Submit 'Update login email'"]) --> Validate["Validate email format<br/>and confirmation match"]
Validate --> Valid{"Valid?"}
Valid --> |No| ShowWarn["Show warning/error toast"]
Valid --> |Yes| GetSession["Get current session token"]
GetSession --> CallAPI["POST PATCH /api/staff-self<br/>with Authorization header"]
CallAPI --> RespOK{"Response OK?"}
RespOK --> |No| ShowError["Show error toast"]
RespOK --> |Yes| LogAction["logAction('staff_email_change')"]
LogAction --> ResetForm["Reset email form"]
ResetForm --> ToastSuccess["Show success toast"]
ToastSuccess --> Reload["Reload staff context"]
Reload --> End(["Done"])
ShowWarn --> End
ShowError --> End
```

**Diagram sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

**Section sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [StaffProfile.jsx:127-147](file://src/pages_components/StaffProfile.jsx#L127-L147)

### API Route: PATCH /api/staff-self
Responsibilities:
- Enforce authentication using the bearer token.
- Parse and validate the new email.
- Resolve the caller’s staff profile safely.
- Prevent duplicate emails across staff accounts.
- Update authentication and related tables atomically where possible.
- Return consistent JSON responses with appropriate HTTP status codes.

Processing logic:
- Identity check: Returns 401 if no valid caller is resolved.
- Input validation: Returns 400 for malformed emails.
- Profile resolution: Uses either `auth_user_id` or legacy email match; returns 403 if not found or inactive.
- No-op detection: Returns early with `unchanged: true` if the email is already the same.
- Uniqueness check: Returns 409 if another staff account uses the email.
- Authentication update: Updates the auth user; maps provider-specific errors to user-friendly messages and status codes.
- Data sync: Updates `jmis_staff` and attempts to update `jmis_teacherauth`.
- Error handling: Centralized catch block distinguishes configuration issues (service role key missing) from generic failures.

```mermaid
flowchart TD
Entry(["PATCH /api/staff-self"]) --> Caller["requireStaffCaller()"]
Caller --> HasCaller{"Caller resolved?"}
HasCaller --> |No| E401["401 Sign-in required"]
HasCaller --> |Yes| Parse["Parse body + normalize email"]
Parse --> ValidEmail{"Valid email?"}
ValidEmail --> |No| E400["400 Invalid email"]
ValidEmail --> |Yes| FindStaff["Find staff by auth_user_id or email"]
FindStaff --> Found{"Found + active?"}
Found --> |No| E403["403 Not linked or inactive"]
Found --> |Yes| Same{"Same email?"}
Same --> |Yes| E200Unchanged["200 ok + unchanged"]
Same --> |No| CheckClash["Check duplicate email"]
CheckClash --> Clash{"Duplicate found?"}
Clash --> |Yes| E409["409 Email already used"]
Clash --> |No| UpdateAuth["Update auth.user email"]
UpdateAuth --> AuthOk{"Auth update success?"}
AuthOk --> |No| MapAuthErr["Map error to 409/500"]
AuthOk --> |Yes| SyncDB["Update jmis_staff + jmis_teacherauth"]
SyncDB --> E200["200 ok + email"]
E401 --> Exit(["Exit"])
E400 --> Exit
E403 --> Exit
E200Unchanged --> Exit
E409 --> Exit
MapAuthErr --> Exit
E200 --> Exit
```

**Diagram sources**
- [route.js:11-70](file://app/api/staff-self/route.js#L11-L70)
- [serverAuth.js:31-38](file://src/utils/serverAuth.js#L31-L38)

**Section sources**
- [route.js:11-70](file://app/api/staff-self/route.js#L11-L70)

### Server Auth Helper
Responsibilities:
- Provide a service-role Supabase client for privileged operations.
- Decode and verify the bearer token to resolve the signed-in user.

Behavior:
- `serviceClient()` throws if the service role key is missing, which the API route surfaces as a clear configuration error.
- `requireStaffCaller()` returns null if the token is absent or invalid, causing the API route to respond with 401.

**Section sources**
- [serverAuth.js:19-38](file://src/utils/serverAuth.js#L19-L38)

### Audit Logger
Responsibilities:
- Record staff actions asynchronously without blocking the primary flow.
- Exclude developer test accounts intentionally.

Usage in this feature:
- After a successful email change, the UI logs an audit entry with the new email and previous email snapshot.

**Section sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Dependency Analysis
The feature has clear separation between client and server concerns:

- Client dependencies:
  - Supabase client for session retrieval.
  - React state and UI components.
  - Audit logger for fire-and-forget tracking.

- Server dependencies:
  - Supabase service-role client for privileged writes.
  - Supabase auth admin API to update the user’s email.
  - Database tables: `jmis_staff`, `jmis_teacherauth`, and optionally `auth.users`.

Coupling:
- The API route depends on `serverAuth.js` for identity verification and privilege escalation.
- The UI depends on the API contract for success/error payloads and status codes.
- Audit logging is decoupled and non-blocking.

Potential circular dependencies:
- None observed within this feature.

External integration points:
- Supabase Auth Admin API for updating user email.
- Supabase Database for staff and teacher-auth records.

```mermaid
graph LR
UI["StaffProfile.jsx"] --> API["route.js"]
API --> AUTH["serverAuth.js"]
API --> DB["Supabase DB"]
API --> AUTHZ["Supabase Auth Admin"]
UI --> AUDIT["auditLog.js"]
```

**Diagram sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [route.js:1-79](file://app/api/staff-self/route.js#L1-L79)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

**Section sources**
- [StaffProfile.jsx:49-72](file://src/pages_components/StaffProfile.jsx#L49-L72)
- [route.js:1-79](file://app/api/staff-self/route.js#L1-L79)
- [serverAuth.js:1-39](file://src/utils/serverAuth.js#L1-L39)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

## Performance Considerations
- Client-side validation reduces unnecessary network calls.
- The API performs minimal database queries: one lookup, one uniqueness check, one auth update, and two best-effort DB updates.
- Audit logging is asynchronous and does not impact response time.
- The route avoids heavy computations and returns early on validation failures.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- Missing service role key:
  - Symptom: Generic failure indicating missing service role configuration.
  - Cause: `SUPABASE_SERVICE_ROLE_KEY` not set on the server.
  - Resolution: Configure the environment variable and redeploy.

- Sign-in required:
  - Symptom: 401 response.
  - Cause: Missing or invalid Authorization header.
  - Resolution: Ensure the client includes the current session token in the Authorization header.

- Invalid email:
  - Symptom: 400 response.
  - Cause: Malformed email format.
  - Resolution: Correct the email format and retry.

- No staff record linked:
  - Symptom: 403 response.
  - Cause: The authenticated user is not linked to a staff profile.
  - Resolution: Link the user to a staff profile or contact an administrator.

- Account not active:
  - Symptom: 403 response.
  - Cause: Staff profile status is not active.
  - Resolution: Contact an administrator to activate the account.

- Duplicate email:
  - Symptom: 409 response.
  - Cause: Another staff account already uses the email.
  - Resolution: Use a different email address.

- Auth update failed:
  - Symptom: 409 or 500 response depending on error type.
  - Cause: Provider-specific conflict or internal error.
  - Resolution: Inspect the error message; if taken, choose another email; otherwise investigate backend configuration.

- Audit logging failures:
  - Symptom: Console warnings about audit insertions.
  - Impact: Non-blocking; does not prevent email change.
  - Resolution: Investigate audit table permissions or connectivity if needed.

**Section sources**
- [route.js:11-79](file://app/api/staff-self/route.js#L11-L79)
- [serverAuth.js:19-38](file://src/utils/serverAuth.js#L19-L38)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Conclusion
The self-service email change feature provides a secure, user-friendly way for staff members to update their login email. It combines robust client-side validation with strict server-side authorization and data integrity checks. The design preserves sign-in continuity, maintains auditability, and offers clear error messaging to guide users and administrators.

[No sources needed since this section summarizes without analyzing specific files]