# StaffShell Component Architecture

<cite>
**Referenced Files in This Document**
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [layout.js](file://app/(staff)/layout.js)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
- [home page route](file://app/(staff)/home/page.jsx)
- [profile page route](file://app/(staff)/profile/page.jsx)
</cite>

## Update Summary
**Changes Made**
- Enhanced documentation to reflect academic vs non-academic staff distinction implementation
- Updated navigation filtering logic to handle department-based access control
- Added detailed explanation of user messaging for different staff types
- Expanded scope gate mechanism documentation to include academic/non-academic handling
- Updated examples and diagrams to reflect the new staff categorization system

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
This document explains the StaffShell component architecture for the staff portal. StaffShell is the main application wrapper that:
- Authenticates users through Supabase
- Resolves and caches a staff member's permission scope with academic/non-academic distinction
- Provides application-wide context via React Context
- Renders the sidebar, topbar, and page content
- Enforces permission-based rendering using a scope gate mechanism
- Handles loading, error, blocked, and suspended account states
- Integrates with Supabase authentication lifecycle events
- **Enhanced**: Properly distinguishes between academic and non-academic staff with filtered navigation items and appropriate user messaging

It also documents how to extend the shell with new features, customize layout structure, add context providers, and maintain performance and security best practices.

## Project Structure
The staff portal routes are grouped under `app/(staff)`. The group layout wraps every authenticated route with StaffShell. Feature pages live under their own folders and import reusable page components from `src/pages_components`.

```mermaid
graph TB
subgraph "Next.js App Router"
GroupLayout["app/(staff)/layout.js"]
HomeRoute["app/(staff)/home/page.jsx"]
ProfileRoute["app/(staff)/profile/page.jsx"]
end
subgraph "Shell Layer"
StaffShell["src/components/StaffShell.jsx"]
ScopeGate["src/components/ScopeGate.jsx"]
end
subgraph "Domain Pages"
StaffHome["src/pages_components/StaffHome.jsx"]
end
subgraph "Auth & Permissions"
SupabaseClient["src/supabaseClient.js"]
ScopeUtils["src/utils/scope.js"]
WriteGuard["src/utils/writeGuard.js"]
end
GroupLayout --> StaffShell
HomeRoute --> StaffHome
ProfileRoute --> StaffHome
StaffShell --> SupabaseClient
StaffShell --> ScopeUtils
StaffShell --> WriteGuard
StaffShell --> ScopeGate
StaffHome --> StaffShell
```

**Diagram sources**
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)
- [ScopeGate.jsx:1-109](file://src/components/ScopeGate.jsx#L1-L109)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [home page route:1-7](file://app/(staff)/home/page.jsx#L1-L7)
- [profile page route:1-7](file://app/(staff)/profile/page.jsx#L1-L7)

**Section sources**
- [layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [StaffShell.jsx:1-249](file://src/components/StaffShell.jsx#L1-L249)

## Core Components
- **StaffShell**: Main wrapper providing authentication resolution, state machine, navigation, context provider, and UI shell with academic/non-academic staff distinction support.
- **ScopeGate**: Client-side UI guard that hides or restricts class/subject selectors based on the current staff scope, including academic/non-academic handling.
- **Scope utilities**: Functions to fetch staff assignments, normalize class/subject names, defensively guard write operations, and determine academic status based on department.
- **Write guard**: A global patch over Supabase client methods to enforce scope before network requests, including academic/non-academic restrictions.
- **Supabase client**: Environment-backed client initialization.

Key responsibilities:
- Authentication lifecycle handling (sign-in/sign-out events)
- Scope resolution and caching with academic/non-academic distinction
- Permission-aware navigation filtering based on staff type
- Global toast notifications
- Context distribution of user profile and permissions
- **Enhanced**: Department-based staff categorization and appropriate UI messaging

**Section sources**
- [StaffShell.jsx:34-120](file://src/components/StaffShell.jsx#L34-L120)
- [ScopeGate.jsx:1-109](file://src/components/ScopeGate.jsx#L1-L109)
- [scope.js:13-85](file://src/utils/scope.js#L13-L85)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Architecture Overview
StaffShell orchestrates the following flow:
1. On mount, it checks the current Supabase session.
2. If no session exists, it redirects to login.
3. It resolves the staff record and assignments for the current academic session.
4. It determines if the staff is academic or non-academic based on their department.
5. It sets the active scope globally and installs the write guard once.
6. It subscribes to auth state changes to react to sign-in/sign-out events.
7. It renders either a boot screen, an error screen, a blocked/suspended screen, or the full shell with sidebar and topbar.
8. **Enhanced**: Filters navigation items based on academic/non-academic status and provides appropriate user messaging.
9. Child routes render inside the shell and can consume the staff context.

```mermaid
sequenceDiagram
participant Route as "Next.js Route"
participant Layout as "Group Layout"
participant Shell as "StaffShell"
participant Auth as "Supabase Auth"
participant DB as "Supabase Database"
participant Guard as "Write Guard"
Route->>Layout : Render group layout
Layout->>Shell : Provide children
Shell->>Auth : getSession()
alt No session
Auth-->>Shell : null
Shell->>Route : Redirect to /login
else Session exists
Auth-->>Shell : session
Shell->>DB : fetchStaffScope(email)
DB-->>Shell : staff + assignments + isAcademic
Shell->>Guard : setActiveScope(scope)
Shell->>Guard : installWriteGuard()
Shell->>Auth : onAuthStateChange(...)
Shell-->>Route : Render shell UI with filtered navigation
end
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-85](file://src/utils/scope.js#L13-L85)
- [writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### StaffShell Lifecycle and State Machine
StaffShell uses a simple phase-based state machine:
- checking: Initial load while resolving session and scope
- ready: Fully authenticated and scoped; shell UI rendered
- signedout: No session; redirect to login
- blocked: Account blocked; show lock screen
- suspended: Account suspended; limited access
- error: Scope resolution failed; offer retry

Lifecycle highlights:
- resolve(): Fetches session, resolves staff scope, handles status transitions, installs write guard, and sets ready state.
- useEffect(): Runs resolve on mount and subscribes to auth state changes. Unsubscribes on cleanup.
- signOut(): Clears active scope, signs out via Supabase, updates state, and redirects.

Rendering branches:
- Boot screens for checking and signedout
- Error screen with retry action
- Blocked and suspended screens with appropriate messaging
- Full shell with sidebar navigation, topbar, and content area

Context value:
- Exposes staff profile, session, assignment data, and utility functions like signOut and reload.

Navigation filtering:
- Hides menu items not allowed by role or assignment (e.g., teaching vs general staff).
- **Enhanced**: Filters based on academic/non-academic status and provides contextual messaging.

```mermaid
flowchart TD
Start(["Mount"]) --> CheckSession["Check Supabase session"]
CheckSession --> HasSession{"Session exists?"}
HasSession --> |No| RedirectLogin["Redirect to /login"]
HasSession --> |Yes| ResolveScope["Fetch staff scope"]
ResolveScope --> ScopeOk{"Scope resolved?"}
ScopeOk --> |No| ShowError["Show error + Retry"]
ScopeOk --> |Yes| StatusCheck{"Account status"}
StatusCheck --> |blocked| ShowBlocked["Show blocked screen"]
StatusCheck --> |suspended| ShowSuspended["Show suspended screen"]
StatusCheck --> |active| DetermineType{"Determine staff type<br/>academic vs non-academic"}
DetermineType --> FilterNav["Filter navigation items"]
FilterNav --> Ready["Set phase=ready<br/>Install write guard"]
Ready --> RenderShell["Render shell UI"]
RenderShell --> End(["Children render"])
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:122-169](file://src/components/StaffShell.jsx#L122-L169)
- [StaffShell.jsx:171-249](file://src/components/StaffShell.jsx#L171-L249)

**Section sources**
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)
- [StaffShell.jsx:122-169](file://src/components/StaffShell.jsx#L122-L169)
- [StaffShell.jsx:171-249](file://src/components/StaffShell.jsx#L171-L249)

### Academic vs Non-Academic Staff Distinction
**Updated** The StaffShell component now properly distinguishes between academic and non-academic staff members based on their department field in the database.

Staff categorization logic:
- **Academic staff**: Any staff member whose department is NOT "non-academic" (default behavior)
- **Non-academic staff**: Staff members explicitly marked with department = "non-academic" (minders, assistants, security, cleaners, etc.)

Navigation filtering rules:
- Teaching-related features (Results, CBT Questions, Notes, Assignments, Lesson Plans, Scheme of Work, Participation, Reviews) are hidden for non-academic staff
- Class teacher features (Students, Attendance) require both academic status AND class assignments
- General staff (no assignments) receive different messaging than non-academic staff

User messaging:
- Non-academic staff see: "Non-academic staff — academic features are disabled for your account."
- General academic staff see: "General staff — class features unlock once the admin assigns you a class/subject."

```mermaid
flowchart TD
StaffRecord["Staff Record"] --> DeptCheck{"Department = 'non-academic'?"}
DeptCheck --> |Yes| NonAcademic["isAcademic = false"]
DeptCheck --> |No| Academic["isAcademic = true"]
Academic --> AssignmentCheck{"Has assignments?"}
AssignmentCheck --> |Yes| Teaching["teaching = true"]
AssignmentCheck --> |No| General["isGeneral = true"]
NonAcademic --> HideTeaching["Hide teaching features"]
Teaching --> ShowAll["Show all features"]
General --> ShowLimited["Show limited features"]
```

**Diagram sources**
- [StaffShell.jsx:175-181](file://src/components/StaffShell.jsx#L175-L181)
- [scope.js:72-74](file://src/utils/scope.js#L72-L74)

**Section sources**
- [StaffShell.jsx:175-181](file://src/components/StaffShell.jsx#L175-L181)
- [StaffShell.jsx:209-218](file://src/components/StaffShell.jsx#L209-L218)
- [scope.js:72-74](file://src/utils/scope.js#L72-L74)

### Scope Gate Mechanism
ScopeGate provides two layers of protection:
- UI-level pruning: Hides or disables select options and datalist entries outside the current staff's assigned classes and subjects.
- Network-level enforcement: The write guard intercepts Supabase insert/update/upsert calls and rejects out-of-scope writes.

ScopeGate behavior:
- For non-academic staff: Shows a restricted message explaining that results and CBT tools are unavailable.
- For general staff: Shows a restricted message indicating they need class/subject assignments.
- For authorized staff: Displays allowed classes and subjects, prunes DOM elements dynamically.
- Uses normalization helpers to compare class and subject names consistently.

```mermaid
flowchart TD
Enter(["Render ScopeGate"]) --> HasScope{"Has scope?"}
HasScope --> |No| NullReturn["Return null"]
HasScope --> |Yes| IsAcademic{"Is academic staff?"}
IsAcademic --> |No| RestrictedUI["Show restricted UI<br/>(Non-Academic)"]
IsAcademic --> |Yes| IsGeneral{"Is general staff?"}
IsGeneral --> |Yes| GeneralRestricted["Show restricted UI<br/>(No assignments)"]
IsGeneral --> |No| PruneDOM["Prune select/datalist options"]
PruneDOM --> ObserveChanges["Observe DOM mutations"]
ObserveChanges --> AllowContent["Render children"]
```

**Diagram sources**
- [ScopeGate.jsx:18-67](file://src/components/ScopeGate.jsx#L18-L67)
- [ScopeGate.jsx:72-94](file://src/components/ScopeGate.jsx#L72-L94)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)

**Section sources**
- [ScopeGate.jsx:1-109](file://src/components/ScopeGate.jsx#L1-L109)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)

### Integration with Supabase Authentication
StaffShell integrates with Supabase in three ways:
- Session check: Uses getSession to determine if a user is logged in.
- Auth listener: Subscribes to onAuthStateChange to handle SIGNED_IN and SIGNED_OUT events.
- Sign out: Calls signOutSupabase and clears local state.

The Supabase client is initialized with environment variables and exported for use across the app.

```mermaid
sequenceDiagram
participant Shell as "StaffShell"
participant Auth as "Supabase Auth"
participant DB as "Supabase Database"
Shell->>Auth : getSession()
Auth-->>Shell : session or null
alt Signed in
Shell->>DB : fetchStaffScope(email)
DB-->>Shell : scope + isAcademic
Shell->>Auth : onAuthStateChange(handler)
else Signed out
Shell->>Shell : setState("signedout")
Shell->>Shell : router.replace("/login")
end
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:13-85](file://src/utils/scope.js#L13-L85)

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Error Handling Strategies
- Missing staff record: Shows a toast and signs out the user.
- Blocked account: Displays a locked screen and prevents further navigation.
- Suspended account: Shows a temporary suspension notice and allows signing out.
- Scope resolution failure: Shows an error screen with a retry button.
- Out-of-scope writes: The write guard returns a PostgREST-shaped error object so existing error-handling flows remain intact.
- **Enhanced**: Non-academic staff attempting academic features receive specific error messages.

Toast notifications are used for immediate feedback during critical transitions.

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [StaffShell.jsx:133-169](file://src/components/StaffShell.jsx#L133-L169)
- [writeGuard.js:29-47](file://src/utils/writeGuard.js#L29-L47)

### Loading States
- Checking phase: Shows a spinner and a "Preparing your portal…" message.
- Signed out phase: Shows a spinner and a "Signing you out…" message.
- Error phase: Offers a retry action.
- Ready phase: Renders the full shell.

These states ensure users receive clear feedback during authentication and scope resolution.

**Section sources**
- [StaffShell.jsx:58-60](file://src/components/StaffShell.jsx#L58-L60)
- [StaffShell.jsx:122-140](file://src/components/StaffShell.jsx#L122-L140)

### Example: Extending the Shell with New Features
To add a new feature:
1. Create a new route under `app/(staff)/your_feature/page.jsx` that imports a page component from `src/pages_components`.
2. Add a navigation item to the NAV array in StaffShell with href, label, icon, and optional need flag.
3. Use appropriate need flags:
   - `need: "teaching"` for academic features (hidden for non-academic staff)
   - `need: "classTeacher"` for class-specific features (requires academic status AND class assignments)
4. If the feature requires class/subject scoping, wrap its UI with ScopeGate.
5. If the feature performs writes, rely on the installed write guard to enforce scope automatically.

Example extension steps:
- Add a new menu entry in the navigation configuration with appropriate need flags.
- Use the staff context to read assignments and tailor UI.
- Optionally add a custom context provider around children if needed.

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:177-181](file://src/components/StaffShell.jsx#L177-L181)
- [StaffShell.jsx:199-207](file://src/components/StaffShell.jsx#L199-L207)
- [ScopeGate.jsx:1-109](file://src/components/ScopeGate.jsx#L1-L109)

### Example: Customizing the Layout Structure
To customize the shell layout:
- Modify the sidebar brand, navigation, and footer sections within StaffShell.
- Adjust the topbar to display additional user information or links.
- Introduce collapsible panels or additional tabs by updating the shell's JSX structure.
- Keep the StaffContext.Provider wrapping all child routes to preserve context availability.
- **Enhanced**: Consider adding department-specific branding or messaging in the footer section.

Best practice:
- Avoid moving business logic into the shell; keep it focused on authentication, scope, and layout.
- Use CSS classes already defined in the shell stylesheets for consistency.

**Section sources**
- [StaffShell.jsx:184-249](file://src/components/StaffShell.jsx#L184-L249)

### Example: Implementing Additional Context Providers
If a feature needs additional shared state:
- Wrap children in a new context provider inside StaffShell after the StaffContext.Provider.
- Ensure the new provider consumes StaffContext if necessary.
- Export a custom hook to read the new context safely.

Guidelines:
- Keep providers close to where they are consumed.
- Avoid deep nesting unless required.
- Prefer composition patterns to keep the shell readable.

[No sources needed since this section provides conceptual guidance]

## Dependency Analysis
StaffShell depends on:
- Next.js navigation hooks for routing and pathname detection
- Supabase client for authentication and database queries
- Scope utilities for fetching and normalizing assignments, determining academic status
- Write guard for defensive write enforcement
- Toast library for user feedback

```mermaid
graph LR
StaffShell["StaffShell.jsx"] --> NextNav["Next Navigation Hooks"]
StaffShell --> SupabaseClient["supabaseClient.js"]
StaffShell --> ScopeUtils["scope.js"]
StaffShell --> WriteGuard["writeGuard.js"]
StaffShell --> Toast["react-toastify"]
StaffShell --> ScopeGate["ScopeGate.jsx"]
StaffShell --> StaffPages["pages_components/*"]
```

**Diagram sources**
- [StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [ScopeGate.jsx:1-109](file://src/components/ScopeGate.jsx#L1-L109)

**Section sources**
- [StaffShell.jsx:1-33](file://src/components/StaffShell.jsx#L1-L33)
- [scope.js:1-161](file://src/utils/scope.js#L1-L161)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Performance Considerations
- Single scope resolution: StaffShell resolves the staff scope once per session and caches it in state and global write guard.
- Auth subscription cleanup: The effect unsubscribes from Supabase auth changes to prevent memory leaks.
- Minimal re-renders: Navigation filtering and collapsed state are kept local to avoid unnecessary re-renders.
- Defensive write guard: Prevents unnecessary network requests by blocking out-of-scope writes early.
- Normalization helpers: Reduce comparison overhead and improve matching accuracy across different data formats.
- **Enhanced**: Academic/non-academic determination is computed once during scope resolution and cached in the scope object.

Recommendations:
- Avoid repeated scope resolution; reuse the context value.
- Debounce heavy UI updates if adding real-time features.
- Keep the shell lightweight; move complex logic into dedicated modules.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Verify the email matches a staff row and that the admin has assigned classes or subjects.
- Account blocked: Contact the school administrator to review the account status.
- Account suspended: Wait for restoration or sign out and contact support.
- Scope resolution errors: Check network connectivity and database availability; retry from the error screen.
- Out-of-scope writes blocked: Confirm the user's assignments include the target class/subject; adjust assignments if needed.
- **Enhanced**: Non-academic staff accessing academic features: Verify the staff member's department field is correctly set in the database.
- **Enhanced**: Academic features not showing: Check if the staff member has proper department classification and assignments.

Debugging tips:
- Inspect the toast messages for immediate feedback.
- Review the active scope in the context when debugging UI restrictions.
- Validate normalization helpers if class/subject mismatches occur.
- Check the staff.department field to verify academic/non-academic classification.

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [StaffShell.jsx:133-169](file://src/components/StaffShell.jsx#L133-L169)
- [writeGuard.js:29-47](file://src/utils/writeGuard.js#L29-L47)
- [scope.js:72-74](file://src/utils/scope.js#L72-L74)

## Conclusion
StaffShell serves as the central orchestrator for the staff portal, managing authentication, scope resolution, context distribution, and permission-aware rendering. Its clear lifecycle phases, robust error handling, and layered scope enforcement provide a secure and maintainable foundation. The enhanced academic/non-academic staff distinction system ensures appropriate access control and user messaging. By extending the shell thoughtfully and adhering to the recommended patterns, teams can add features confidently while preserving performance and security.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Definitions: Staff Context Values
- staff: Staff profile object from the database
- session: Current academic session string
- assignments: Raw assignment rows
- classTeacherClasses: Classes where the staff is a class teacher
- subjectPairs: Subject assignments paired with classes
- allClasses: All classes associated with the staff
- isGeneral: Boolean indicating general staff mode
- **isAcademic**: Boolean indicating academic staff status (true by default, false for non-academic departments)
- mayTeach(class, subject): Utility to check permission for a class/subject pair
- isClassTeacherOf(cls): Utility to check class teacher status
- subjectsOf(cls): Returns allowed subjects for a class (null means all)
- signOut(): Signs out the user and resets state
- reload(): Re-runs scope resolution

**Section sources**
- [StaffShell.jsx:182](file://src/components/StaffShell.jsx#L182)
- [scope.js:64-84](file://src/utils/scope.js#L64-L84)

### Data Models Diagram
```mermaid
erDiagram
STAFF {
uuid id PK
string name
string staff_no
string designation
string department
string email
string phone
string address
string class_assigned
jsonb subjects
string profile_pic
enum status
uuid auth_user_id FK
}
ASSIGNMENT {
uuid id PK
uuid staff_id FK
string class
string subject
enum assignment_type
string academic_session
}
STAFF ||--o{ ASSIGNMENT : "has many"
```

**Diagram sources**
- [scope.js:10-11](file://src/utils/scope.js#L10-L11)
- [scope.js:31-47](file://src/utils/scope.js#L31-L47)

### Staff Categorization Logic
The staff categorization system operates as follows:

1. **Database Level**: Staff records have a `department` field that determines academic status
2. **Scope Resolution**: `isAcademic` is calculated as `String(staff.department || "").toLowerCase() !== "non-academic"`
3. **Navigation Filtering**: Teaching features are hidden for non-academic staff
4. **UI Messaging**: Different messages are shown based on staff type and assignment status
5. **Write Protection**: Non-academic staff cannot perform academic operations even if they have class assignments

This ensures that support staff (minders, assistants, security, cleaners) cannot access academic features regardless of any accidental class assignments.

**Section sources**
- [scope.js:72-74](file://src/utils/scope.js#L72-L74)
- [StaffShell.jsx:175-181](file://src/components/StaffShell.jsx#L175-L181)
- [ScopeGate.jsx:72-82](file://src/components/ScopeGate.jsx#L72-L82)