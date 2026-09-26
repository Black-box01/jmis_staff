# Staff Authentication Flow

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/login/page.jsx)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [supabaseClient.js](file://src/supabaseClient.js)
- [layout.js](file://app/(staff)/layout.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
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
10. [Appendices](#appendices)

## Introduction
This document explains the staff authentication flow for the JMIS School Staff Portal. It covers how users sign in with email and password using Supabase, how sessions are created and persisted, how errors are handled and surfaced to users, and how account status (blocked or suspended) is enforced after login. It also documents the StaffLogin component’s form validation, user feedback, and integration with the Supabase auth client, as well as redirect logic that routes authenticated users to the dashboard and unauthenticated users to the login page.

## Project Structure
The authentication flow spans a small set of focused files:
- The login route renders the StaffLogin component.
- StaffLogin calls Supabase to authenticate and handles recovery flows.
- The root page redirects based on current session state.
- The staff shell validates scope and enforces account status.

```mermaid
graph TB
A["app/login/page.jsx"] --> B["src/components/StaffLogin.jsx"]
B --> C["src/supabaseClient.js"]
A --> D["app/page.jsx"]
D --> E["src/components/StaffShell.jsx"]
E --> F["app/(staff)/layout.js"]
```

**Diagram sources**
- [page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

**Section sources**
- [page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)

## Core Components
- StaffLogin: Client-side form handling for email/password sign-in and password recovery. Uses Supabase auth methods and displays toast notifications for success and error states.
- supabaseClient: Initializes the Supabase client with environment variables.
- Root page: Redirects to /home if a session exists, otherwise to /login.
- StaffShell: Validates staff scope, enforces blocked/suspended statuses, and manages sign-out and navigation.

Key responsibilities:
- Form input validation via HTML attributes and required fields.
- Calling Supabase signInWithPassword and resetPasswordForEmail.
- Persisting session via Supabase client and Next.js routing.
- Enforcing business rules for staff access (blocked/suspended).

**Section sources**
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Architecture Overview
The authentication architecture combines client-side React components with Supabase Auth and Next.js routing:

```mermaid
sequenceDiagram
participant U as "User"
participant L as "StaffLogin.jsx"
participant S as "Supabase Client"
participant R as "Next Router"
participant SH as "StaffShell.jsx"
U->>L : Enter email/password and submit
L->>S : signInWithPassword(email, password)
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
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

## Detailed Component Analysis

### StaffLogin Component
Responsibilities:
- Collects email and password from the user.
- Submits credentials to Supabase via signInWithPassword.
- Handles password recovery by sending a reset link to the registered email.
- Provides user feedback through toast notifications and disabled button states during network requests.

Form validation:
- Uses HTML5 validation with required attributes on inputs.
- Prevents default form submission behavior before calling Supabase.

Error handling:
- Catches errors from Supabase calls and shows user-friendly messages via toast.
- Ensures busy state is cleared even when errors occur.

Session creation and redirection:
- On successful sign-in, Supabase creates a session. The app relies on the root page and staff shell to handle subsequent navigation to the dashboard.

Recovery flow:
- Sends a password reset email with a redirect target to the profile page within the portal.

Security considerations:
- Credentials are sent directly to Supabase over HTTPS.
- No custom credential storage in local state beyond transient UI state.

**Section sources**
- [StaffLogin.jsx:14-19](file://src/components/StaffLogin.jsx#L14-L19)
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffLogin.jsx:35-50](file://src/components/StaffLogin.jsx#L35-L50)
- [StaffLogin.jsx:64-126](file://src/components/StaffLogin.jsx#L64-L126)

#### Sequence Diagram: Login Flow
```mermaid
sequenceDiagram
participant User as "User"
participant Form as "StaffLogin.jsx"
participant SB as "Supabase Auth"
participant Root as "Root Page"
participant Shell as "StaffShell.jsx"
User->>Form : Submit email/password
Form->>SB : signInWithPassword({email,password})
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
end
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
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

## Dependency Analysis
The authentication flow depends on these relationships:

```mermaid
graph LR
SL["StaffLogin.jsx"] --> SC["supabaseClient.js"]
SL --> RT["Next Router (via form actions)"]
RP["Root Page (app/page.jsx)"] --> SC
RP --> SS["StaffShell.jsx"]
SS --> SC
SS --> RU["Role Utils (authUtils.js)"]
```

**Diagram sources**
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

**Section sources**
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [page.jsx:1-24](file://app/page.jsx#L1-L24)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

## Performance Considerations
- Minimize re-renders: The login form uses minimal state and avoids unnecessary updates.
- Debounce or throttle operations only if needed; currently, network calls are straightforward.
- Avoid redundant auth checks: The root page and staff shell coordinate to prevent duplicate session checks.
- Use environment variables for configuration to avoid runtime overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid credentials:
  - Symptom: Toast error displayed; busy state resets.
  - Action: Verify email and password; ensure account exists and is active.
- Network errors:
  - Symptom: Toast error with message from Supabase.
  - Action: Check internet connectivity and Supabase service status.
- Blocked or suspended accounts:
  - Symptom: Redirected to login (blocked) or shown a suspended screen (suspended).
  - Action: Contact school administrator to restore access or adjust status.
- Password recovery failures:
  - Symptom: Toast error when sending reset link.
  - Action: Confirm registered email; check spam folder; retry later.

Operational tips:
- Ensure environment variables for Supabase URL and anon key are correctly set.
- Confirm that staff records exist for logged-in emails to avoid “no staff record” errors.

**Section sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffLogin.jsx:35-50](file://src/components/StaffLogin.jsx#L35-L50)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:142-169](file://src/components/StaffShell.jsx#L142-L169)

## Conclusion
The staff authentication flow integrates a simple, secure email/password login with Supabase, robust error handling, and clear user feedback. The StaffLogin component focuses on form validation and user experience, while the root page and staff shell manage session-based navigation and enforce account status policies. This design ensures that only authorized staff members access the portal and that blocked or suspended accounts are appropriately restricted.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Security Best Practices
- Use HTTPS for all communications with Supabase.
- Store only non-sensitive UI state in component state; do not persist credentials locally.
- Validate server-side where possible; rely on Supabase Row Level Security for data protection.
- Rotate and secure environment variables for Supabase URL and anon key.
- Implement rate limiting and CAPTCHA at the API layer if necessary to mitigate brute-force attempts.

[No sources needed since this section provides general guidance]

### Custom Authentication Handlers
While the current implementation uses Supabase’s built-in signInWithPassword, you can extend the flow by:
- Adding multi-factor authentication prompts before granting access.
- Integrating third-party identity providers via Supabase providers.
- Logging authentication events for audit purposes.

[No sources needed since this section provides general guidance]