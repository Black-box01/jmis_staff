# Write Guard Security System

<cite>
**Referenced Files in This Document**
- [writeGuard.js](file://src/utils/writeGuard.js)
- [scope.js](file://src/utils/scope.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [results page.jsx](file://app/(staff)/results/page.jsx)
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
This document explains the write guard security system that protects database mutations in the staff portal. The system enforces staff role and assignment-based permissions before any insert, update, or upsert operation reaches the database. It combines:
- A client-side scope resolver that loads a staff member’s assignments for the current academic session.
- A UI-level filter that hides out-of-scope options from forms.
- A network-level write guard that intercepts Supabase mutation calls and rejects unauthorized payloads.

The goal is to prevent unauthorized data modifications while keeping existing page logic unchanged. Permission denials are surfaced to users through toast notifications and structured error objects so application code can handle them consistently.

## Project Structure
The write guard spans three layers:
- Shell initialization: resolves staff scope and installs the write guard once authenticated.
- Scope utilities: compute allowed classes/subjects and implement permission rules.
- Write guard patching: wraps Supabase builder methods to enforce checks before execution.

```mermaid
graph TB
subgraph "UI Layer"
ResultsPage["Results Page"]
ScopeGate["ScopeGate Wrapper"]
end
subgraph "Runtime Layer"
StaffShell["StaffShell"]
WriteGuard["Write Guard (patched Supabase)"]
ScopeUtils["Scope Utilities"]
end
subgraph "Data Layer"
Supabase["Supabase Client"]
Database["Database Tables"]
end
ResultsPage --> ScopeGate
ScopeGate --> StaffShell
StaffShell --> WriteGuard
WriteGuard --> ScopeUtils
WriteGuard --> Supabase
Supabase --> Database
```

**Diagram sources**
- [results page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffShell.jsx:57-100](file://src/components/StaffShell.jsx#L57-L100)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [results page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffShell.jsx:57-100](file://src/components/StaffShell.jsx#L57-L100)
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Core Components
- Write guard installer: patches Supabase builder methods to validate mutations against the active staff scope.
- Scope resolver: loads staff profile and assignments, computes allowed classes and subjects, and exposes helpers.
- Scope gate UI wrapper: prunes form options to only show allowed values for verbatim-copied pages.
- Staff shell: authenticates users, resolves scope, sets active scope, and installs the write guard.

Key responsibilities:
- Prevent out-of-scope writes at runtime.
- Provide clear denial reasons to users.
- Keep existing page logic intact by returning chainable builders with safe errors.

**Section sources**
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [scope.js:13-134](file://src/utils/scope.js#L13-L134)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)

## Architecture Overview
The write guard architecture follows a layered defense model:
1. Authentication and scope resolution occur in the shell.
2. The active scope is set globally for the guard.
3. The guard patches Supabase builder methods to intercept mutations.
4. Permission rules evaluate each mutation payload against the active scope.
5. Unauthorized mutations are blocked and return structured errors; authorized mutations proceed normally.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Results Page"
participant Gate as "ScopeGate"
participant Shell as "StaffShell"
participant Guard as "Write Guard"
participant Scope as "Scope Utils"
participant DB as "Supabase/DB"
User->>Page : Open results page
Page->>Gate : Render with scope restrictions
Gate->>Shell : Use context (already resolved)
User->>Page : Submit result upload
Page->>DB : supabase.from("jmis_result").insert(rows)
DB-->>Guard : Patched insert called
Guard->>Scope : guardWrite(scope, table, rows)
Scope-->>Guard : { ok : true/false, reason }
alt Allowed
Guard-->>DB : Proceed with original builder
DB-->>Page : Success response
else Denied
Guard-->>Page : Return builder with error object
Page-->>User : Show toast + handle error
end
```

**Diagram sources**
- [results page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Detailed Component Analysis

### Write Guard Installer
The installer patches the prototype of the Supabase query builder to intercept insert, update, and upsert calls. For each call:
- It invokes the original method to obtain a chainable builder.
- If an active scope exists, it evaluates the mutation using the scope guard.
- On denial, it displays a user-facing toast and replaces the builder’s then behavior to resolve with a PostgREST-shaped error object.
- On approval, it returns the original builder unchanged.

Security enforcement mechanisms:
- Active scope must be set before guarding takes effect.
- Denial reasons are preserved in the error object for consistent handling.
- The guard does not alter successful flows; existing await patterns continue to work.

Error handling characteristics:
- Toast messages inform users when actions are outside their assignment.
- Errors include a standardized structure with message, code, and a flag indicating scope blockage.

```mermaid
flowchart TD
Start(["installWriteGuard"]) --> CheckInstalled{"Already installed?"}
CheckInstalled --> |Yes| End(["Return"])
CheckInstalled --> |No| PatchMethods["Patch insert/update/upsert on builder prototype"]
PatchMethods --> CallOriginal["Call original method to get builder"]
CallOriginal --> HasScope{"Active scope present?"}
HasScope --> |No| ReturnBuilder["Return original builder"]
HasScope --> |Yes| Evaluate["guardWrite(scope, table, rows)"]
Evaluate --> Allowed{"Check.ok?"}
Allowed --> |Yes| ReturnBuilder
Allowed --> |No| BlockFlow["Show toast<br/>Replace builder.then with safe error"]
BlockFlow --> ReturnBuilder
ReturnBuilder --> End
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

**Section sources**
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)

### Scope Utilities and Permission Rules
The scope utilities compute a staff member’s permissions based on:
- Staff profile row.
- Current academic session.
- Assignments for class teacher or subject teacher roles.

Permission evaluation includes:
- Normalization of class and subject names across schema inconsistencies.
- Role-specific rules per table:
  - Results: allow if the student class is assigned.
  - CBT tables: allow if the class/subject pair is assigned.
  - Announcements: allow targeting all staff or one assigned class; enforce created_by ownership.
  - Notes/assignments/lesson plans/scheme of work: require valid class and subject pair.
  - Participation/reviews: require valid class/subject pair.
  - Attendance: restrict to class teachers only.
  - Audit logs and attendance tracking: bypassed for logging and self-record gating.

Complexity considerations:
- Each mutation iterates over the rows array and applies normalization and matching logic.
- Class and subject comparisons use normalized strings to avoid formatting mismatches.

```mermaid
flowchart TD
Start(["guardWrite(scope, table, rows)"]) --> ValidateScope{"Scope exists and not general?"}
ValidateScope --> |No| DenyGeneral["Return denied: no class assignment"]
ValidateScope --> |Yes| IterateRows["Iterate rows"]
IterateRows --> BypassTables{"Table bypassed?"}
BypassTables --> |Yes| NextRow["Next row"]
BypassTables --> |No| TableRules{"Apply table-specific rules"}
TableRules --> ResultAllowed{"All rows allowed?"}
ResultAllowed --> |Yes| Allow["Return ok"]
ResultAllowed --> |No| Deny["Return denied with reason"]
NextRow --> IterateRows
```

**Diagram sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Staff Shell Integration
The shell performs authentication, resolves staff scope, and installs the write guard:
- Resolves session and fetches staff scope.
- Handles blocked/suspended states and redirects accordingly.
- Sets the active scope via the write guard API.
- Installs the write guard once scope is ready.

Integration points:
- Uses the scope resolver to populate allowed classes and subjects.
- Provides global context for UI components to render scoped navigation and content.

**Section sources**
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [StaffShell.jsx:115-120](file://src/components/StaffShell.jsx#L115-L120)

### ScopeGate UI Wrapper
The ScopeGate component enhances UX by hiding out-of-scope options in forms:
- Observes select and datalist elements.
- Hides/disables options whose class or subject falls outside the staff assignment.
- Displays a restricted notice for general staff without assignments.

This layer reduces accidental misuse but is not a substitute for the network-level guard.

**Section sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)

### Results Page Example
The results route demonstrates how a verbatim-copied admin page integrates with the guard:
- Wraps the page with ScopeGate to limit selectors.
- Relies on the write guard to defensively reject out-of-scope uploads even if UI filters are bypassed.

**Section sources**
- [results page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)

## Dependency Analysis
The write guard depends on:
- Supabase client for mutation interception.
- Scope utilities for permission evaluation.
- React Toastify for user feedback.
- Staff shell for lifecycle management and scope activation.

```mermaid
graph LR
WriteGuard["writeGuard.js"] --> Scope["scope.js"]
WriteGuard --> SupabaseClient["supabaseClient.js"]
WriteGuard --> Toast["react-toastify"]
StaffShell["StaffShell.jsx"] --> WriteGuard
StaffShell --> Scope
ScopeGate["ScopeGate.jsx"] --> Scope
ResultsPage["results page.jsx"] --> ScopeGate
```

**Diagram sources**
- [writeGuard.js:8-10](file://src/utils/writeGuard.js#L8-L10)
- [StaffShell.jsx:6-9](file://src/components/StaffShell.jsx#L6-L9)
- [ScopeGate.jsx:3-5](file://src/components/ScopeGate.jsx#L3-L5)
- [results page.jsx:3-4](file://app/(staff)/results/page.jsx#L3-L4)

**Section sources**
- [writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [StaffShell.jsx:1-100](file://src/components/StaffShell.jsx#L1-L100)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [results page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)

## Performance Considerations
- Prototype patching occurs once during shell initialization, minimizing overhead.
- Permission checks run synchronously before sending requests, avoiding unnecessary network calls for denied mutations.
- Row iteration and normalization add minimal CPU cost compared to network latency.
- Avoid excessive large-batch mutations where possible; batching increases the number of checks per request.
- Logging-related tables are explicitly bypassed to reduce check overhead for audit operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No active scope: Ensure the shell has resolved staff scope and called setActiveScope before rendering guarded pages.
- Unexpected denials: Verify that the payload contains correct class/subject fields and that normalization matches schema values.
- Toast messages appear: Inspect the denial reason provided by the guard; adjust payload or assignments accordingly.
- Existing error handling breaks: Confirm that mutation calls handle the structured error object returned by the patched builder.

Operational tips:
- Use toast messages to guide users when actions are outside their assignment.
- Log denial reasons for auditing purposes if required by policy.
- Keep scope assignments up-to-date for the current academic session.

**Section sources**
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Conclusion
The write guard security system provides robust protection against unauthorized database mutations by enforcing staff role and assignment-based permissions at runtime. It integrates seamlessly with existing pages, offers clear user feedback, and maintains compatibility with standard Supabase mutation patterns. Combined with UI-level filtering and shell-managed scope resolution, it ensures compliance with staff permissions while preserving performance and developer ergonomics.

[No sources needed since this section summarizes without analyzing specific files]