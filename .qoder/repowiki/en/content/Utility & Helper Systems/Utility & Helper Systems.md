# Utility & Helper Systems

<cite>
**Referenced Files in This Document**
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [authUtils.js](file://src/utils/authUtils.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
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
This document explains the utility and helper systems that support the staff portal’s core functionality. It focuses on:
- The scope resolution system for calculating staff permissions, role detection, and class/subject mapping.
- The write guard system that protects database mutations and enforces business rules.
- Subject utilities for classification, abbreviation, normalization, and curriculum mapping.
- Authentication utilities for session-aware role checks.
- Error handling patterns, performance considerations, and testing strategies for these utilities.

The goal is to make these systems understandable for both developers and non-technical readers while providing precise implementation references.

## Project Structure
The relevant utility modules live under `src/utils`, with integration points in components and pages:
- `src/utils/scope.js`: Staff scope resolution, class/subject helpers, and write policy logic.
- `src/utils/writeGuard.js`: Client-side Supabase mutation guard.
- `src/utils/subjectUtils.js`: Subject abbreviations, normalization, remarks, and curriculum mappings.
- `src/utils/authUtils.js`: Role detection helpers and email-based authorization predicates.
- `src/components/StaffShell.jsx`: Orchestrates authentication, scope resolution, and guard installation.
- `src/components/ScopeGate.jsx`: UI-level scoping for verbatim-copied pages.
- `src/pages_components/StaffAttendancePage.jsx`: Example page using scope and attendance-specific rules.

```mermaid
graph TB
subgraph "Utilities"
SCOPE["scope.js"]
WRITEGUARD["writeGuard.js"]
SUBJECTUTILS["subjectUtils.js"]
AUTHUTILS["authUtils.js"]
end
subgraph "Components"
SHELL["StaffShell.jsx"]
GATE["ScopeGate.jsx"]
end
subgraph "Pages"
ATTENDANCE["StaffAttendancePage.jsx"]
end
SHELL --> SCOPE
SHELL --> WRITEGUARD
GATE --> SCOPE
ATTENDANCE --> SCOPE
WRITEGUARD --> SCOPE
```

**Diagram sources**
- [StaffShell.jsx:1-100](file://src/components/StaffShell.jsx#L1-L100)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

**Section sources**
- [StaffShell.jsx:1-100](file://src/components/StaffShell.jsx#L1-L100)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Core Components
- Scope resolution (`fetchStaffScope`): Loads staff profile, current academic session, assignments, and derives permission helpers like `isClassTeacherOf`, `subjectsOf`, and `mayTeach`.
- Write guard (`installWriteGuard`, `setActiveScope`): Patches Supabase client methods to enforce scope before network requests.
- Subject utilities (`abbreviateSubject`, `expandSubjectAbbreviation`, `normalizeSubjectName`, `schoolSubjects`): Provide subject name transformations and curriculum lists per class level.
- Auth utilities (`fetchAuthRoles`, `isAdmin`, `isTeacher`, `isSecretary`, `isDev`, `canTakeAttendance`, `canManageStaffAttendance`): Centralize role detection across features.

Key responsibilities:
- Compute and expose a consistent “scope” object used by UI and guards.
- Prevent unauthorized writes at the client layer while preserving existing page code.
- Normalize and classify subjects consistently across forms, reports, and uploads.
- Provide reusable role predicates for new feature pages.

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)
- [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)
- [authUtils.js:15-56](file://src/utils/authUtils.js#L15-L56)

## Architecture Overview
The staff portal resolves user identity and permissions once during shell initialization, then uses the resulting scope to gate UI elements and database mutations.

```mermaid
sequenceDiagram
participant User as "User"
participant Shell as "StaffShell.jsx"
participant Scope as "scope.js"
participant Guard as "writeGuard.js"
participant DB as "Supabase"
User->>Shell : Open staff portal
Shell->>DB : Get auth session
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : { staff, session, assignments, helpers }
Shell->>Guard : setActiveScope(scope)
Shell->>Guard : installWriteGuard()
Note over Shell,Guard : All subsequent supabase.* insert/update/upsert calls are intercepted
User->>Shell : Trigger mutation (e.g., upload results)
Shell->>DB : supabase.from(...).insert(...)
DB->>Guard : Patched method intercepts call
Guard->>Scope : guardWrite(scope, table, rows)
Scope-->>Guard : { ok, reason? }
alt Allowed
Guard-->>DB : Forward original request
else Blocked
Guard-->>Shell : Return PostgREST-shaped error + toast
end
```

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### Scope Resolution System
Purpose:
- Derive staff permissions from the staff record and their assignments for the current academic session.
- Provide helpers for UI gating and write policies.

Key functions and behavior:
- `fetchStaffScope(email)`
  - Parameters: `email` (string).
  - Returns: Promise resolving to an object containing:
    - `staff`: staff profile row.
    - `session`: current academic session string.
    - `assignments`: filtered assignment rows.
    - `classTeacherClasses`: unique classes where the staff is a class teacher.
    - `subjectPairs`: pairs of `{ class, subject }` for subject teachers.
    - `allClasses`: all classes referenced by assignments.
    - `isGeneral`: boolean indicating no assignments.
    - `isClassTeacherOf(cls)`: boolean.
    - `subjectsOf(cls)`: null if class teacher (all subjects), otherwise array of subjects.
    - `mayTeach(cls, subject)`: boolean.
  - Errors: Throws database errors; gracefully handles missing tables or empty data.
- `normCls(v)`, `normSub(v)`: Normalize class/subject strings for comparison.
- `guardWrite(scope, table, rows)`
  - Parameters: `scope` (object from `fetchStaffScope`), `table` (string), `rows` (object or array).
  - Returns: `{ ok: boolean, reason?: string }`.
  - Enforces:
    - General staff cannot write to restricted tables.
    - Results must target assigned classes.
    - CBT sessions require matching class/subject pair.
    - Announcements target allowed audiences and creator identity.
    - Notes/assignments/lesson plans/scheme of work require valid class/subject.
    - Participation/reviews require valid class/subject pair.
    - Attendance requires class teacher status.
- `signOutSupabase()`: Best-effort sign-out helper.

Usage examples:
- Shell resolves scope once and exposes it via context.
- Pages use `isClassTeacherOf`, `subjectsOf`, and `mayTeach` to gate UI.
- Write guard uses `guardWrite` to block out-of-scope mutations.

Error handling:
- Database errors thrown by `fetchStaffScope` bubble up to the shell, which shows an error state and retry option.
- Optional settings/assignment queries catch failures silently to allow general mode when tables are missing.

Performance notes:
- Single fetch of staff and assignments per session.
- Normalization helpers avoid repeated case/whitespace issues.

Testing strategy:
- Unit-test `normCls`, `normSub`, `guardWrite` with representative rows and edge cases.
- Mock Supabase responses for `jmis_staff`, `jmis_settings`, and `jmis_staff_assignments`.
- Verify shell behavior for blocked/suspended/general states.

```mermaid
flowchart TD
Start(["Start"]) --> FetchStaff["Fetch staff by email"]
FetchStaff --> HasStaff{"Staff found?"}
HasStaff --> |No| ReturnNull["Return null"]
HasStaff --> |Yes| FetchSession["Read current academic session"]
FetchSession --> FetchAssignments["Load staff assignments"]
FetchAssignments --> FilterAssignments["Filter by session or legacy rows"]
FilterAssignments --> BuildHelpers["Build classTeacherClasses, subjectPairs, allClasses"]
BuildHelpers --> ReturnScope["Return scope object with helpers"]
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [scope.js:136-138](file://src/utils/scope.js#L136-L138)

### Write Guard System
Purpose:
- Intercept Supabase client mutations and enforce scope before sending requests.
- Preserve existing page code while adding a defensive layer.

Key functions and behavior:
- `setActiveScope(scope)`
  - Sets the active scope used by the guard.
- `installWriteGuard()`
  - Patches `supabase.from(...).insert`, `.update`, `.upsert` once.
  - For each patched method:
    - Calls original method to keep chainability.
    - If active scope exists, evaluates `guardWrite(scope, url, rows)`.
    - If blocked:
      - Shows a toast error.
      - Overrides builder’s `.then` to return a PostgREST-shaped error object with a specific code and flag.
      - Does not send the request.

Integration:
- Installed by `StaffShell.jsx` after successful scope resolution.
- Works transparently with existing mutation flows.

Error handling:
- Toast messages inform users why an action was blocked.
- Existing `const { error } = await ...` patterns receive a structured error response.

Performance notes:
- Minimal overhead: one guard check per mutation.
- Avoids unnecessary network calls for blocked operations.

Testing strategy:
- Mock `supabase.from(...).insert/update/upsert` and verify interception.
- Assert that blocked mutations do not reach the network and return expected error shape.
- Validate toast invocation and reason text.

```mermaid
sequenceDiagram
participant Page as "Page Mutation"
participant Supa as "Supabase Client"
participant Guard as "writeGuard.js"
participant Policy as "scope.js guardWrite"
Page->>Supa : from("table").insert(rows)
Supa->>Guard : Patched insert(rows)
Guard->>Policy : guardWrite(activeScope, url, rows)
Policy-->>Guard : { ok, reason? }
alt ok
Guard-->>Supa : Forward original builder
Supa-->>Page : Network request proceeds
else blocked
Guard-->>Page : Return builder with .then returning error payload
Page-->>Page : Handle error via existing flow
end
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [StaffShell.jsx:91-94](file://src/components/StaffShell.jsx#L91-L94)

### Subject Utilities
Purpose:
- Provide consistent subject naming, abbreviation expansion, and curriculum mapping.

Key exports and behavior:
- `SUBJECT_ABBREVIATIONS`, `ABBREVIATION_TO_FULL`: Mapping tables between full names and abbreviations.
- `abbreviateSubject(subjectName)`
  - Parameters: `subjectName` (string).
  - Returns: Abbreviated form if mapped; otherwise original.
- `expandSubjectAbbreviation(abbr)`
  - Parameters: `abbr` (string).
  - Returns: Full subject name if known; otherwise original.
- `STANDARD_REMARKS`, `GRADE_REMARKS`, `getStandardRemarks(grade)`, `isStandardRemark(remark)`: Remarks management.
- `SUBJECT_NORMALIZATION_MAP`, `normalizeSubjectName(subjectName)`
  - Normalizes variations and abbreviations to canonical subject names.
- `schoolSubjects`: Curriculum subject lists keyed by class level (creche through year9).

Usage examples:
- Forms can normalize input subjects before saving.
- Reports can expand abbreviations for display.
- Dropdowns can be populated from `schoolSubjects[level]`.

Error handling:
- Functions are defensive with default returns when inputs are missing or unmapped.

Performance notes:
- Mappings are static objects; lookups are O(1) or O(n) over small arrays.
- Normalization avoids repeated regex by precomputing reverse maps.

Testing strategy:
- Unit-test abbreviation and normalization for known and unknown inputs.
- Validate `schoolSubjects` keys and arrays for completeness.
- Test remarks utilities for grade-to-remark mapping.

```mermaid
flowchart TD
Input["Input subject string"] --> CheckMap["Check normalization map"]
CheckMap --> FoundMap{"Found?"}
FoundMap --> |Yes| ReturnCanonical["Return canonical name"]
FoundMap --> |No| CheckAbbr["Check abbreviation reverse map"]
CheckAbbr --> FoundAbbr{"Found?"}
FoundAbbr --> |Yes| ReturnFull["Return full subject name"]
FoundAbbr --> |No| ReturnOriginal["Return original input"]
```

**Diagram sources**
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)

**Section sources**
- [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)
- [subjectUtils.js:66-101](file://src/utils/subjectUtils.js#L66-L101)
- [subjectUtils.js:104-185](file://src/utils/subjectUtils.js#L104-L185)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

### Authentication Utilities
Purpose:
- Centralize role detection based on email and configuration tables.
- Provide predicates for feature access control.

Key exports and behavior:
- `DEV_EMAILS`: Built-in developer emails always treated as developers.
- `fetchAuthRoles(supabase)`
  - Parameters: `supabase` client instance.
  - Returns: Promise resolving to an object with:
    - `adminEmails`, `teacherEmails`, `secretaryEmails`, `devEmails`.
  - Uses `Promise.allSettled` to tolerate missing tables.
- `isAdmin(email, adminEmails)`, `isTeacher(email, teacherEmails)`, `isSecretary(email, secretaryEmails)`, `isDev(email, devEmails)`: Boolean predicates.
- `canTakeAttendance(email, roles)`: Allows admin, teacher, or developer.
- `canManageStaffAttendance(email, roles)`: Allows admin or developer only.

Usage examples:
- New feature pages call `fetchAuthRoles` once and pass roles to predicates.
- Conditional rendering hides menus or actions based on role.

Error handling:
- Missing tables resolve to empty arrays; predicates safely handle undefined emails.

Performance notes:
- Single batched query for all role tables.
- Predicates are O(1) or O(n) over small arrays.

Testing strategy:
- Mock Supabase responses for each role table.
- Verify predicate outcomes for various email combinations.
- Ensure built-in developer emails override missing table entries.

```mermaid
flowchart TD
Start(["Start"]) --> QueryTables["Query admin, teacher, dev, secretary tables"]
QueryTables --> Unwrap["Unwrap settled results"]
Unwrap --> MergeDev["Merge built-in developer emails"]
MergeDev --> ReturnRoles["Return roles object"]
```

**Diagram sources**
- [authUtils.js:15-36](file://src/utils/authUtils.js#L15-L36)

**Section sources**
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

### UI Scoping and Gate Behavior
Purpose:
- Hide or disable options outside the signed-in staff member’s assignment.
- Provide a clear message for general staff without assignments.

Key behaviors:
- `ScopeGate.jsx` reads `StaffContext.scope` and prunes `<select>` and `<datalist>` options based on allowed classes and subject pairs.
- For general staff, displays a restricted message instead of the guarded content.
- Uses `normCls` and `normSub` for robust comparisons.

Integration:
- Wraps verbatim-copied pages (e.g., results, CBT questions) so their logic remains unchanged.
- Complements the network-level write guard.

Error handling:
- Gracefully renders nothing if scope is unavailable.
- Provides user-friendly messaging for restricted access.

Testing strategy:
- Render `ScopeGate` with different scopes and assert option visibility/disabled states.
- Verify general staff message appears when `isGeneral` is true.

**Section sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)

### Attendance Page Usage of Scope
Purpose:
- Demonstrate how a page uses scope to restrict attendance marking to class teachers.

Key behaviors:
- Loads students for the selected class and existing attendance records.
- Validates that the user is a class teacher before saving.
- Uses `normCls` to compare class names consistently.
- Logs actions and shows toasts for success/failure.

Error handling:
- Displays toasts for load/save errors and validation failures.

Testing strategy:
- Mock Supabase responses for students and attendance.
- Assert save is prevented for non-class teachers.
- Verify logging and toast messages.

**Section sources**
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)

## Dependency Analysis
High-level dependencies among utilities and components:

```mermaid
graph LR
SHELL["StaffShell.jsx"] --> SCOPE["scope.js"]
SHELL --> GUARD["writeGuard.js"]
GUARD --> SCOPE
GATE["ScopeGate.jsx"] --> SCOPE
ATTENDANCE["StaffAttendancePage.jsx"] --> SCOPE
SUBJECTUTILS["subjectUtils.js"] -.->|used by pages| ATTENDANCE
AUTHUTILS["authUtils.js"] -.->|used by pages| ATTENDANCE
```

**Diagram sources**
- [StaffShell.jsx:1-100](file://src/components/StaffShell.jsx#L1-L100)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

Coupling and cohesion:
- `scope.js` is central: used by shell, guard, UI gate, and pages.
- `writeGuard.js` depends only on `scope.js` and Supabase client.
- `subjectUtils.js` and `authUtils.js` are independent and reusable.

Potential circular dependencies:
- None detected; utilities are leaf modules.

External dependencies:
- Supabase client for data access.
- React context and hooks for UI composition.
- Toast library for user feedback.

**Section sources**
- [StaffShell.jsx:1-100](file://src/components/StaffShell.jsx#L1-L100)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Performance Considerations
- Scope resolution runs once per session in the shell; avoid re-fetching in child components.
- Normalization helpers minimize expensive string operations by using simple regex and lowercasing.
- Write guard adds minimal overhead per mutation but prevents unnecessary network calls for blocked operations.
- Subject mappings are static; lookups are fast and cache-friendly.
- Batch role queries using `Promise.allSettled` reduce round-trips.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found:
  - Occurs when the authenticated email has no corresponding staff row.
  - Action: Use admin dashboard to create staff record or contact school office.
- Blocked by staff scope guard:
  - Indicates an attempted mutation outside the user’s assigned class/subject.
  - Action: Adjust UI to prevent selection of out-of-scope values; review `guardWrite` reasons.
- General staff restrictions:
  - General staff cannot access results or CBT tools.
  - Action: Assign classes or subjects to the staff member.
- Missing role tables:
  - Role queries tolerate missing tables; ensure platform setup scripts run if roles are required.
  - Action: Run setup SQL to create role tables.

Error handling patterns:
- Shell catches scope resolution errors and presents a retry state.
- Write guard surfaces user-friendly toasts and structured errors.
- Pages use toasts for validation and network errors.

**Section sources**
- [StaffShell.jsx:72-99](file://src/components/StaffShell.jsx#L72-L99)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [ScopeGate.jsx:71-81](file://src/components/ScopeGate.jsx#L71-L81)

## Conclusion
The utility and helper systems provide a robust foundation for the staff portal:
- Scope resolution computes precise permissions and exposes helpers for UI and policy enforcement.
- The write guard ensures database mutations respect those permissions without changing existing page code.
- Subject utilities standardize naming and curriculum mapping across the application.
- Authentication utilities centralize role detection and authorization predicates.
Together, they deliver secure, maintainable, and user-friendly functionality for staff workflows.

[No sources needed since this section summarizes without analyzing specific files]