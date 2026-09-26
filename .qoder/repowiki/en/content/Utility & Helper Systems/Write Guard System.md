# Write Guard System

<cite>
**Referenced Files in This Document**
- [writeGuard.js](file://src/utils/writeGuard.js)
- [scope.js](file://src/utils/scope.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [AnnouncementsPage.jsx](file://src/pages_components/AnnouncementsPage.jsx)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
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
The write guard system is a client-side security layer that protects database mutations in the staff portal. It intercepts Supabase insert, update, and upsert calls and validates them against the signed-in staff member’s assignment scope before the request leaves the browser. The goal is to prevent unauthorized modifications to results, CBT sessions, announcements, notes, assignments, lesson plans, scheme of work, attendance, participation, and student reviews.

The system has two main parts:
- **Scope resolution**: builds a permission model from the staff record and their class/subject assignments for the current academic session.
- **Write interception**: wraps the shared Supabase client so every mutation is checked by `guardWrite` using the active scope.

This document explains how table-specific validation works, how permissions are enforced for different data types, how errors are surfaced, and how the guard integrates with pages such as Result, CbtQuestions, Announcements, Notes, and Assignments.

## Project Structure
The write guard lives under `src/utils`, while the pages that perform mutations live under `src/pages_components`. The staff shell resolves the user’s scope and installs the guard once authentication succeeds.

```mermaid
graph TB
StaffShell["StaffShell.jsx<br/>Resolves scope and installs guard"] --> WriteGuard["writeGuard.js<br/>Patches supabase.insert/update/upsert"]
WriteGuard --> Scope["scope.js<br/>fetchStaffScope + guardWrite"]
Pages["Pages using Supabase<br/>Result.jsx, CbtQuestions.jsx,<br/>AnnouncementsPage.jsx, AcademicsKit.jsx"] --> Supabase["Supabase Client"]
WriteGuard --> Supabase
Scope --> Supabase
```

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Core Components
The core components are:

| Component | Responsibility | Key Behavior |
|---|---|---|
| `fetchStaffScope` | Builds the staff permission model | Reads staff profile, current session, and assignments; exposes helpers like `isClassTeacherOf`, `subjectsOf`, `mayTeach`. |
| `normCls` / `normSub` | Normalizes class and subject names | Removes spaces and non-alphanumeric characters so comparisons are stable across schema variations. |
| `guardWrite` | Validates a mutation payload | Returns `{ ok: true }` or `{ ok: false, reason }` based on table and row fields. |
| `installWriteGuard` | Patches Supabase builder methods | Wraps `insert`, `update`, `upsert` to call `guardWrite` and block out-of-scope writes. |
| `setActiveScope` | Stores the current scope | Used by the shell to inject the resolved scope into the guard. |

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [writeGuard.js:15-17](file://src/utils/writeGuard.js#L15-L17)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Architecture Overview
The architecture follows a layered approach:

1. **Authentication and scope resolution** happen in the staff shell.
2. **Scope state** is stored in the write guard module.
3. **Supabase client methods** are patched once per application lifecycle.
4. **Every mutation** is validated by `guardWrite` before being sent.
5. **UI feedback** is provided through toast notifications and PostgREST-shaped error objects.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Mutation Page"
participant Supabase as "Supabase Client"
participant Guard as "writeGuard.js"
participant Scope as "scope.js"
participant DB as "Database"
User->>Page : Trigger mutation
Page->>Supabase : insert/update/upsert(rows)
Supabase->>Guard : Patched method called
Guard->>Scope : guardWrite(activeScope, table, rows)
Scope-->>Guard : { ok, reason }
alt Allowed
Guard-->>Supabase : Return original builder
Supabase->>DB : Send request
DB-->>Supabase : Response
Supabase-->>Page : Data or error
else Blocked
Guard-->>Supabase : Replace then() with blocked result
Supabase-->>Page : Error with code 42501 and __scopeBlocked
Guard->>Guard : Show toast error
end
```

**Diagram sources**
- [StaffShell.jsx:91-94](file://src/components/StaffShell.jsx#L91-L94)
- [writeGuard.js:26-47](file://src/utils/writeGuard.js#L26-L47)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Detailed Component Analysis

### Scope Resolution and Permission Model
The scope is derived from:
- The staff record (`jmis_staff`).
- The current academic session read from settings.
- The staff’s assignments (`jmis_staff_assignments`) filtered by session.

The resulting scope includes:
- Assigned classes.
- Class teacher classes.
- Subject pairs for subject teachers.
- Helpers for checking whether a staff member may teach a class or class/subject pair.

```mermaid
flowchart TD
Start(["Resolve Staff Scope"]) --> FetchStaff["Fetch jmis_staff by email"]
FetchStaff --> FetchSession["Read current session from jmis_settings"]
FetchSession --> FetchAssignments["Fetch jmis_staff_assignments for staff_id"]
FetchAssignments --> FilterSession["Filter assignments by current session"]
FilterSession --> BuildModel["Build classTeacherClasses, subjectPairs, allClasses"]
BuildModel --> Helpers["Expose mayTeach, subjectsOf, isClassTeacherOf"]
Helpers --> End(["Return scope object"])
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

### Write Guard Interception
The write guard patches the prototype of the Supabase query builder returned by `supabase.from(...)`. For each of `insert`, `update`, and `upsert`:
1. The original method is called to build the request.
2. If an active scope exists, `guardWrite` is invoked with the target table URL and payload.
3. If the check fails, a toast is shown and the builder’s `then` is replaced with a rejected-like PostgREST response.
4. If the check passes, the original builder is returned unchanged.

```mermaid
flowchart TD
Entry(["Supabase insert/update/upsert"]) --> CallOriginal["Call original method"]
CallOriginal --> HasScope{"activeScope present?"}
HasScope --> |No| ReturnBuilder["Return original builder"]
HasScope --> |Yes| Check["guardWrite(scope, url, rows)"]
Check --> Allowed{"check.ok?"}
Allowed --> |Yes| ReturnBuilder
Allowed --> |No| Toast["Show toast.error(reason)"]
Toast --> PatchThen["Replace builder.then with blocked result"]
PatchThen --> ReturnBuilder
```

**Diagram sources**
- [writeGuard.js:26-47](file://src/utils/writeGuard.js#L26-L47)

**Section sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

### Table-Specific Validation Rules
`guardWrite` enforces rules per table. The following summarizes the behavior:

| Table Pattern | Validation Rule | Business Meaning |
|---|---|---|
| `jmis_auditlogs`, `jmis_staff_attendance` | Skipped | Logging and own gate records are allowed without scope checks. |
| `jmis_result` | Row must belong to an assigned class. | Results can only be uploaded for classes where the staff member has access. |
| `jmis_cbt*` | Row must match an assigned class/subject pair. | CBT sessions can only be created for classes and subjects assigned to the staff member. |
| `jmis_announcements` | Audience must be `all_staff` or a class the staff member teaches; `created_by` must match the staff email. | Prevents posting announcements targeting unauthorized classes or impersonating another author. |
| `jmis_notes`, `jmis_assignments`, `jmis_lesson_plans`, `jmis_scheme_of_work` | Row must belong to an assigned class and either the staff is a class teacher for that class or has a matching subject pair. | Academic resources are scoped to valid class/subject combinations. |
| `jmis_class_participation`, `jmis_student_reviews` | Row must match an assigned class/subject pair. | Participation and review entries are restricted to taught subjects. |
| `jmis_attendance` | Only class teachers may take attendance for a class. | Attendance is restricted to class-level responsibility. |
| Other tables | Allowed | Pages that edit profiles or other entities rely on page-level validation or broader access. |

```mermaid
flowchart TD
Start(["guardWrite(scope, table, rows)"]) --> GeneralCheck{"Has scope and not general staff?"}
GeneralCheck --> |No| DenyGeneral["Return blocked: no class assignment"]
GeneralCheck --> |Yes| Normalize["Normalize table and rows"]
Normalize --> SkipTables{"Table is auditlog or staff attendance?"}
SkipTables --> |Yes| AllowSkip["Allow without scope check"]
SkipTables --> |No| Dispatch{"Dispatch by table"}
Dispatch --> Result["Validate jmis_result by class"]
Dispatch --> CBT["Validate jmis_cbt* by class+subject"]
Dispatch --> Announcement["Validate audience and created_by"]
Dispatch --> Academic["Validate notes/assignments/lesson plans/scheme of work"]
Dispatch --> Participation["Validate participation/reviews by class+subject"]
Dispatch --> Attendance["Validate attendance by class teacher"]
Dispatch --> Default["Allow unknown tables"]
Result --> Decide{"Allowed?"}
CBT --> Decide
Announcement --> Decide
Academic --> Decide
Participation --> Decide
Attendance --> Decide
Default --> Decide
Decide --> |Yes| Allow["Return ok"]
Decide --> |No| Deny["Return reason"]
```

**Diagram sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Security Enforcement Mechanisms
The system uses multiple layers of enforcement:

1. **Client-side interception**: Mutations are blocked before leaving the browser when they violate scope rules.
2. **Descriptive error messages**: Each rule returns a human-readable reason explaining why the action was blocked.
3. **PostgREST-shaped error objects**: Blocked requests return a structure compatible with existing error handling, including a status-like code and a flag indicating scope blocking.
4. **Toast notifications**: Users receive immediate feedback about blocked actions.
5. **Scope normalization**: Class and subject names are normalized to avoid bypasses caused by formatting differences.
6. **Author verification**: For announcements, the system verifies that the author matches the logged-in staff email.

**Section sources**
- [writeGuard.js:35-43](file://src/utils/writeGuard.js#L35-L43)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:105-113](file://src/utils/scope.js#L105-L113)

### Examples of Guarded Operations

#### Results Upload
A results upload targets `jmis_result`. The guard checks the `studentClass` or `class` field against the staff member’s assigned classes. A class teacher may upload results for any subject in their class; a subject teacher may only upload for their assigned subject.

Common scenarios:
- Uploading results for an assigned class: allowed.
- Uploading results for an unassigned class: blocked with a message listing assigned classes.
- Uploading results for a subject outside a subject teacher’s assignment: blocked because the class check alone does not grant subject access.

**Section sources**
- [scope.js:98-104](file://src/utils/scope.js#L98-L104)
- [Result.jsx:628-632](file://src/pages_components/Result.jsx#L628-L632)

#### CBT Sessions
CBT sessions target tables starting with `jmis_cbt`. The guard requires both class and subject to match the staff’s assignment. This prevents creating CBT questions for arbitrary classes or subjects.

Common scenarios:
- Creating a CBT session for an assigned class and subject: allowed.
- Creating a CBT session for an unassigned class: blocked.
- Creating a CBT session for an assigned class but unassigned subject: blocked.

**Section sources**
- [scope.js:101-104](file://src/utils/scope.js#L101-L104)
- [CbtQuestions.jsx:753-755](file://src/pages_components/CbtQuestions.jsx#L753-L755)

#### Announcements
Announcements allow `all_staff` or a specific class audience. The guard also ensures the announcement is created under the logged-in staff email.

Common scenarios:
- Posting to `all_staff`: allowed for any staff with scope.
- Posting to a class the staff teaches: allowed.
- Posting to a class the staff does not teach: blocked.
- Setting `created_by` to another staff email: blocked.

**Section sources**
- [scope.js:105-113](file://src/utils/scope.js#L105-L113)
- [AnnouncementsPage.jsx:54-57](file://src/pages_components/AnnouncementsPage.jsx#L54-L57)

#### Notes and Assignments
Notes and assignments require a valid class and subject combination. The guard allows:
- Class teachers to use any subject for their class.
- Subject teachers to use only their assigned subject for their assigned class.

Common scenarios:
- Saving a note for an assigned class and subject: allowed.
- Saving a note for an unassigned class: blocked.
- Saving a note for an assigned class but unassigned subject: blocked.

**Section sources**
- [scope.js:114-120](file://src/utils/scope.js#L114-L120)
- [AcademicsKit.jsx:131-140](file://src/pages_components/AcademicsKit.jsx#L131-L140)

### Relationship Between Write Guards and Scope Resolution
The write guard depends on the scope resolved by the staff shell:

1. The shell fetches the staff scope.
2. The shell sets the active scope in the write guard.
3. The shell installs the write guard once.
4. Pages perform mutations through the shared Supabase client.
5. The patched methods validate mutations against the active scope.

If no scope is available, the guard does not block silently; it lets the request proceed because the shell only renders guarded pages after scope resolution.

```mermaid
sequenceDiagram
participant Shell as "StaffShell.jsx"
participant Guard as "writeGuard.js"
participant Scope as "scope.js"
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : scope object
Shell->>Guard : setActiveScope(scope)
Shell->>Guard : installWriteGuard()
Note over Guard : Patch supabase.insert/update/upsert
```

**Diagram sources**
- [StaffShell.jsx:91-94](file://src/components/StaffShell.jsx#L91-L94)
- [writeGuard.js:15-21](file://src/utils/writeGuard.js#L15-L21)

**Section sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [writeGuard.js:12-21](file://src/utils/writeGuard.js#L12-L21)

### Error Handling Strategies
The system provides consistent error handling:

| Layer | Strategy |
|---|---|
| Guard interception | Shows a toast with the reason from `guardWrite`. |
| Builder chain | Replaces `then` with a PostgREST-shaped error so existing flows handle it gracefully. |
| Page handlers | Display toast messages for network or database errors. |
| Audit logging | Logs successful mutations; blocked mutations do not reach the database. |

The blocked error includes:
- A descriptive message.
- A code resembling an authorization failure.
- A flag indicating the request was blocked by the scope guard.

**Section sources**
- [writeGuard.js:35-43](file://src/utils/writeGuard.js#L35-L43)
- [AnnouncementsPage.jsx:54-60](file://src/pages_components/AnnouncementsPage.jsx#L54-L60)

### Integration Patterns with Database Operations
Pages integrate with the write guard in two ways:

1. **Direct Supabase usage**: Pages like Result and CbtQuestions call `supabase.from(...).insert/update/delete`. The guard intercepts these calls automatically.
2. **Config-driven academics pages**: Pages like Notes and Assignments use `makeAcademicsPage`, which performs local validation before calling Supabase. The guard still acts as a final safety net.

```mermaid
flowchart TD
Page["Page Mutation Logic"] --> Direct["Direct supabase.from().insert/update"]
Page --> AcademicsKit["makeAcademicsPage save flow"]
Direct --> Guard["writeGuard interception"]
AcademicsKit --> LocalValidation["Local scope validation"]
LocalValidation --> Direct
Guard --> Allowed["Allowed"]
Guard --> Blocked["Blocked with toast and error"]
```

**Diagram sources**
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [writeGuard.js:26-47](file://src/utils/writeGuard.js#L26-L47)

**Section sources**
- [AcademicsKit.jsx:131-175](file://src/pages_components/AcademicsKit.jsx#L131-L175)
- [Result.jsx:628-632](file://src/pages_components/Result.jsx#L628-L632)
- [CbtQuestions.jsx:753-755](file://src/pages_components/CbtQuestions.jsx#L753-L755)

## Dependency Analysis
The write guard system has clear dependencies:

- `writeGuard.js` depends on `scope.js` for business rules and on the shared Supabase client for interception.
- `StaffShell.jsx` depends on both `scope.js` and `writeGuard.js` to resolve permissions and enable protection.
- Pages depend on the shared Supabase client and indirectly benefit from the guard.

```mermaid
graph LR
StaffShell["StaffShell.jsx"] --> Scope["scope.js"]
StaffShell --> WriteGuard["writeGuard.js"]
WriteGuard --> Scope
Pages["Result.jsx, CbtQuestions.jsx, AnnouncementsPage.jsx, AcademicsKit.jsx"] --> Supabase["Supabase Client"]
WriteGuard --> Supabase
```

**Diagram sources**
- [StaffShell.jsx:6-9](file://src/components/StaffShell.jsx#L6-L9)
- [writeGuard.js:8-10](file://src/utils/writeGuard.js#L8-L10)

**Section sources**
- [StaffShell.jsx:6-9](file://src/components/StaffShell.jsx#L6-L9)
- [writeGuard.js:8-10](file://src/utils/writeGuard.js#L8-L10)

## Performance Considerations
The write guard adds minimal overhead:
- Prototype patching happens once.
- Each mutation performs a small JavaScript check against the active scope.
- No extra database round-trips are made for allowed mutations.
- Blocked mutations avoid network requests entirely.

Potential considerations:
- Large batch inserts are iterated row-by-row by `guardWrite`; this is acceptable for typical UI payloads but should be monitored if very large batches are introduced.
- Scope normalization uses string operations; this is lightweight but should remain simple to avoid unnecessary complexity.
- The guard relies on client-side state; it should not be treated as the sole source of truth. Server-side policies should still enforce access control at the database level.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Common Validation Scenarios

| Scenario | Expected Behavior | Likely Reason |
|---|---|---|
| Staff tries to upload results for an unassigned class | Request blocked | Class not in `allClasses`. |
| Subject teacher uploads results for a class but wrong subject | Request blocked | Class/subject pair not assigned. |
| Staff posts an announcement targeting an unassigned class | Request blocked | Audience not allowed. |
| Staff sets `created_by` to another email in an announcement | Request blocked | Author mismatch. |
| Staff creates a CBT session for an unassigned class or subject | Request blocked | CBT rule requires valid class/subject pair. |
| Non-class teacher takes attendance for a class | Request blocked | Attendance restricted to class teachers. |
| Notes or assignments target an invalid class/subject combination | Request blocked | Academic resource rule violated. |

### Debugging Steps
1. Verify the staff scope is resolved by checking whether the shell reaches the ready phase.
2. Confirm `setActiveScope` is called with a valid scope object.
3. Confirm `installWriteGuard` is called once after scope resolution.
4. Inspect the toast message for the exact reason returned by `guardWrite`.
5. Check the error object returned from the Supabase call; blocked requests include a scope-blocking indicator.
6. Validate that class and subject values match the expected schema format, since normalization removes spaces and special characters.

**Section sources**
- [StaffShell.jsx:91-94](file://src/components/StaffShell.jsx#L91-L94)
- [writeGuard.js:35-43](file://src/utils/writeGuard.js#L35-L43)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
The write guard system provides a practical, client-side defense for database mutations in the staff portal. It ties every write operation to the staff member’s class and subject assignments, enforces business rules per table, and surfaces clear, actionable error messages. While it improves safety and user experience, it should be combined with server-side policies and database-level constraints for complete protection. The design keeps page logic intact while adding a consistent security boundary around all Supabase mutations.

[No sources needed since this section summarizes without analyzing specific files]