# Core Shell & Layout System

<cite>
**Referenced Files in This Document**
- [app/layout.jsx](file://app/layout.jsx)
- [app/(staff)/layout.js](file://app/(staff)/layout.js)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/styles/StaffShell.css](file://src/styles/StaffShell.css)
- [src/utils/scope.js](file://src/utils/scope.js)
- [src/utils/writeGuard.js](file://src/utils/writeGuard.js)
- [app/(staff)/home/page.jsx](file://app/(staff)/home/page.jsx)
- [src/pages_components/StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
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
This document explains the core shell and layout system for the staff portal. It focuses on how the application wraps authenticated routes, resolves user context and permissions, generates a dynamic navigation menu, protects routes and writes by scope, and styles the interface with responsive CSS. The goal is to help developers add new pages, extend navigation, and implement consistent layouts across features without duplicating authentication or permission logic.

## Project Structure
The project uses the Next.js App Router. The root layout sets global metadata and imports shared styles. Authenticated staff routes live under the `(staff)` route segment, which automatically groups those routes and applies a dedicated layout that renders `StaffShell`. Each feature page is a thin client component that delegates rendering to reusable page components under `src/pages_components`.

```mermaid
graph TB
RootLayout["Root layout<br/>app/layout.jsx"] --> StaffGroupLayout["Staff group layout<br/>app/(staff)/layout.js"]
StaffGroupLayout --> StaffShell["StaffShell component<br/>src/components/StaffShell.jsx"]
StaffShell --> Pages["Feature pages<br/>app/(staff)/.../page.jsx"]
Pages --> PageComponents["Reusable page components<br/>src/pages_components/*"]
StaffShell --> ScopeUtils["Scope utilities<br/>src/utils/scope.js"]
StaffShell --> WriteGuard["Write guard<br/>src/utils/writeGuard.js"]
StaffShell --> Styles["Shell styles<br/>src/styles/StaffShell.css"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/styles/StaffShell.css:1-269](file://src/styles/StaffShell.css#L1-L269)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

## Core Components
- Root layout: Provides global metadata and imports shared styles.
- Staff group layout: Wraps all authenticated routes with `StaffShell`.
- StaffShell: Client-side shell responsible for authentication checks, scope resolution, sidebar navigation, topbar, context provider, and responsive layout.
- Scope utilities: Resolve staff assignments, compute permissions, normalize class/subject names, and provide write guards.
- Write guard: Intercepts Supabase mutations to enforce scope before requests leave the browser.
- Example page: A minimal route file delegating to a reusable page component.

Key responsibilities:
- Authentication flow and session handling.
- Fetching and caching staff scope once per shell lifecycle.
- Rendering a dynamic sidebar based on role and assignments.
- Providing a unified React context for all child pages.
- Enforcing read/write permissions through scope-aware guards.

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Architecture Overview
The staff portal architecture centers around `StaffShell`, which acts as the main application wrapper for authenticated routes. It performs three primary tasks:

1. Authentication and session management using Supabase.
2. Scope resolution to determine what classes and subjects a staff member can access.
3. UI composition including sidebar navigation, topbar, and content area.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Root as "Root layout"
participant Group as "Staff group layout"
participant Shell as "StaffShell"
participant Supa as "Supabase Auth"
participant API as "Staff scope API"
participant Guard as "Write guard"
Browser->>Root : Load app
Root->>Group : Render (staff) routes
Group->>Shell : Wrap children
Shell->>Supa : Get current session
alt No session
Supa-->>Shell : null
Shell->>Browser : Redirect to /login
else Session exists
Supa-->>Shell : session
Shell->>API : fetchStaffScope(email)
API-->>Shell : { staff, assignments, ... }
Shell->>Guard : installWriteGuard()
Shell->>Browser : Render shell + children
Note over Shell,Guard : All child pages receive StaffContext
end
```

**Diagram sources**
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [src/utils/scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### StaffShell Component Architecture
`StaffShell` is a client component that:
- Manages internal state for boot phases: checking, ready, blocked, suspended, signedout, error.
- Subscribes to Supabase auth changes and re-resolves scope when needed.
- Resolves staff scope once and exposes it via `StaffContext`.
- Installs the write guard to protect future Supabase mutations.
- Renders a collapsible sidebar with dynamic menu items filtered by permissions.
- Displays a topbar with staff identity and optional school website link.
- Provides toast notifications for errors and warnings.

```mermaid
classDiagram
class StaffShell {
+state phase
+scope
+collapsed
+resolve()
+signOut()
+render()
}
class StaffContext {
+provider(value)
+consumer(useStaff)
}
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
StaffShell --> StaffContext : "provides"
StaffShell --> ScopeUtils : "uses"
StaffShell --> WriteGuard : "installs"
```

**Diagram sources**
- [src/components/StaffShell.jsx:34-113](file://src/components/StaffShell.jsx#L34-L113)
- [src/utils/scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [src/utils/writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)

#### Navigation System
Navigation is defined centrally in `StaffShell` as an array of menu entries. Each entry may include:
- `href`: Route path.
- `label`: Display text.
- `icon`: Icon component.
- `need`: Permission requirement (`teaching` or `classTeacher`).

Filtering rules:
- Teaching-only links are hidden if the staff member is general staff.
- Class-teacher-only links are hidden if the staff member has no assigned classes.

Active link detection compares the current pathname against each href.

```mermaid
flowchart TD
Start(["Resolve scope"]) --> ComputeTeaching{"isGeneral ?"}
ComputeTeaching --> |Yes| FilterTeaching["Hide teaching-only items"]
ComputeTeaching --> |No| ShowTeaching["Show teaching items"]
FilterTeaching --> CheckClassTeacher{"Has assigned classes?"}
ShowTeaching --> CheckClassTeacher
CheckClassTeacher --> |No| HideClassTeacher["Hide class-teacher-only items"]
CheckClassTeacher --> |Yes| ShowClassTeacher["Show class-teacher-only items"]
HideClassTeacher --> BuildMenu["Build final menu"]
ShowClassTeacher --> BuildMenu
BuildMenu --> RenderSidebar["Render sidebar with active states"]
```

**Diagram sources**
- [src/components/StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [src/components/StaffShell.jsx:173-178](file://src/components/StaffShell.jsx#L173-L178)
- [src/components/StaffShell.jsx:195-204](file://src/components/StaffShell.jsx#L195-L204)

**Section sources**
- [src/components/StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [src/components/StaffShell.jsx:173-178](file://src/components/StaffShell.jsx#L173-L178)
- [src/components/StaffShell.jsx:195-204](file://src/components/StaffShell.jsx#L195-L204)

#### Context Provider Hierarchy
- `StaffShell` creates `StaffContext` and provides a value containing resolved scope data and helper functions like `signOut` and `reload`.
- Child pages consume this context to access staff details, assignments, and actions without refetching.

```mermaid
graph LR
Shell["StaffShell"] --> Provider["StaffContext.Provider"]
Provider --> Pages["Child pages"]
Pages --> UseStaff["useStaff() hook"]
```

**Diagram sources**
- [src/components/StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [src/components/StaffShell.jsx:179-182](file://src/components/StaffShell.jsx#L179-L182)

**Section sources**
- [src/components/StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [src/components/StaffShell.jsx:179-182](file://src/components/StaffShell.jsx#L179-L182)

#### Route Protection and Write Guards
- Read protection: Sidebar items are filtered by permissions; some pages also check assignments internally.
- Write protection: The write guard intercepts Supabase `insert`, `update`, and `upsert` calls and validates them against the current scope. If a mutation violates policy, it returns a PostgREST-shaped error instead of sending the request, and shows a toast message.

```mermaid
sequenceDiagram
participant Page as "Page component"
participant Supa as "Supabase client"
participant Guard as "Write guard"
participant Scope as "Scope utils"
Page->>Supa : insert/update/upsert(rows)
Supa->>Guard : patched method called
Guard->>Scope : guardWrite(activeScope, url, rows)
alt Allowed
Scope-->>Guard : { ok : true }
Guard-->>Supa : proceed with original builder
else Blocked
Scope-->>Guard : { ok : false, reason }
Guard-->>Page : resolve with error object
Guard->>Page : toast.error(reason)
end
```

**Diagram sources**
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [src/utils/scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [src/utils/writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [src/utils/scope.js:81-134](file://src/utils/scope.js#L81-L134)

#### Styling Architecture and Responsive Design
- Global styles: Bootstrap and react-toastify CSS are imported at the root layout.
- Shared design tokens: Admin pages and shell share utility classes and color variables from `AdminPages.css` and `StaffShell.css`.
- Shell layout: Uses flexbox for sidebar and main content, with sticky positioning for the sidebar and topbar.
- Collapsible sidebar: A collapsed state reduces width and hides labels for compact mode.
- Responsive behavior: On small screens, the sidebar collapses automatically and hides text labels.
- Theme customization: Dark theme overrides are applied via `[data-theme="dark"]` selectors.

```mermaid
graph TB
RootStyles["Bootstrap + Toastify CSS"] --> App["App shell"]
App --> ShellCSS["StaffShell.css"]
ShellCSS --> Sidebar["Collapsible sidebar"]
ShellCSS --> Topbar["Sticky topbar"]
ShellCSS --> Content["Responsive content area"]
ShellCSS --> DarkTheme["Dark theme overrides"]
```

**Diagram sources**
- [app/layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [src/styles/StaffShell.css:134-269](file://src/styles/StaffShell.css#L134-L269)

**Section sources**
- [app/layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [src/styles/StaffShell.css:134-269](file://src/styles/StaffShell.css#L134-L269)

### Adding New Pages
To add a new page under the staff portal:
1. Create a route file under `app/(staff)/your-feature/page.jsx`.
2. Keep the route file minimal and delegate rendering to a reusable component under `src/pages_components`.
3. Use `StaffContext` to access staff data and permissions.
4. Ensure any write operations rely on the installed write guard for automatic scope enforcement.

Example structure:
- Route file: `app/(staff)/your-feature/page.jsx`
- Reusable component: `src/pages_components/YourFeature.jsx`

**Section sources**
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)

### Extending Navigation
To extend the navigation menu:
1. Add a new entry to the central `NAV` array in `StaffShell`.
2. Include `href`, `label`, and optionally `icon` and `need`.
3. If the feature requires teaching privileges, set `need: "teaching"`.
4. If the feature requires class teacher privileges, set `need: "classTeacher"`.

The shell will automatically filter and render the item based on the resolved scope.

**Section sources**
- [src/components/StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [src/components/StaffShell.jsx:173-178](file://src/components/StaffShell.jsx#L173-L178)

### Implementing Consistent Layouts Across Features
- Use the provided shell layout for all authenticated features.
- Leverage shared utility classes from `AdminPages.css` and `StaffShell.css` for cards, badges, buttons, and spacing.
- Follow the pattern of thin route files delegating to reusable page components.
- Consume `StaffContext` for consistent access to staff data and permissions.

**Section sources**
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)

## Dependency Analysis
The following diagram maps key dependencies between the shell, utilities, and styles.

```mermaid
graph TB
StaffShell["StaffShell.jsx"] --> Scope["scope.js"]
StaffShell --> WriteGuard["writeGuard.js"]
StaffShell --> Styles["StaffShell.css"]
StaffShell --> Supa["supabaseClient.js"]
StaffGroup["(staff)/layout.js"] --> StaffShell
RootLayout["app/layout.jsx"] --> Styles
HomeRoute["(staff)/home/page.jsx"] --> HomeComponent["StaffHome.jsx"]
```

**Diagram sources**
- [src/components/StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)

**Section sources**
- [src/components/StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [app/layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)

## Performance Considerations
- Single scope resolution: The shell fetches staff scope once and caches it in local state, avoiding repeated network calls across child pages.
- Auth subscription: The shell subscribes to auth state changes to handle sign-in/sign-out events efficiently.
- Write guard interception: Prevents unnecessary network requests for disallowed mutations, reducing server load and improving perceived performance.
- Minimal route files: Thin route files reduce bundle overhead and keep routing logic simple.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Occurs when the logged-in email does not match a staff profile. The shell signs out and redirects to login.
- Account blocked: The shell displays a blocked screen and prevents portal access.
- Account suspended: The shell shows a suspended screen with limited functionality and allows signing out.
- Network or API errors during scope resolution: The shell shows an error screen with a retry button.
- Unauthorized write attempts: The write guard blocks the mutation and displays a toast explaining why the action is outside the user’s assignment.

Recommended debugging steps:
- Verify the user’s email matches a valid staff record.
- Confirm academic session settings and assignments exist for the current session.
- Check toast messages for detailed reasons behind blocked actions.
- Inspect the resolved scope in the shell context to ensure correct class and subject assignments.

**Section sources**
- [src/components/StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [src/components/StaffShell.jsx:124-169](file://src/components/StaffShell.jsx#L124-L169)
- [src/utils/writeGuard.js:29-49](file://src/utils/writeGuard.js#L29-L49)

## Conclusion
The staff portal’s core shell and layout system provides a robust foundation for authenticated navigation, context-driven UI, and permission-aware interactions. By centralizing authentication, scope resolution, and navigation filtering in `StaffShell`, the application ensures consistent behavior across features while allowing flexible extension through reusable page components and scoped write guards. Developers can confidently add new pages, extend navigation, and maintain responsive, themeable interfaces by following the established patterns.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Quick Reference: Adding a New Feature
- Create route: `app/(staff)/your-feature/page.jsx`
- Create component: `src/pages_components/YourFeature.jsx`
- Access context: Use `StaffContext` or `useStaff()`
- Extend navigation: Add entry to `NAV` in `StaffShell`
- Style consistently: Use shared classes from `AdminPages.css` and `StaffShell.css`

**Section sources**
- [app/(staff)/home/page.jsx:1-7](file://app/(staff)/home/page.jsx#L1-L7)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [src/components/StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)