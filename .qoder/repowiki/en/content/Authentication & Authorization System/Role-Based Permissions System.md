# Role-Based Permissions System

<cite>
**Referenced Files in This Document**
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [MyClasses.jsx](file://src/pages_components/MyClasses.jsx)
- [announcements page.jsx](file://app/(staff)/announcements/page.jsx)
- [cbt_questions page.jsx](file://app/(staff)/cbt_questions/page.jsx)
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
This document explains the role-based permissions system used by the staff portal. It focuses on how scope is resolved from a staff member’s profile and assignments, how roles are derived (general teacher, class teacher, subject teacher), and how permissions are enforced both at the UI layer and at the network layer. It also documents the permission calculation logic, class/subject assignment mapping, dynamic access control, and practical examples for custom checks, conditional UI rendering, and protected routes.

The system is intentionally layered:
- Scope resolution builds a normalized view of what a staff member may access.
- The shell exposes that scope through React context.
- UI wrappers limit selectors to allowed values.
- A defensive write guard blocks unauthorized writes before they leave the browser.

## Project Structure
The permissions system spans utilities, components, and Next.js route pages:

```mermaid
graph TB
subgraph "Next Routes"
Ann["Announcements Page"]
CBT["CBT Questions Page"]
end
subgraph "UI Layer"
Shell["StaffShell.jsx"]
Gate["ScopeGate.jsx"]
MyCls["MyClasses.jsx"]
end
subgraph "Permission Logic"
Scope["scope.js"]
WG["writeGuard.js"]
Auth["authUtils.js"]
Subj["subjectUtils.js"]
end
Ann --> Gate
CBT --> Gate
Gate --> Scope
Shell --> Scope
Shell --> WG
WG --> Scope
MyCls --> Scope
Auth -.-> Shell
Subj -.-> Pages
```

**Diagram sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [ScopeGate.jsx:1-13](file://src/components/ScopeGate.jsx#L1-L13)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)
- [authUtils.js:1-11](file://src/utils/authUtils.js#L1-L11)
- [subjectUtils.js:1-34](file://src/utils/subjectUtils.js#L1-L34)
- [announcements page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [cbt_questions page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [ScopeGate.jsx:1-13](file://src/components/ScopeGate.jsx#L1-L13)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)
- [authUtils.js:1-11](file://src/utils/authUtils.js#L1-L11)
- [subjectUtils.js:1-34](file://src/utils/subjectUtils.js#L1-L34)
- [announcements page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [cbt_questions page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)

## Core Components
The permissions system is built around these core pieces:

- **Scope resolver**: Loads staff data and current academic session, then computes classes, subjects, and helper predicates.
- **Write guard installer**: Patches Supabase client methods to enforce scope before any write leaves the browser.
- **Shell context provider**: Resolves scope once per login and exposes it to all pages.
- **Scope gate wrapper**: Hides or disables out-of-scope selectors in copied admin pages.
- **Role helpers**: Provide higher-level role checks such as admin, teacher, secretary, developer, and attendance-related permissions.
- **Subject utilities**: Normalize and map subjects across the application.

Key responsibilities:
- `fetchStaffScope` computes the effective scope for a logged-in email.
- `guardWrite` enforces table-specific rules based on class and subject assignments.
- `installWriteGuard` patches Supabase insert/update/upsert calls.
- `StaffShell` provides `StaffContext` with scope and navigation filtering.
- `ScopeGate` prunes selector options to match the active scope.
- `authUtils` provides role predicates for non-teaching features.
- `subjectUtils` standardizes subject names and mappings.

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:15-49](file://src/utils/writeGuard.js#L15-L49)
- [StaffShell.jsx:57-100](file://src/components/StaffShell.jsx#L57-L100)
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [authUtils.js:15-56](file://src/utils/authUtils.js#L15-L56)
- [subjectUtils.js:103-185](file://src/utils/subjectUtils.js#L103-L185)

## Architecture Overview
The permissions architecture follows a layered approach:

```mermaid
sequenceDiagram
participant User as "User"
participant Route as "Next Route"
participant Shell as "StaffShell"
participant Scope as "scope.js"
participant DB as "Supabase"
participant Guard as "writeGuard.js"
participant Gate as "ScopeGate.jsx"
User->>Route : Navigate to staff page
Route->>Shell : Render shell
Shell->>DB : Get auth session
Shell->>Scope : fetchStaffScope(email)
Scope->>DB : Read jmis_staff
Scope->>DB : Read jmis_settings.session
Scope->>DB : Read jmis_staff_assignments
DB-->>Scope : Staff + assignments
Scope-->>Shell : Scope object
Shell->>Guard : installWriteGuard()
Shell-->>Route : Context { scope }
Route->>Gate : Wrap sensitive page
Gate->>Gate : Prune selectors by scope
User->>Gate : Submit form
Gate->>DB : Supabase insert/update/upsert
DB->>Guard : Patched method
Guard->>Scope : guardWrite(scope, table, rows)
Scope-->>Guard : Allow or deny
Guard-->>DB : Send or block request
```

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [ScopeGate.jsx:18-67](file://src/components/ScopeGate.jsx#L18-L67)

## Detailed Component Analysis

### Scope Resolution and Role Derivation
The scope resolver loads the staff record and their assignments for the current academic session. It derives three conceptual roles:

- **General staff**: No assignments; limited to profile and announcements.
- **Class teacher**: Full access to one or more classes, including all subjects, students, results, and related tools.
- **Subject teacher**: Access only to specific class/subject pairs.

The resolver returns:
- Raw staff record and session identifier.
- Lists of classes where the user is a class teacher.
- List of class/subject pairs for subject teaching.
- All classes associated with the user.
- Helper functions:
  - `isClassTeacherOf(class)`
  - `subjectsOf(class)` returning null for full access or a list of subjects
  - `mayTeach(class, subject)`

Normalization helpers ensure consistent comparisons across different schema spellings.

```mermaid
flowchart TD
Start(["Start fetchStaffScope"]) --> LoadStaff["Load staff by email"]
LoadStaff --> HasStaff{"Staff found?"}
HasStaff --> |No| ReturnNull["Return null"]
HasStaff --> |Yes| LoadSession["Read current session"]
LoadSession --> LoadAssignments["Read jmis_staff_assignments"]
LoadAssignments --> FilterBySession["Filter legacy or matching session"]
FilterBySession --> ComputeRoles["Compute classTeacherClasses, subjectPairs, allClasses"]
ComputeRoles --> BuildHelpers["Build isClassTeacherOf, subjectsOf, mayTeach"]
BuildHelpers --> ReturnScope["Return scope object"]
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

### Permission Calculation Logic
Permission decisions are made using the computed scope:

- Class teachers can access all subjects within their assigned classes.
- Subject teachers can access only their assigned subject(s) within their assigned class(es).
- General staff cannot perform teaching operations; they see restricted UI and cannot upload results or create CBT sessions.

The `guardWrite` function enforces table-specific rules:
- Results: Must belong to an assigned class.
- CBT tables: Must match an allowed class/subject pair.
- Announcements: Target must be “all staff” or an assigned class; author must match the signed-in user.
- Notes, assignments, lesson plans, scheme of work: Must target an allowed class/subject pair.
- Participation and student reviews: Must match an allowed class/subject pair.
- Attendance: Only class teachers may take attendance for a class.

```mermaid
flowchart TD
Enter(["guardWrite(scope, table, rows)"]) --> CheckGeneral{"General staff?"}
CheckGeneral --> |Yes| DenyGeneral["Deny — no class assignment"]
CheckGeneral --> |No| Normalize["Normalize class/subject strings"]
Normalize --> TableSwitch{"Table type"}
TableSwitch --> |Results| CheckResultClass["Check row class is assigned"]
TableSwitch --> |CBT| CheckCBTPair["Check class/subject pair"]
TableSwitch --> |Announcements| CheckAudience["Validate audience and author"]
TableSwitch --> |Notes/Assignments/LessonPlans/SchemeOfWork| CheckResourcePair["Validate class/subject pair"]
TableSwitch --> |Participation/Reviews| CheckPair["Validate class/subject pair"]
TableSwitch --> |Attendance| CheckClassTeacher["Must be class teacher"]
TableSwitch --> |Other| AllowDefault["Allow default pages to validate"]
CheckResultClass --> ResultOK{"Allowed?"}
CheckCBTPair --> CBTOK{"Allowed?"}
CheckAudience --> AnnOK{"Allowed?"}
CheckResourcePair --> ResOK{"Allowed?"}
CheckPair --> PairOK{"Allowed?"}
CheckClassTeacher --> AttOK{"Allowed?"}
ResultOK --> |Yes| Pass["Pass"]
ResultOK --> |No| Fail["Fail with reason"]
CBTOK --> |Yes| Pass
CBTOK --> |No| Fail
AnnOK --> |Yes| Pass
AnnOK --> |No| Fail
ResOK --> |Yes| Pass
ResOK --> |No| Fail
PairOK --> |Yes| Pass
PairOK --> |No| Fail
AttOK --> |Yes| Pass
AttOK --> |No| Fail
AllowDefault --> Pass
```

**Diagram sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Class/Subject Assignment Mapping
The assignment mapping is derived from `jmis_staff_assignments`:
- Rows with `assignment_type = "class_teacher"` grant full access to the listed class.
- Rows with `assignment_type = "subject_teacher"` grant access to a specific subject within a specific class.
- Legacy rows without an academic session remain valid if no current session is set.
- Current session filtering ensures only relevant assignments apply.

Normalization functions remove spaces and punctuation to compare class and subject names consistently across different schema formats.

```mermaid
erDiagram
STAFF {
int id PK
string name
string staff_no
string designation
string department
string email UK
string phone
string address
string class_assigned
jsonb subjects
string profile_pic
enum status
uuid auth_user_id
}
ASSIGNMENT {
int id PK
int staff_id FK
string class
string subject
enum assignment_type
string academic_session
}
SETTINGS {
string session
}
STAFF ||--o{ ASSIGNMENT : "has"
```

**Diagram sources**
- [scope.js:10-11](file://src/utils/scope.js#L10-L11)
- [scope.js:31-47](file://src/utils/scope.js#L31-L47)

**Section sources**
- [scope.js:31-47](file://src/utils/scope.js#L31-L47)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)

### Dynamic Access Control via Shell Context
The shell resolves scope once per login and publishes it through React context. Navigation items are filtered based on whether the user has teaching privileges or class teacher privileges.

- Teaching privilege is true when the user has any assignment.
- Class teacher privilege is true when the user has at least one class teacher assignment or any class assignment.
- Suspended or blocked accounts are handled explicitly.

```mermaid
sequenceDiagram
participant Shell as "StaffShell"
participant Scope as "scope.js"
participant Guard as "writeGuard.js"
participant UI as "Pages"
Shell->>Scope : fetchStaffScope(email)
Scope-->>Shell : scope
Shell->>Guard : setActiveScope(scope)
Shell->>Guard : installWriteGuard()
Shell-->>UI : Provider value { scope, signOut, reload }
UI->>UI : Filter nav by need="teaching"/"classTeacher"
```

**Diagram sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [StaffShell.jsx:173-179](file://src/components/StaffShell.jsx#L173-L179)
- [writeGuard.js:15-17](file://src/utils/writeGuard.js#L15-L17)

**Section sources**
- [StaffShell.jsx:57-100](file://src/components/StaffShell.jsx#L57-L100)
- [StaffShell.jsx:173-179](file://src/components/StaffShell.jsx#L173-L179)

### UI-Level Selector Pruning with ScopeGate
`ScopeGate` wraps sensitive pages (such as results and CBT questions) to hide or disable selector options outside the user’s scope. It does not alter the underlying page logic; it only prevents users from selecting invalid combinations.

Behavior:
- If the user is general staff, show a restricted message.
- Otherwise, prune `<select>` and `<datalist>` entries based on allowed classes and subject pairs.
- Use normalization to handle inconsistent naming.
- Display a scoped access note listing allowed classes and subjects.

```mermaid
flowchart TD
Init(["ScopeGate mount"]) --> HasScope{"Scope available?"}
HasScope --> |No| NullRender["Render nothing"]
HasScope --> |Yes| IsGeneral{"General staff?"}
IsGeneral --> |Yes| ShowRestricted["Show restricted message"]
IsGeneral --> |No| BuildSets["Build allowed classes, pair keys, class teacher set"]
BuildSets --> PruneSelects["Prune select/datalist options"]
PruneSelects --> ObserveChanges["Observe DOM mutations"]
ObserveChanges --> RenderChildren["Render children with scope note"]
```

**Diagram sources**
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [ScopeGate.jsx:71-94](file://src/components/ScopeGate.jsx#L71-L94)

**Section sources**
- [ScopeGate.jsx:14-67](file://src/components/ScopeGate.jsx#L14-L67)
- [ScopeGate.jsx:71-94](file://src/components/ScopeGate.jsx#L71-L94)

### Network-Level Write Protection
The write guard installs a patch over Supabase’s `insert`, `update`, and `upsert` methods. Before sending a request, it calls `guardWrite` with the active scope, table URL, and payload. If denied, it returns a PostgREST-shaped error so existing error handling continues to work.

```mermaid
sequenceDiagram
participant Page as "Page"
participant Supa as "Supabase Client"
participant WG as "writeGuard.js"
participant Scope as "scope.js"
Page->>Supa : insert/update/upsert(rows)
Supa->>WG : Patched method
WG->>Scope : guardWrite(activeScope, url, rows)
Scope-->>WG : { ok, reason }
alt Allowed
WG-->>Supa : Continue original chain
else Denied
WG-->>Supa : Resolve with error shape
end
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

### Role Helpers and Non-Teaching Features
For features unrelated to class/subject scope, `authUtils` provides role checks:
- Admin, teacher, secretary, developer roles.
- Built-in developer emails always count as developers.
- Attendance-taking permissions allow admins, teachers, and developers.
- Staff attendance management is restricted to admins and developers.

These helpers are useful for protecting administrative dashboards or specialized tools.

**Section sources**
- [authUtils.js:15-56](file://src/utils/authUtils.js#L15-L56)

### Subject Utilities and Normalization
Subject utilities provide:
- Abbreviation and expansion mappings.
- Standardized remarks and grade-to-remark mappings.
- Subject normalization to canonical forms.
- School subject lists per class level.

While not directly part of the permission engine, these utilities support consistent subject comparison and display across pages.

**Section sources**
- [subjectUtils.js:103-185](file://src/utils/subjectUtils.js#L103-L185)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

### Example: Protected Route Implementation
A protected route wraps the underlying page component with `ScopeGate`. This ensures selectors are limited to the user’s scope while leaving the page logic unchanged.

Example pattern:
- Import the page component.
- Import `ScopeGate`.
- Return `<ScopeGate><PageComponent /></ScopeGate>`.

**Section sources**
- [cbt_questions page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)

### Example: Conditional UI Rendering Based on Roles
Pages can read `scope` from `StaffContext` and render differently depending on role:
- General staff: Show empty state or restricted message.
- Class teacher: Show cards for each class with full access indicators.
- Subject teacher: Show cards for each class/subject pair with limited access indicators.

The `MyClasses` component demonstrates this pattern by rendering class cards and subject cards based on `classTeacherClasses` and `subjectPairs`.

**Section sources**
- [MyClasses.jsx:11-60](file://src/pages_components/MyClasses.jsx#L11-L60)

### Example: Custom Permission Checks
Pages can use scope helpers to validate actions before submitting:
- Use `mayTeach(class, subject)` to check if a user may operate on a given class/subject pair.
- Use `isClassTeacherOf(class)` to restrict attendance or class-only features.
- Combine with toast notifications to inform users when an action is outside their scope.

Examples in the codebase include validation in participation, reviews, lesson plans, and attendance pages.

**Section sources**
- [scope.js:57-66](file://src/utils/scope.js#L57-L66)

## Dependency Analysis
The permissions system has clear dependencies:

- `StaffShell` depends on `scope.js` for scope resolution and `writeGuard.js` for network protection.
- `ScopeGate` depends on `scope.js` for normalization and scope data.
- `writeGuard.js` depends on `scope.js` for `guardWrite`.
- Pages depend on `StaffContext` for scope and may use `authUtils` for role checks.
- Subject utilities are used across pages for consistent subject handling.

```mermaid
graph LR
Shell["StaffShell.jsx"] --> Scope["scope.js"]
Shell --> WG["writeGuard.js"]
Gate["ScopeGate.jsx"] --> Scope
WG --> Scope
Pages["Pages"] --> Shell
Pages --> Auth["authUtils.js"]
Pages --> Subj["subjectUtils.js"]
```

**Diagram sources**
- [StaffShell.jsx:7-8](file://src/components/StaffShell.jsx#L7-L8)
- [ScopeGate.jsx:5](file://src/components/ScopeGate.jsx#L5)
- [writeGuard.js:9](file://src/utils/writeGuard.js#L9)
- [authUtils.js:1-11](file://src/utils/authUtils.js#L1-L11)
- [subjectUtils.js:1-34](file://src/utils/subjectUtils.js#L1-L34)

**Section sources**
- [StaffShell.jsx:7-8](file://src/components/StaffShell.jsx#L7-L8)
- [ScopeGate.jsx:5](file://src/components/ScopeGate.jsx#L5)
- [writeGuard.js:9](file://src/utils/writeGuard.js#L9)
- [authUtils.js:1-11](file://src/utils/authUtils.js#L1-L11)
- [subjectUtils.js:1-34](file://src/utils/subjectUtils.js#L1-L34)

## Performance Considerations
- Scope resolution occurs once per login in the shell, minimizing repeated database queries.
- Normalization helpers avoid expensive string comparisons by precomputing sets for allowed classes and pairs in `ScopeGate`.
- The write guard patches Supabase methods once and avoids redundant checks by caching the active scope.
- Academic session filtering reduces assignment payloads to relevant rows.

Recommendations:
- Keep scope resolution centralized in the shell.
- Avoid re-fetching scope in individual pages unless necessary.
- Use normalization helpers consistently to prevent mismatched comparisons.
- Prefer helper functions like `mayTeach` and `isClassTeacherOf` for readable and maintainable checks.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- **No staff record found**: Occurs when the logged-in email has no matching staff row. The shell signs the user out and shows an error.
- **Account blocked or suspended**: The shell displays appropriate messages and restricts access.
- **Selectors show unexpected options**: Ensure normalization helpers are used and that class/subject names match schema conventions.
- **Writes blocked unexpectedly**: Verify the user’s assignments and that the target table matches expected fields (e.g., `studentClass` vs `class`).
- **Announcements fail validation**: Confirm the audience is either “all_staff” or a class the user teaches, and that the author matches the signed-in user.

Useful checks:
- Inspect the scope object in the shell context to verify `isGeneral`, `classTeacherClasses`, `subjectPairs`, and `allClasses`.
- Review `guardWrite` reasons for denied operations.
- Confirm academic session settings align with assignment records.

**Section sources**
- [StaffShell.jsx:72-90](file://src/components/StaffShell.jsx#L72-L90)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
The role-based permissions system combines scope resolution, UI-level selector pruning, and network-level write protection to enforce precise access control. It distinguishes between general staff, class teachers, and subject teachers, deriving permissions from staff profiles and assignments for the current academic session. The shell centralizes scope resolution and context distribution, while `ScopeGate` and `writeGuard` provide layered enforcement. Role helpers and subject utilities support broader feature access and consistent data handling. By following the patterns documented here, new features can integrate safely with the existing permissions model.

[No sources needed since this section summarizes without analyzing specific files]