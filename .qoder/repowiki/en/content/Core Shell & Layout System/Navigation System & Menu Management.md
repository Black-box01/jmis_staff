# Navigation System & Menu Management

<cite>
**Referenced Files in This Document**
- [layout.js](file://app/(staff)/layout.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [StaffShell.css](file://src/styles/StaffShell.css)
- [scope.js](file://src/utils/scope.js)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [page.jsx](file://app/(staff)/cbt_questions/page.jsx)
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
This document explains the staff portal navigation system and menu management. It covers how the dynamic sidebar is generated from a central menu configuration, how user roles and permissions control visibility, and how the shell integrates with the scope resolution system to enforce class teacher versus subject teacher access levels. It also documents active route highlighting, responsive behavior, deep linking support through Next.js routing, and navigation state management. Finally, it provides practical guidance for adding new menu items, implementing role-based visibility, customizing appearance, and ensuring accessibility and mobile responsiveness.

## Project Structure
The navigation system lives primarily in the staff layout and shell:
- The staff group layout wraps authenticated routes inside the staff shell.
- The staff shell renders the sidebar, topbar, and main content area.
- A centralized menu array drives sidebar item generation.
- Scope utilities compute permissions based on staff assignments.
- A scope guard component limits form controls on pages that manage results or CBT questions.
- A write guard intercepts Supabase mutations to prevent out-of-scope writes.

```mermaid
graph TB
StaffLayout["app/(staff)/layout.js"] --> StaffShell["src/components/StaffShell.jsx"]
StaffShell --> ScopeUtils["src/utils/scope.js"]
StaffShell --> WriteGuard["src/utils/writeGuard.js"]
StaffShell --> Styles["src/styles/StaffShell.css"]
ResultPages["app/(staff)/results/page.jsx"] --> ScopeGate["src/components/ScopeGate.jsx"]
CbtPages["app/(staff)/cbt_questions/page.jsx"] --> ScopeGate
ScopeGate --> ScopeUtils
```

**Diagram sources**
- [layout.js:1-7](file://app/(staff)/layout.js#L1-L7)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)

**Section sources**
- [layout.js:1-7](file://app/(staff)/layout.js#L1-L7)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Core Components
- Staff group layout: Provides the shell wrapper for all authenticated staff routes.
- Staff shell: Central UI container that resolves authentication, loads staff scope, builds the menu, renders the sidebar, and exposes context to child pages.
- Scope utilities: Compute assignment-derived permissions (class teacher vs subject teacher), normalization helpers, and write guards.
- Scope gate: Client-side UI guard that hides options outside the current scope for forms on result and CBT pages.
- Write guard: Intercepts Supabase mutation methods to block out-of-scope writes at runtime.
- Styles: Define sidebar layout, collapsed state, active states, and responsive breakpoints.

Key responsibilities:
- Dynamic menu generation based on `need` flags and computed scope.
- Active route detection using pathname matching.
- Contextual exposure of signed-in staff data and actions.
- Defensive write protection for protected resources.

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [StaffShell.jsx:171-240](file://src/components/StaffShell.jsx#L171-L240)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [ScopeGate.jsx:14-95](file://src/components/ScopeGate.jsx#L14-L95)
- [writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)

## Architecture Overview
The navigation architecture combines client-side routing, scoped permissions, and a centralized menu configuration.

```mermaid
sequenceDiagram
participant User as "User"
participant Layout as "Staff Group Layout"
participant Shell as "StaffShell"
participant Auth as "Supabase Auth"
participant Scope as "fetchStaffScope"
participant Router as "Next Router"
participant Pages as "Child Pages"
User->>Layout : Navigate to /home
Layout->>Shell : Render <StaffShell>
Shell->>Auth : getSession()
Auth-->>Shell : session or null
alt No session
Shell->>Router : Replace /login
else Session exists
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : { staff, assignments, isGeneral, ... }
Shell->>Shell : setActiveScope(scope)
Shell->>Shell : installWriteGuard()
Shell-->>Pages : Provide StaffContext
Pages-->>User : Render page within shell
end
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### Staff Group Layout
- Purpose: Wrap all authenticated staff routes with the shell so every page shares the same sidebar, topbar, and context.
- Behavior: Imports and renders `StaffShell`, passing children unchanged.

**Section sources**
- [layout.js:1-7](file://app/(staff)/layout.js#L1-L7)

### Staff Shell: Sidebar, Menu, and State
- Authentication and session handling:
  - Checks session; redirects to login if missing.
  - Subscribes to auth state changes to handle sign-in/sign-out events.
- Scope resolution:
  - Loads staff profile and assignments via `fetchStaffScope`.
  - Handles blocked, suspended, and error states with dedicated screens.
  - Sets active scope globally and installs the write guard once.
- Menu generation:
  - Centralized `NAV` array defines href, label, icon, and optional `need` constraints.
  - Filters items by teaching status (`isGeneral`) and class teacher availability.
- Active route highlighting:
  - Compares current pathname against each item’s href and its subpaths.
  - Adds an active class to the matching link.
- Responsive sidebar:
  - Collapsible sidebar toggled by a button; CSS collapses text and brand details below a breakpoint.
- Context provider:
  - Exposes staff scope, sign-out, and reload functions to child components.

```mermaid
flowchart TD
Start(["Render StaffShell"]) --> CheckSession["Check Supabase session"]
CheckSession --> |No session| RedirectLogin["Redirect to /login"]
CheckSession --> |Has session| LoadScope["Load staff scope via fetchStaffScope"]
LoadScope --> HandleStatus{"Status check"}
HandleStatus --> |Blocked| ShowBlocked["Show blocked screen"]
HandleStatus --> |Suspended| ShowSuspended["Show suspended screen"]
HandleStatus --> |Ready| BuildMenu["Build filtered menu from NAV"]
BuildMenu --> HighlightActive["Highlight active route by pathname"]
HighlightActive --> RenderSidebar["Render sidebar + topbar + content"]
RenderSidebar --> End(["Children render inside shell"])
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:171-240](file://src/components/StaffShell.jsx#L171-L240)

**Section sources**
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [StaffShell.jsx:171-240](file://src/components/StaffShell.jsx#L171-L240)

### Scope Resolution and Role-Based Visibility
- Role model:
  - Class teacher: Full access to assigned classes across subjects.
  - Subject teacher: Access limited to specific subject(s) in assigned class(es).
  - General staff: No class/subject assignment; restricted to profile and announcements.
- Computed properties:
  - `classTeacherClasses`: Classes where the staff member is the class teacher.
  - `subjectPairs`: Pairs of class and subject for subject teachers.
  - `allClasses`: All classes associated with the staff member.
  - `isGeneral`: True when no assignments exist.
  - `mayTeach(class, subject)`: Determines permission to teach a given pair.
- Menu visibility rules:
  - Items marked `need: "teaching"` are hidden for general staff.
  - Items marked `need: "classTeacher"` are hidden when the staff has no class assignments.

```mermaid
flowchart TD
Assignments["Staff assignments"] --> ClassTeachers["Extract class_teacher rows"]
Assignments --> SubjectTeachers["Extract subject_teacher rows"]
ClassTeachers --> ClassTeacherClasses["classTeacherClasses"]
SubjectTeachers --> SubjectPairs["subjectPairs"]
ClassTeacherClasses --> AllClasses["allClasses"]
SubjectPairs --> AllClasses
AllClasses --> IsGeneral["isGeneral = assignments.length === 0"]
ClassTeacherClasses --> MayTeach["mayTeach(class, subject)"]
SubjectPairs --> MayTeach
IsGeneral --> MenuFilter["Filter NAV items"]
ClassTeacherClasses --> MenuFilter
MayTeach --> MenuFilter
```

**Diagram sources**
- [scope.js:31-67](file://src/utils/scope.js#L31-L67)
- [StaffShell.jsx:171-178](file://src/components/StaffShell.jsx#L171-L178)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [StaffShell.jsx:171-178](file://src/components/StaffShell.jsx#L171-L178)

### Scope Gate: Conditional Rendering for Protected Pages
- Purpose: Limit form inputs (selects and datalists) to allowed classes and subjects for pages like Results and CBT Questions.
- Behavior:
  - Observes DOM changes and prunes options outside the current scope.
  - Shows a restricted message for general staff.
  - Displays a scoped-access note listing allowed classes and subjects.
- Integration:
  - Used as a wrapper around verbatim admin pages copied into the staff portal.

```mermaid
sequenceDiagram
participant Page as "Result/CBT Page"
participant Gate as "ScopeGate"
participant Scope as "StaffContext"
participant DOM as "DOM Selectors"
Page->>Gate : Render wrapped page
Gate->>Scope : Read current scope
alt General staff
Gate-->>Page : Show restricted message
else Scoped staff
Gate->>DOM : Observe selects/datalist
DOM-->>Gate : MutationObserver events
Gate->>Gate : Hide/disable out-of-scope options
Gate-->>Page : Render scoped UI
end
```

**Diagram sources**
- [ScopeGate.jsx:14-95](file://src/components/ScopeGate.jsx#L14-L95)

**Section sources**
- [ScopeGate.jsx:14-95](file://src/components/ScopeGate.jsx#L14-L95)
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)

### Write Guard: Defensive Mutation Protection
- Purpose: Intercept Supabase insert/update/upsert calls to enforce scope before network requests.
- Behavior:
  - Wraps prototype methods to validate payloads against `guardWrite`.
  - Returns a PostgREST-shaped error object when blocked, preserving existing async chains.
  - Uses toast notifications to inform users of blocked actions.

```mermaid
flowchart TD
Call["supabase.from(...).insert/update/upsert(rows)"] --> Patched["Patched method"]
Patched --> HasScope{"activeScope set?"}
HasScope --> |No| Continue["Call original method"]
HasScope --> |Yes| Validate["guardWrite(scope, table, rows)"]
Validate --> Allowed{"ok?"}
Allowed --> |Yes| Continue
Allowed --> |No| Block["Resolve builder with error<br/>toast.error(reason)"]
Continue --> Return["Return chainable builder"]
Block --> Return
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Styling and Responsive Behavior
- Sidebar:
  - Fixed width on desktop; collapses to icon-only mode via CSS class.
  - Gradient background, sticky positioning, and scrollable navigation area.
- Active state:
  - `.staff-navitem.active` highlights the current route.
- Responsive design:
  - Below a breakpoint, the sidebar collapses automatically and hides text labels.
  - Topbar and content adapt padding and layout.
- Dark mode:
  - Theme-aware backgrounds and borders for shell and boot screens.

**Section sources**
- [StaffShell.css:134-252](file://src/styles/StaffShell.css#L134-L252)
- [StaffShell.css:254-269](file://src/styles/StaffShell.css#L254-L269)

## Dependency Analysis
The navigation system depends on several modules:

```mermaid
graph LR
StaffShell["StaffShell.jsx"] --> ScopeJS["scope.js"]
StaffShell --> WriteGuardJS["writeGuard.js"]
StaffShell --> StylesCSS["StaffShell.css"]
StaffShell --> NextRouter["Next.js Router"]
StaffShell --> Supabase["Supabase Client"]
ScopeGate["ScopeGate.jsx"] --> ScopeJS
CBTPage["cbt_questions/page.jsx"] --> ScopeGate
```

**Diagram sources**
- [StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [scope.js:1-10](file://src/utils/scope.js#L1-L10)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)
- [ScopeGate.jsx:1-6](file://src/components/ScopeGate.jsx#L1-L6)
- [page.jsx:1-5](file://app/(staff)/cbt_questions/page.jsx#L1-L5)

**Section sources**
- [StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [scope.js:1-10](file://src/utils/scope.js#L1-L10)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)
- [ScopeGate.jsx:1-6](file://src/components/ScopeGate.jsx#L1-L6)
- [page.jsx:1-5](file://app/(staff)/cbt_questions/page.jsx#L1-L5)

## Performance Considerations
- Single scope resolution:
  - The shell resolves staff scope once per session and caches it in context and global write guard state.
- Minimal re-renders:
  - Menu filtering uses simple boolean checks and static arrays; avoid heavy computations during render.
- Efficient active detection:
  - Pathname comparison is O(n) over menu items; acceptable given small menu size.
- Mutation interception:
  - Write guard patches prototype once; validation runs only on mutations.
- Responsive styles:
  - CSS-driven collapse avoids JavaScript overhead for small screens.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Menu items not visible:
  - Verify `need` flags match the current scope.
  - Ensure assignments exist for the academic session.
- Active route not highlighted:
  - Confirm href values match route paths exactly.
  - Check pathname comparisons for nested routes.
- Out-of-scope writes blocked:
  - Inspect toast messages for reasons returned by `guardWrite`.
  - Validate that class/subject pairs align with assignments.
- General staff restrictions:
  - Scope gate shows restricted messaging; assign classes/subjects to unlock features.
- Sidebar not collapsing:
  - Ensure CSS class `collapsed` is applied and styles are loaded.

**Section sources**
- [StaffShell.jsx:171-178](file://src/components/StaffShell.jsx#L171-L178)
- [StaffShell.jsx:195-204](file://src/components/StaffShell.jsx#L195-L204)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [ScopeGate.jsx:71-93](file://src/components/ScopeGate.jsx#L71-L93)

## Conclusion
The staff portal navigation system centers on a single shell that resolves authentication and scope, then generates a dynamic sidebar based on a centralized menu configuration. Role-based visibility distinguishes class teachers, subject teachers, and general staff. Deep linking works naturally through Next.js routing, while active route highlighting improves usability. The scope gate and write guard provide layered protection for sensitive operations. Responsive styles ensure a consistent experience across devices. To extend the system, add menu entries to the central array, apply appropriate `need` flags, and rely on the existing scope utilities for conditional rendering and write protection.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### How to Add a New Menu Item
- Steps:
  - Open the staff shell file and locate the central menu array.
  - Add a new entry with `href`, `label`, and `icon`.
  - If the item should be visible only to teaching staff, add `need: "teaching"`.
  - If the item should be visible only to class teachers, add `need: "classTeacher"`.
  - Save and verify the sidebar updates accordingly.

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:171-178](file://src/components/StaffShell.jsx#L171-L178)

### Implementing Role-Based Visibility
- Teaching-only items:
  - Use `need: "teaching"` to hide items for general staff.
- Class-teacher-only items:
  - Use `need: "classTeacher"` to hide items when the staff has no class assignments.
- Custom visibility logic:
  - Extend the filter function in the shell to include additional conditions based on scope fields.

**Section sources**
- [StaffShell.jsx:171-178](file://src/components/StaffShell.jsx#L171-L178)
- [scope.js:41-67](file://src/utils/scope.js#L41-L67)

### Customizing Navigation Appearance
- Colors and theme:
  - Update CSS variables and gradient definitions in the shell stylesheet.
- Sidebar dimensions:
  - Adjust widths for expanded and collapsed states.
- Active state styling:
  - Modify the active class styles to match branding.
- Responsive breakpoints:
  - Tune media queries for different device sizes.

**Section sources**
- [StaffShell.css:1-10](file://src/styles/StaffShell.css#L1-L10)
- [StaffShell.css:140-153](file://src/styles/StaffShell.css#L140-L153)
- [StaffShell.css:183-203](file://src/styles/StaffShell.css#L183-L203)
- [StaffShell.css:246-252](file://src/styles/StaffShell.css#L246-L252)

### Accessibility and Keyboard Navigation
- Semantic structure:
  - Sidebar uses `<nav>` for navigation landmarks.
- Interactive elements:
  - Navigation items use anchor links for keyboard focusability and screen reader support.
  - Buttons have titles for tooltips and assistive technology.
- Focus management:
  - Ensure focus remains predictable when toggling sidebar collapse.
- Color contrast:
  - Active and hover states maintain sufficient contrast for readability.

**Section sources**
- [StaffShell.jsx:195-217](file://src/components/StaffShell.jsx#L195-L217)
- [StaffShell.css:183-203](file://src/styles/StaffShell.css#L183-L203)

### Mobile-Responsive Design Patterns
- Automatic collapse:
  - Sidebar collapses to icon-only mode below a breakpoint.
- Hidden labels:
  - Text labels and brand details are hidden on small screens.
- Content padding:
  - Main content padding reduces on smaller devices.

**Section sources**
- [StaffShell.css:246-252](file://src/styles/StaffShell.css#L246-L252)