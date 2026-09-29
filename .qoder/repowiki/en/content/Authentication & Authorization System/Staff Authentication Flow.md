# Staff Authentication Flow

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/login/page.jsx)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [supabaseClient.js](file://src/supabaseClient.js)
- [layout.js](file://app/(staff)/layout.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
- [scope.js](file://src/utils/scope.js)
- [page.jsx](file://app/page.jsx)
</cite>

## Update Summary
**Changes Made**
- Updated StaffLogin component documentation to reflect dual authentication support (email and full name)
- Added documentation for automatic name-to-email resolution functionality
- Enhanced error handling documentation with new validation scenarios
- Updated user experience improvements including password visibility toggle
- Added documentation for name normalization and duplicate detection
- Updated sequence diagrams to reflect the enhanced authentication flow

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
This document explains the staff authentication flow for the JMIS School Staff Portal. It covers how users sign in using either their email address or full name with Supabase authentication, including automatic name-to-email resolution, session creation, and comprehensive error handling. The system supports flexible login credentials while maintaining security through proper validation and account status enforcement. It also documents the enhanced StaffLogin component's form validation, improved user feedback mechanisms, and integration with the Supabase auth client, as well as redirect logic that routes authenticated users to the dashboard and unauthenticated users to the login page.

## Project Structure
The authentication flow spans a focused set of files that handle both email and name-based authentication:
- The login route renders the enhanced StaffLogin component.
- StaffLogin handles dual authentication (email/name + password) with automatic name resolution.
- The root page redirects based on current session state.
- The staff shell validates scope and enforces account status.

```mermaid
graph TB
A["app/login/page.jsx"] --> B["src/components/StaffLogin.jsx"]
B --> C["src/supabaseClient.js"]
A --> D["app/page.jsx"]
D --> E["src/components/StaffShell.jsx"]
E --> F["app/(staff)/layout.js"]
E --> G["src/utils/scope.js"]
```

**Diagram sources**
- [page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [StaffLogin.jsx:1-155](file://src/components/StaffLogin.jsx#L1-L155)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)

**Section sources**
- [page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)

## Core Components
- **StaffLogin**: Enhanced client-side form handling supporting both email and full name authentication with automatic name-to-email resolution, password visibility toggle, and comprehensive error handling. Uses Supabase auth methods and displays toast notifications for success and error states.
- **supabaseClient**: Initializes the Supabase client with environment variables.
- **Root page**: Redirects to /home if a session exists, otherwise to /login.
- **StaffShell**: Validates staff scope, enforces blocked/suspended statuses, and manages sign-out and navigation.

Key responsibilities:
- Dual input validation via HTML attributes and required fields supporting both email and full name formats.
- Automatic name normalization and email resolution before authentication.
- Calling Supabase signInWithPassword with resolved email addresses.
- Persisting session via Supabase client and Next.js routing.
- Enforcing business rules for staff access (blocked/suspended).

**Section sources**
- [StaffLogin.jsx:1-155](file://src/components/StaffLogin.jsx#L1-L155)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)

## Architecture Overview
The enhanced authentication architecture combines client-side React components with Supabase Auth, automatic name resolution, and Next.js routing:

```mermaid
sequenceDiagram
participant U as "User"
participant L as "StaffLogin.jsx"
participant N as "Name Resolver"
participant S as "Supabase Client"
participant R as "Next Router"
participant SH as "StaffShell.jsx"
U->>L : Enter email/full name/password and submit
alt Email format detected
L->>S : signInWithPassword(email, password)
else Full name format detected
L->>N : resolveNameToEmail(full_name)
N->>S : Query jmis_staff table by name
S-->>N : Return matching email(s)
N-->>L : Return resolved email
L->>S : signInWithPassword(resolved_email, password)
end
alt Success
S-->>L : Session created
L-->>R : No explicit redirect; layout triggers navigation
R->>SH : Render staff shell
SH->>S : getSession()
SH->>SH : Resolve staff scope and status
SH-->>U : Dashboard or status screen
else Error
S-->>L : Error object
L-->>U : Show toast error
end
```

**Diagram sources**
- [StaffLogin.jsx:29-57](file://src/components/StaffLogin.jsx#L29-L57)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

## Detailed Component Analysis

### StaffLogin Component
Responsibilities:
- Collects email or full name and password from the user.
- Implements automatic name-to-email resolution for full name inputs.
- Submits credentials to Supabase via signInWithPassword.
- Provides password visibility toggle for enhanced user experience.
- Handles password recovery by sending a reset link to the registered email.
- Provides user feedback through toast notifications and disabled button states during network requests.

Enhanced Form Validation:
- Uses HTML5 validation with required attributes on inputs.
- Supports both email format detection and full name input.
- Prevents default form submission behavior before calling Supabase.
- Includes comprehensive error handling for various authentication scenarios.

Automatic Name Resolution:
- Normalizes names by removing titles (Mr., Mrs., Dr., etc.) and standardizing formatting.
- Queries the jmis_staff database table to find matching staff members.
- Handles edge cases like multiple matches or no matches gracefully.
- Returns appropriate error messages for ambiguous or invalid name inputs.

Error Handling:
- Catches errors from Supabase calls and shows user-friendly messages via toast.
- Handles specific scenarios: invalid credentials, network errors, name resolution failures, duplicate name matches.
- Ensures busy state is cleared even when errors occur.

Session Creation and Redirection:
- On successful sign-in, Supabase creates a session. The app relies on the root page and staff shell to handle subsequent navigation to the dashboard.

Recovery Flow:
- Sends a password reset email with a redirect target to the profile page within the portal.

Security considerations:
- Credentials are sent directly to Supabase over HTTPS.
- No custom credential storage in local state beyond transient UI state.
- Name resolution queries are case-insensitive and properly sanitized.

**Section sources**
- [StaffLogin.jsx:11-15](file://src/components/StaffLogin.jsx#L11-L15)
- [StaffLogin.jsx:24-41](file://src/components/StaffLogin.jsx#L24-L41)
- [StaffLogin.jsx:43-57](file://src/components/StaffLogin.jsx#L43-L57)
- [StaffLogin.jsx:59-74](file://src/components/StaffLogin.jsx#L59-L74)
- [StaffLogin.jsx:76-155](file://src/components/StaffLogin.jsx#L76-L155)

#### Sequence Diagram: Enhanced Login Flow
```mermaid
sequenceDiagram
participant User as "User"
participant Form as "StaffLogin.jsx"
participant Resolver as "Name Resolver"
participant SB as "Supabase Auth"
participant Root as "Root Page"
participant Shell as "StaffShell.jsx"
User->>Form : Submit email/full name/password
alt Email format detected
Form->>SB : signInWithPassword({email,password})
else Full name format detected
Form->>Resolver : resolveNameToEmail(full_name)
Resolver->>SB : Query jmis_staff by name
SB-->>Resolver : Return matching emails
Resolver-->>Form : Return resolved email
Form->>SB : signInWithPassword({resolved_email,password})
end
alt Valid credentials
SB-->>Form : {session}
Form-->>Root : No direct redirect
Root->>Root : Check session
Root->>Shell : Navigate to /home
Shell->>SB : getSession()
Shell->>Shell : Fetch staff scope and validate status
Shell-->>User : Dashboard or status screen
else Invalid credentials
SB-->>Form : {error}
Form-->>User : Toast error message
else Name resolution failed
Form-->>User : Toast error message
end
```

**Diagram sources**
- [StaffLogin.jsx:29-57](file://src/components/StaffLogin.jsx#L29-L57)
- [page.jsx:11-15](file://app/page.jsx#L11-L15)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

### Supabase Client Integration
- Creates a Supabase client using environment variables for URL and anon key.
- Exports a single instance used across components for consistent configuration.

Best practices:
- Keep environment variables secure and never commit secrets.
- Use the same client instance globally to share session state.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Root Page Redirection
- Checks for an existing session and redirects accordingly:
  - If a session exists, navigate to /home.
  - Otherwise, navigate to /login.

This ensures users always land on the correct page based on authentication state.

**Section sources**
- [page.jsx:11-15](file://app/page.jsx#L11-L15)

### Staff Shell: Scope Resolution and Account Status
After authentication, the staff shell:
- Retrieves the current session and email.
- Resolves staff scope and enforces business rules:
  - If no staff record exists, signs out and redirects to login.
  - If status is blocked, signs out and shows a blocked screen.
  - If status is suspended, shows a suspended screen without full access.
- Subscribes to auth state changes to react to sign-in/sign-out events.
- Provides sign-out functionality and navigates back to login.

Account status validation:
- Blocked accounts are signed out immediately and prevented from accessing features.
- Suspended accounts see a limited screen indicating temporary suspension.

Redirect logic:
- Signed-out or blocked users are redirected to /login.
- Suspended users remain on a dedicated screen until they sign out.

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)
- [StaffShell.jsx:122-169](file://src/components/StaffShell.jsx#L122-L169)

### Role Utilities (Optional Enhancement)
The role utilities provide helpers for fetching roles and checking permissions. While not directly invoked by the login flow, they can be used to extend access control checks post-authentication.

Use cases:
- Determine admin, teacher, secretary, or developer roles.
- Gate specific features based on role membership.

**Section sources**
- [authUtils.js:15-57](file://src/utils/authUtils.js#L15-L57)

### Staff Scope Management
The scope management system provides comprehensive access control based on staff assignments and departmental roles:

Key features:
- Resolves staff records by auth_user_id first, then falls back to email lookup.
- Filters assignments based on current academic session.
- Determines teaching privileges and class access permissions.
- Handles different staff types (academic vs non-academic).

Access control logic:
- Class teachers get full access to their assigned classes.
- Subject teachers get access only to specific subjects in assigned classes.
- General staff have limited access to profile and announcements only.
- Non-academic staff cannot access academic features.

**Section sources**
- [scope.js:13-85](file://src/utils/scope.js#L13-L85)
- [scope.js:99-156](file://src/utils/scope.js#L99-L156)

## Dependency Analysis
The enhanced authentication flow depends on these relationships:

```mermaid
graph LR
SL["StaffLogin.jsx"] --> SC["supabaseClient.js"]
SL --> RT["Next Router (via form actions)"]
RP["Root Page (app/page.jsx)"] --> SC
RP --> SS["StaffShell.jsx"]
SS --> SC
SS --> SU["Scope Utils (scope.js)"]
SS --> RU["Role Utils (authUtils.js)"]
```

**Diagram sources**
- [StaffLogin.jsx:1-155](file://src/components/StaffLogin.jsx#L1-L155)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

**Section sources**
- [StaffLogin.jsx:1-155](file://src/components/StaffLogin.jsx#L1-L155)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

## Performance Considerations
- Minimize re-renders: The login form uses minimal state and avoids unnecessary updates.
- Debounce or throttle operations only if needed; currently, network calls are straightforward.
- Avoid redundant auth checks: The root page and staff shell coordinate to prevent duplicate session checks.
- Use environment variables for configuration to avoid runtime overhead.
- Name resolution queries are optimized with ilike matching and limit results to prevent performance issues.

## Troubleshooting Guide
Common issues and resolutions:
- Invalid credentials:
  - Symptom: Toast error displayed; busy state resets.
  - Action: Verify email and password; ensure account exists and is active.
- Network errors:
  - Symptom: Toast error with message from Supabase.
  - Action: Check internet connectivity and Supabase service status.
- Name resolution failures:
  - Symptom: Error message indicating no staff account found or multiple matches.
  - Action: Try signing in with email instead, or contact administrator to verify staff records.
- Duplicate name conflicts:
  - Symptom: Error message stating several staff share that name.
  - Action: Sign in with email address instead of full name.
- Blocked or suspended accounts:
  - Symptom: Redirected to login (blocked) or shown a suspended screen (suspended).
  - Action: Contact school administrator to restore access or adjust status.
- Password recovery failures:
  - Symptom: Toast error when sending reset link.
  - Action: Confirm registered email; check spam folder; retry later.

Operational tips:
- Ensure environment variables for Supabase URL and anon key are correctly set.
- Confirm that staff records exist for logged-in emails to avoid "no staff record" errors.
- Verify that staff names in the database match expected formats for reliable name resolution.

**Section sources**
- [StaffLogin.jsx:29-57](file://src/components/StaffLogin.jsx#L29-L57)
- [StaffLogin.jsx:59-74](file://src/components/StaffLogin.jsx#L59-L74)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:142-169](file://src/components/StaffShell.jsx#L142-L169)

## Conclusion
The enhanced staff authentication flow integrates flexible email and full name authentication with Supabase, robust error handling, and clear user feedback. The StaffLogin component now supports dual authentication modes with automatic name-to-email resolution, providing a more intuitive user experience while maintaining security. The root page and staff shell manage session-based navigation and enforce account status policies. This design ensures that only authorized staff members access the portal with convenient login options, and that blocked or suspended accounts are appropriately restricted.

## Appendices

### Security Best Practices
- Use HTTPS for all communications with Supabase.
- Store only non-sensitive UI state in component state; do not persist credentials locally.
- Validate server-side where possible; rely on Supabase Row Level Security for data protection.
- Rotate and secure environment variables for Supabase URL and anon key.
- Implement rate limiting and CAPTCHA at the API layer if necessary to mitigate brute-force attempts.
- Sanitize and normalize user inputs to prevent SQL injection and other attacks.

### Custom Authentication Handlers
While the current implementation uses Supabase's built-in signInWithPassword with enhanced name resolution, you can extend the flow by:
- Adding multi-factor authentication prompts before granting access.
- Integrating third-party identity providers via Supabase providers.
- Logging authentication events for audit purposes.
- Implementing additional name validation rules or custom name-to-email mapping logic.

### Name Resolution Algorithm
The automatic name-to-email resolution follows this process:
1. Normalize the input by removing titles and standardizing whitespace.
2. Query the jmis_staff table using case-insensitive matching.
3. Handle edge cases: no matches, single match, or multiple matches.
4. Return the resolved email or appropriate error message.

This algorithm supports various name formats including "Ms. Nakie Doris", "ms nakie doris", and "NAKIE DORIS", all resolving to the stored name "Nakie Doris".

**Section sources**
- [StaffLogin.jsx:24-41](file://src/components/StaffLogin.jsx#L24-L41)