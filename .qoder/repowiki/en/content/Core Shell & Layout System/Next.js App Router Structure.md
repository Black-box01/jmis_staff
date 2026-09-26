# Next.js App Router Structure

<cite>
**Referenced Files in This Document**
- [app/layout.jsx](file://app/layout.jsx)
- [app/(staff)/layout.js](file://app/(staff)/layout.js)
- [app/page.jsx](file://app/page.jsx)
- [app/login/page.jsx](file://app/login/page.jsx)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/utils/scope.js](file://src/utils/scope.js)
- [src/utils/writeGuard.js](file://src/utils/writeGuard.js)
- [src/utils/authUtils.js](file://src/utils/authUtils.js)
- [src/supabaseClient.js](file://src/supabaseClient.js)
- [next.config.mjs](file://next.config.mjs)
- [app/(staff)/home/page.jsx](file://app/(staff)/home/page.jsx)
- [app/(staff)/profile/page.jsx](file://app/(staff)/profile/page.jsx)
- [app/(staff)/announcements/page.jsx](file://app/(staff)/announcements/page.jsx)
- [app/(staff)/chat/page.jsx](file://app/(staff)/chat/page.jsx)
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
This document explains the Next.js App Router structure and routing patterns used by the staff portal. It focuses on:
- The authenticated route group under (staff), including layout composition and shared shell behavior
- Route protection mechanisms using client-side guards and session checks
- Root layout configuration, nested layouts, and dynamic routing patterns
- Middleware-like approach for authentication guards, route-level security, and navigation flow control
- Practical guidance for adding new authenticated routes, implementing route-specific layouts, and configuring route metadata
- SEO considerations, client-side navigation optimization, and debugging techniques for routing issues

## Project Structure
The application uses the Next.js App Router with a root layout and an authenticated route group:
- Root layout at app/layout.jsx provides global styles and site-wide metadata
- Authenticated routes are grouped under app/(staff)/ to share a common layout and shell
- Public routes like login live outside the group
- Each feature page under (staff) is a thin wrapper that renders a component from src/pages_components or src/components

```mermaid
graph TB
A["Root Layout<br/>app/layout.jsx"] --> B["Authenticated Group Layout<br/>app/(staff)/layout.js"]
B --> C["Staff Shell<br/>src/components/StaffShell.jsx"]
C --> D["Feature Pages<br/>app/(staff)/.../page.jsx"]
A --> E["Public Routes<br/>app/login/page.jsx"]
A --> F["Home Redirect<br/>app/page.jsx"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [app/page.jsx:1-24](file://app/page.jsx#L1-L24)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/page.jsx:1-24](file://app/page.jsx#L1-L24)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)

## Core Components
- Root layout: Sets global CSS imports and site metadata (title, description, favicon). Provides <html> and <body> wrappers.
- Staff group layout: Wraps all authenticated pages with StaffShell, which manages auth state, scope resolution, sidebar navigation, and sign-out.
- Home redirect: On the root path, checks the Supabase session and redirects to /home if signed in, otherwise to /login.
- Login page: Renders the login component; no special layout needed.
- Feature pages: Thin route components under (staff) that render reusable UI components from src.

Key responsibilities:
- Authentication gating happens in the StaffShell via Supabase session checks and staff scope resolution
- Navigation and role-based visibility are handled within StaffShell based on resolved scope
- Write operations are defensively guarded before leaving the browser

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/page.jsx:1-24](file://app/page.jsx#L1-L24)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Architecture Overview
The routing architecture combines Next.js App Router features with client-side guards:
- Root layout sets global context and metadata
- Authenticated routes are isolated under (staff) and rendered inside StaffShell
- StaffShell resolves user session and staff scope, then controls navigation and UI
- WriteGuard patches Supabase client methods to enforce scope on writes
- Environment variables configure Supabase and other runtime URLs

```mermaid
sequenceDiagram
participant U as "User"
participant R as "Root Page<br/>app/page.jsx"
participant L as "Login Page<br/>app/login/page.jsx"
participant S as "StaffShell<br/>src/components/StaffShell.jsx"
participant W as "WriteGuard<br/>src/utils/writeGuard.js"
participant DB as "Supabase Client<br/>src/supabaseClient.js"
U->>R : Visit "/"
R->>DB : getSession()
DB-->>R : Session present?
alt Signed in
R-->>U : Redirect to "/home"
else Not signed in
R-->>U : Redirect to "/login"
end
U->>S : Navigate to any "(staff)" route
S->>DB : getSession()
DB-->>S : Session + email
S->>S : fetchStaffScope(email)
S-->>U : Render shell + page or show error/blocked/suspended
U->>W : Perform insert/update/upsert
W->>W : guardWrite(scope, table, rows)
alt Allowed
W-->>DB : Proceed with request
else Blocked
W-->>U : Show toast and reject request
end
```

**Diagram sources**
- [app/page.jsx:1-24](file://app/page.jsx#L1-L24)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### Root Layout and Metadata
- Global styles and third-party CSS are imported once
- Site metadata (title, description, icons) is defined at the root level
- HTML and body wrappers ensure consistent document structure

SEO tips:
- Keep metadata concise and unique per site
- Ensure favicon is accessible at the configured path
- Avoid heavy CSS in root layout to improve initial paint

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)

### Authenticated Route Group and Staff Shell
- The (staff) route group shares a single layout that wraps content with StaffShell
- StaffShell performs:
  - Session check and redirection to /login when not authenticated
  - Staff scope resolution using email and current academic session
  - Handling of blocked/suspended states and sign-out flows
  - Rendering of sidebar navigation filtered by scope
  - Providing a React context with staff data and actions

Route protection:
- No server-side middleware is used; protection is enforced in the client shell
- All routes under (staff) are effectively protected because they render inside StaffShell

Navigation flow control:
- Uses Next.js router.replace for non-history-preserving redirects
- Active link highlighting based on pathname matching

**Section sources**
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

### Scope Resolution and Write Guards
- Scope resolution reads staff profile and assignments for the current session
- Computes class teacher classes, subject pairs, and general staff mode
- Provides helpers to determine permissions for specific classes/subjects
- WriteGuard patches Supabase client methods to enforce scope on write operations
  - Prevents out-of-scope inserts/updates/upserts
  - Returns PostgREST-shaped errors so existing code paths handle them gracefully
  - Shows user-friendly toasts explaining why an action was blocked

Security model:
- Defense-in-depth: client-side guards complement server-side policies
- Scope-aware navigation hides features not permitted for the current user

**Section sources**
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

### Role Helpers and Utilities
- Shared role helpers provide utilities to identify admin, teacher, secretary, and developer roles
- Useful for building new features that need role-based access decisions
- Includes helper functions for attendance-related permissions

Usage guidance:
- Prefer these helpers for new pages instead of ad-hoc checks
- Combine with scope checks for fine-grained permissions

**Section sources**
- [src/utils/authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

### Environment Configuration
- next.config.mjs exposes environment variables for Supabase URL and keys, plus website URLs
- These values are consumed by the Supabase client and UI components

Operational notes:
- Ensure all required environment variables are set in your deployment environment
- Use NEXT_PUBLIC_ prefixed variables only for client-safe values

**Section sources**
- [next.config.mjs:1-12](file://next.config.mjs#L1-L12)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Example Feature Pages Under (staff)
- Each feature page is a minimal route component that renders a reusable UI component
- Examples include home, profile, announcements, and chat
- This pattern keeps routes declarative and easy to maintain

Adding a new authenticated route:
- Create a folder under app/(staff)/ with a page.jsx file
- Import and render the corresponding component from src
- If the feature requires role-based visibility, add it to the navigation list in StaffShell with appropriate needs flag

**Section sources**
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)
- [app/(staff)/profile/page.jsx:1-7](file://app/(staff)/profile/page.jsx#L1-L7)
- [app/(staff)/announcements/page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [app/(staff)/chat/page.jsx:1-7](file://app/(staff)/chat/page.jsx#L1-L7)
- [src/components/StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)

### Class Diagram: StaffShell and Related Utilities
```mermaid
classDiagram
class StaffShell {
+state
+scope
+resolve()
+signOut()
+render()
}
class ScopeHelpers {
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
class SupabaseClient {
+from(table)
+auth.getSession()
}
StaffShell --> ScopeHelpers : "uses"
StaffShell --> WriteGuard : "activates"
StaffShell --> SupabaseClient : "reads session"
WriteGuard --> ScopeHelpers : "enforces scope"
```

**Diagram sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Flowchart: Authentication and Guard Flow
```mermaid
flowchart TD
Start(["App Load"]) --> CheckSession["Check Supabase Session"]
CheckSession --> HasSession{"Session Present?"}
HasSession -- "No" --> GoLogin["Redirect to /login"]
HasSession -- "Yes" --> ResolveScope["Resolve Staff Scope"]
ResolveScope --> ScopeOk{"Scope Resolved?"}
ScopeOk -- "No" --> SignOut["Sign Out and Redirect"]
ScopeOk -- "Yes" --> RenderShell["Render StaffShell + Page"]
RenderShell --> UserAction{"User Action?"}
UserAction -- "Read" --> Allow["Allow"]
UserAction -- "Write" --> GuardCheck["WriteGuard.guardWrite"]
GuardCheck --> WriteAllowed{"Allowed?"}
WriteAllowed -- "No" --> Block["Show Toast and Reject"]
WriteAllowed -- "Yes" --> Proceed["Send Request"]
Block --> End(["Done"])
Proceed --> End
GoLogin --> End
SignOut --> End
```

**Diagram sources**
- [app/page.jsx:1-24](file://app/page.jsx#L1-L24)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Dependency Analysis
- Root layout depends on global CSS and theme styles
- StaffShell depends on:
  - Supabase client for session and auth events
  - Scope utilities for permission logic
  - WriteGuard for defensive write enforcement
  - Next.js navigation utilities for routing
- Feature pages depend on reusable components and the shared shell context

```mermaid
graph LR
RootLayout["app/layout.jsx"] --> StaffShell["src/components/StaffShell.jsx"]
StaffShell --> Scope["src/utils/scope.js"]
StaffShell --> WriteGuard["src/utils/writeGuard.js"]
StaffShell --> Supabase["src/supabaseClient.js"]
FeaturePages["app/(staff)/*/*.jsx"] --> StaffShell
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Performance Considerations
- Client-side routing:
  - Use Next.js Link components for fast client-side navigation within the app
  - Avoid full-page reloads by using router.replace for redirects after auth checks
- Initial load:
  - Keep root layout lightweight; defer heavy styles or scripts where possible
  - StaffShell resolves scope once and caches results in context to avoid repeated network calls
- Write operations:
  - WriteGuard prevents unnecessary network requests for out-of-scope writes
  - Errors are returned in a PostgREST-compatible shape to minimize changes in existing code paths
- UI responsiveness:
  - Use loading states during session and scope resolution to keep users informed
  - Debounce or throttle expensive operations in feature components if needed

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common routing and auth issues:
- Redirect loops:
  - Verify session checks in the root page and StaffShell resolve correctly
  - Ensure redirects use router.replace to avoid stacking history entries
- Blocked or suspended accounts:
  - StaffShell displays dedicated screens for blocked/suspended states
  - Confirm status fields in the staff record and re-authentication flow
- Write operations failing unexpectedly:
  - Check WriteGuard logs and toasts for scope violations
  - Validate that active scope is set before performing writes
  - Inspect table names and row payloads against guard rules
- Navigation not updating:
  - Ensure pathname comparisons in the sidebar match actual routes
  - Confirm that Link hrefs align with route definitions under (staff)

Debugging steps:
- Open browser console to inspect toast messages and errors
- Add temporary logs around session checks and scope resolution
- Test with different staff roles to verify navigation filtering and write guards

**Section sources**
- [src/components/StaffShell.jsx:102-140](file://src/components/StaffShell.jsx#L102-L140)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [src/utils/scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
The staff portal leverages Next.js App Router with a clear separation between public and authenticated routes. Authentication and authorization are enforced through a robust client-side shell and write guards, ensuring secure navigation and safe data mutations. The modular structure makes it straightforward to add new authenticated routes, implement route-specific layouts, and configure metadata. By following the patterns outlined here, you can extend the application while maintaining performance, security, and maintainability.

[No sources needed since this section summarizes without analyzing specific files]