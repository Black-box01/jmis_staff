# Scope Resolution System

<cite>
**Referenced Files in This Document**
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [layout.js](file://app/(staff)/layout.js)
</cite>

## Update Summary
**Changes Made**
- Updated fetchStaffScope function documentation to reflect enhanced user ID parameter support
- Added documentation for prioritized auth-user linking over email lookups
- Added new isAcademic flag functionality for fine-grained access control
- Updated architecture diagrams to show the new authentication flow
- Enhanced troubleshooting section with non-academic staff scenarios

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
This document explains the staff scope resolution system used by the staff portal. It answers how the application determines whether a staff member is a class teacher or subject teacher, how academic session filtering works, and how staff assignments are mapped to permissions. It also documents the `fetchStaffScope` function, role detection logic, normalization utilities (`normCls`, `normSub`), permission helpers (`isClassTeacherOf`, `subjectsOf`, `mayTeach`), error handling for missing data, Supabase integration, performance considerations, and caching strategies.

The system is designed so that:
- A class teacher has broad access to one or more classes (all subjects, students, results).
- A subject teacher has narrower access limited to specific class/subject pairs.
- Non-academic staff (minders, assistants, security, cleaners) cannot access academic features even if they have class assignments.
- Staff with no assignments operate in general mode with restricted write access.
- All write operations are defensively checked before leaving the browser.

**Updated** Enhanced with improved authentication flow and fine-grained access control through the `isAcademic` flag.

## Project Structure
The scope resolution system lives primarily in utility modules and is wired into the staff shell and UI components:

```mermaid
graph TB
Layout["app/(staff)/layout.js"] --> Shell["src/components/StaffShell.jsx"]
Shell --> ScopeUtil["src/utils/scope.js"]
Shell --> WriteGuard["src/utils/writeGuard.js"]
Pages["Staff pages<br/>e.g., AcademicsKit, LessonPlans,<br/>Attendance, Participation, Reviews"] --> ScopeUtil
ScopeGate["src/components/ScopeGate.jsx"] --> ScopeUtil
SubjectUtils["src/utils/subjectUtils.js"] -. "Subject naming & mapping" .-> Pages
```

**Diagram sources**
- [layout.js:1-7](file://app/(staff)/layout.js#L1-L7)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)

**Section sources**
- [layout.js:1-7](file://app/(staff)/layout.js#L1-L7)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)

## Core Components
- **Scope resolver**: Loads staff profile and assignments, computes roles, and exposes permission helpers.
- **Write guard**: Patches Supabase client writes to enforce scope at request time.
- **Shell**: Resolves scope once per login, stores it in React context, and installs the write guard.
- **Scope gate**: Hides out-of-scope options in forms to prevent accidental misuse.
- **Subject utilities**: Provide canonical subject names, abbreviations, and mappings used across pages.

Key responsibilities:
- Resolve current academic session.
- Filter assignments by session.
- Compute class teacher vs subject teacher sets.
- Expose safe permission checks.
- Normalize class/subject strings for consistent comparisons.
- Determine academic vs non-academic staff status.

**Updated** Added support for non-academic staff detection and enhanced authentication flow.

**Section sources**
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [subjectUtils.js:1-63](file://src/utils/subjectUtils.js#L1-L63)

## Architecture Overview
The scope resolution flow starts when a user signs in and navigates to the staff portal. The shell resolves the staff record and their assignments, then makes the scope available through context. Pages read this context to decide what they can view or edit.

```mermaid
sequenceDiagram
participant User as "User"
participant Layout as "Staff Group Layout"
participant Shell as "StaffShell"
participant Supa as "Supabase Auth"
participant DB as "Supabase Database"
participant Guard as "WriteGuard"
participant Page as "Staff Page"
User->>Layout : Navigate to /home
Layout->>Shell : Render StaffShell
Shell->>Supa : getSession()
Supa-->>Shell : Session { email, id }
Shell->>DB : fetchStaffScope(email, userId)
DB-->>Shell : { staff, session, assignments, helpers }
Shell->>Guard : installWriteGuard()
Shell->>Page : Provide scope via context
Page->>Page : Use mayTeach/isClassTeacherOf/subjectsOf
Page->>DB : insert/update/upsert
DB->>Guard : Patched method call
Guard->>Guard : guardWrite(scope, table, rows)
Guard-->>Page : Allow or reject with reason
```

**Updated** Enhanced authentication flow now includes both email and user ID parameters for more robust staff lookup.

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### Enhanced fetchStaffScope Function and Role Detection
`fetchStaffScope` performs three main tasks with enhanced authentication flow:
1. Load the staff profile by auth-user ID first, then fall back to email lookup from `jmis_staff`.
2. Read the current academic session from `jmis_settings`.
3. Load assignments from `jmis_staff_assignments` and filter them by session.

It then builds:
- `classTeacherClasses`: unique classes where the staff is assigned as class teacher.
- `subjectPairs`: list of `{ class, subject }` pairs for subject teacher assignments.
- `allClasses`: all classes referenced by any assignment.
- Permission helpers:
  - `isClassTeacherOf(cls)`
  - `subjectsOf(cls)` returns `null` if class teacher (meaning all subjects), otherwise a list of allowed subjects.
  - `mayTeach(cls, subject)` returns true if the staff is class teacher of the class or explicitly assigned as subject teacher for that pair.
- `isAcademic`: boolean flag indicating if staff can access academic features based on department type.

**Updated** The function now prioritizes auth-user ID lookup over email lookup for more reliable staff identification, especially when staff change their login emails.

Academic session filtering:
- Assignments without an academic session are kept for backward compatibility.
- If a current session exists, only matching assignments are included.

Error handling:
- Missing staff record returns `null`, which the shell treats as "no staff record found."
- Errors thrown by Supabase queries are propagated up; the shell catches them and shows an error state.
- Optional reads of settings and assignments use try/catch blocks to keep the portal functional even if tables are missing or empty.

```mermaid
flowchart TD
Start(["fetchStaffScope(email, userId)"]) --> CheckParams{"email or userId provided?"}
CheckParams --> |No| ReturnNull["return null"]
CheckParams --> |Yes| TryAuthLink{"userId provided?"}
TryAuthLink --> |Yes| LoadByAuth["Load jmis_staff by auth_user_id"]
TryAuthLink --> |No| LoadByEmail["Load jmis_staff by email"]
LoadByAuth --> StaffFound{"staff found?"}
LoadByEmail --> StaffFound
StaffFound --> |No| ReturnNull
StaffFound --> |Yes| LoadSession["Read current session from jmis_settings"]
LoadSession --> LoadAssignments["Load jmis_staff_assignments for staff_id"]
LoadAssignments --> FilterSession["Keep legacy rows or rows matching session"]
FilterSession --> BuildSets["Build classTeacherClasses, subjectPairs, allClasses"]
BuildSets --> CheckAcademic["Determine isAcademic flag"]
CheckAcademic --> Helpers["Expose isClassTeacherOf, subjectsOf, mayTeach"]
Helpers --> ReturnScope["Return scope object"]
```

**Updated** Enhanced flow diagram showing prioritized authentication lookup and academic staff detection.

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

### Class and Subject Normalization Utilities
To avoid mismatches caused by inconsistent spelling across tables (for example, spaces, capitalization, or different formats like "Year 1" vs "Year1"), the system provides:
- `normCls(v)`: lowercases and removes non-alphanumeric characters.
- `normSub(v)`: same normalization for subjects.

These functions are used throughout the codebase to compare class and subject values consistently.

Related subject utilities:
- `subjectUtils.js` contains abbreviation mappings, expansion helpers, and canonical subject name normalization. These are used by pages to display standardized subject names and to map between abbreviations and full names.

```mermaid
flowchart TD
Input["Raw class/subject string"] --> Norm["Apply normCls/normSub"]
Norm --> Canonical["Normalized token for comparison"]
Canonical --> Match{"Matches assigned class/subject?"}
Match --> |Yes| Allow["Allow operation"]
Match --> |No| Deny["Deny operation"]
```

**Diagram sources**
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [subjectUtils.js:103-185](file://src/utils/subjectUtils.js#L103-L185)

**Section sources**
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [subjectUtils.js:1-63](file://src/utils/subjectUtils.js#L1-L63)
- [subjectUtils.js:103-185](file://src/utils/subjectUtils.js#L103-L185)

### Permission Checking Methods
- `isClassTeacherOf(cls)`: Returns true if the staff is assigned as class teacher for the given class.
- `subjectsOf(cls)`:
  - Returns `null` if the staff is class teacher of the class (meaning all subjects are allowed).
  - Otherwise returns an array of subjects the staff is assigned to teach in that class.
- `mayTeach(cls, subject)`:
  - Returns true if the staff is class teacher of the class OR explicitly assigned as subject teacher for the exact class/subject pair.

Usage examples across pages:
- Academic tools check `mayTeach(class, subject)` before saving lesson plans, participation, reviews, or announcements.
- Attendance page uses `isClassTeacherOf` to ensure only class teachers can take attendance.
- Result upload and CBT creation rely on both class and subject checks.

```mermaid
flowchart TD
Start(["mayTeach(cls, subject)"]) --> IsClassTeacher{"Is class teacher of cls?"}
IsClassTeacher --> |Yes| Allow["Return true"]
IsClassTeacher --> |No| PairCheck{"Exists subject pair (cls, subject)?"}
PairCheck --> |Yes| Allow
PairCheck --> |No| Deny["Return false"]
```

**Diagram sources**
- [scope.js:57-66](file://src/utils/scope.js#L57-L66)

**Section sources**
- [scope.js:57-66](file://src/utils/scope.js#L57-L66)

### Defensive Write Guard
The write guard patches Supabase's `insert`, `update`, and `upsert` methods to run `guardWrite` before sending requests. If a write is outside the staff's scope, it is blocked locally and surfaced as a toast message.

`guardWrite` enforces rules such as:
- General staff cannot write to teaching-related tables.
- Non-academic staff cannot access academic features regardless of class assignments.
- Results uploads must target assigned classes.
- CBT sessions require explicit class/subject assignment.
- Announcements can target all staff or one of the staff's assigned classes.
- Notes, assignments, lesson plans, and scheme of work require valid class/subject combinations.
- Attendance requires class teacher status.

**Updated** Enhanced with non-academic staff restrictions that prevent access to academic features even if class assignments exist.

```mermaid
flowchart TD
Start(["Patched supabase.insert/update/upsert"]) --> HasScope{"activeScope present?"}
HasScope --> |No| CallOriginal["Call original method"]
HasScope --> |Yes| RunGuard["Run guardWrite(scope, table, rows)"]
RunGuard --> Allowed{"Allowed?"}
Allowed --> |Yes| CallOriginal
Allowed --> |No| Block["Resolve builder with scoped error"]
CallOriginal --> End(["Return builder"])
Block --> End
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### UI-Level Scope Gate
The `ScopeGate` component hides out-of-scope options in select elements and datalists. It uses normalized class and subject keys to determine visibility and disables hidden options to prevent selection.

Behavior:
- For non-academic staff, it displays a restricted message explaining that academic features are unavailable.
- For general staff, it displays a restricted message explaining that results and CBT tools are unavailable until assignments are made.
- For scoped staff, it shows a note listing allowed classes and subjects.
- It observes DOM changes to keep options pruned dynamically.

**Updated** Enhanced to handle non-academic staff scenarios with appropriate messaging.

```mermaid
flowchart TD
Mount["Mount ScopeGate"] --> CheckScope{"Has scope and not general?"}
CheckScope --> |No| ShowRestricted["Show restricted message"]
CheckScope --> |Yes| BuildKeys["Build allowed class set and pair keys"]
BuildKeys --> PruneOptions["Hide/disable out-of-scope options"]
PruneOptions --> Observe["Observe DOM mutations"]
Observe --> KeepPruned["Re-prune on changes"]
```

**Diagram sources**
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)

**Section sources**
- [ScopeGate.jsx:14-96](file://src/components/ScopeGate.jsx#L14-L96)

### Staff Shell Integration
The staff shell:
- Gets the current session and email.
- Calls `fetchStaffScope` with both email and user ID for enhanced authentication.
- Handles missing staff records, blocked accounts, and suspended accounts.
- Sets active scope and installs the write guard.
- Provides scope via React context to all pages.

Navigation items are filtered based on whether the staff is general, non-academic, or has teaching/class teacher privileges.

**Updated** Enhanced authentication flow now passes both email and user ID to the scope resolver for more reliable staff identification.

```mermaid
sequenceDiagram
participant Shell as "StaffShell"
participant Auth as "Supabase Auth"
participant Scope as "fetchStaffScope"
participant Guard as "installWriteGuard"
participant Context as "StaffContext"
Shell->>Auth : getSession()
Auth-->>Shell : Session { email, id }
Shell->>Scope : fetchStaffScope(email, userId)
Scope-->>Shell : Scope object
Shell->>Guard : installWriteGuard()
Shell->>Context : Provide { ...scope, signOut, reload }
```

**Updated** Enhanced sequence diagram showing the new dual-parameter authentication flow.

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [StaffShell.jsx:171-183](file://src/components/StaffShell.jsx#L171-L183)

**Section sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [StaffShell.jsx:171-183](file://src/components/StaffShell.jsx#L171-L183)

## Dependency Analysis
The scope system has clear boundaries:
- `scope.js` is the single source of truth for role computation and permission helpers.
- `writeGuard.js` depends on `scope.js` to enforce defensive write checks.
- `StaffShell.jsx` orchestrates authentication, scope resolution, and global guard installation.
- `ScopeGate.jsx` consumes normalized scope data to prune UI options.
- `subjectUtils.js` supports canonical subject naming but is not required by the core scope resolver.

```mermaid
graph LR
ScopeJS["scope.js"] --> WriteGuardJS["writeGuard.js"]
StaffShellJS["StaffShell.jsx"] --> ScopeJS
StaffShellJS --> WriteGuardJS
ScopeGateJS["ScopeGate.jsx"] --> ScopeJS
SubjectUtilsJS["subjectUtils.js"] -. "Subject naming" .-> Pages["Pages using scope"]
```

**Diagram sources**
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [subjectUtils.js:1-63](file://src/utils/subjectUtils.js#L1-L63)

**Section sources**
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [subjectUtils.js:1-63](file://src/utils/subjectUtils.js#L1-L63)

## Performance Considerations
- Single scope resolution: The shell calls `fetchStaffScope` once per login and caches the result in React state and context. This avoids repeated database queries for every page.
- Minimal network calls: The resolver performs three logical reads: staff profile, current session, and assignments. Assignment filtering happens in memory after retrieval.
- Lightweight comparisons: `normCls` and `normSub` normalize strings once during comparisons. UI-level pruning uses precomputed sets for faster lookups.
- Defensive patching: The write guard patches Supabase methods once and short-circuits blocked writes without network overhead.
- Enhanced authentication: The prioritized auth-user ID lookup reduces failed email lookups and improves reliability when staff change their login emails.

Optimization opportunities:
- Cache the current session value in local storage or a lightweight store to avoid reading `jmis_settings` on every login.
- Debounce or memoize expensive UI pruning in `ScopeGate` if many dynamic selects exist.
- Consider server-side validation and RLS policies to complement client-side guards.

**Updated** Added performance consideration for enhanced authentication flow.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found:
  - Cause: Email does not match any row in `jmis_staff` AND no matching `auth_user_id`.
  - Effect: Shell shows an error and signs the user out.
  - Action: Ensure the staff account exists and either the email matches or the `auth_user_id` is properly linked.
- Blocked or suspended account:
  - Cause: Staff status is blocked or suspended.
  - Effect: Shell renders appropriate screens and prevents normal access.
  - Action: Contact administration to update staff status.
- Out-of-scope write attempts:
  - Cause: Attempting to create or update resources outside assigned class/subject.
  - Effect: Write guard blocks the request and shows a toast with a reason.
  - Action: Adjust the selected class/subject or assign the staff appropriately.
- Non-academic staff access denied:
  - Cause: Staff member is marked as non-academic in the department field.
  - Effect: Academic features are disabled regardless of class assignments.
  - Action: Contact administration to update department classification if academic access is required.
- Missing or empty assignment tables:
  - Cause: `jmis_staff_assignments` is missing or empty.
  - Effect: Staff operates in general mode; teaching features are disabled.
  - Action: Populate assignments or verify schema availability.
- Inconsistent class/subject names:
  - Cause: Different spellings across tables.
  - Effect: Comparisons fail unless normalized.
  - Action: Use `normCls` and `normSub` consistently; rely on `subjectUtils.js` for canonical names.
- Authentication lookup failures:
  - Cause: Both `auth_user_id` and email lookups fail.
  - Effect: Staff cannot access the portal despite having a valid account.
  - Action: Verify that the `auth_user_id` in the staff record matches the Supabase user ID, or ensure the email matches exactly.

**Updated** Added troubleshooting scenarios for non-academic staff and enhanced authentication issues.

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
The scope resolution system centralizes staff permissions around a single computed scope object. It distinguishes class teachers from subject teachers, filters assignments by academic session, and exposes safe helpers for UI and write-time checks. The shell ensures scope is resolved once and shared globally, while the write guard provides a final defensive layer against unauthorized modifications. Normalization utilities ensure robust comparisons despite inconsistent data formatting. 

**Updated** The enhanced system now includes improved authentication flow with prioritized auth-user ID lookup and fine-grained access control through the `isAcademic` flag, ensuring that non-academic staff cannot access academic features even if they have class assignments. Together, these components deliver predictable, secure, and maintainable access control for the staff portal.

[No sources needed since this section summarizes without analyzing specific files]