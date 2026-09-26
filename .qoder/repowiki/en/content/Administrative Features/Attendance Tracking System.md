# Attendance Tracking System

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/attendance/page.jsx)
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [auditLog.js](file://src/api/auditLog.js)
- [Attendance.css](file://src/styles/Attendance.css)
- [Result.jsx](file://src/pages_components/Result.jsx)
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
This document explains the staff-side classroom attendance tracking system. It covers how teachers load their class roster, mark daily attendance as present, absent, or late, save records with upsert semantics, and view live statistics. It also documents the permission model that restricts attendance marking to class teachers, search and filtering behavior, audit logging integration, error handling, and responsive UI patterns.

The system is implemented as a Next.js client component under the staff portal route, backed by Supabase for data access and persistence.

## Project Structure
The attendance feature is exposed through a Next.js route that renders a reusable page component:

- Route entry point: `app/(staff)/attendance/page.jsx`
- Main page implementation: `src/pages_components/StaffAttendancePage.jsx`
- Shared shell and context: `src/components/StaffShell.jsx`
- Permission helpers: `src/utils/scope.js`
- Database client: `src/supabaseClient.js`
- Audit logging helper: `src/api/auditLog.js`
- Styles: `src/styles/Attendance.css`

```mermaid
graph TB
Route["Next.js Route<br/>app/(staff)/attendance/page.jsx"] --> Page["Staff Attendance Page<br/>src/pages_components/StaffAttendancePage.jsx"]
Page --> Shell["Staff Shell & Context<br/>src/components/StaffShell.jsx"]
Page --> Scope["Scope Helpers<br/>src/utils/scope.js"]
Page --> DB["Supabase Client<br/>src/supabaseClient.js"]
Page --> Audit["Audit Logger<br/>src/api/auditLog.js"]
Page --> Styles["Attendance Styles<br/>src/styles/Attendance.css"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/attendance/page.jsx#L1-L7)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/attendance/page.jsx#L1-L7)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)

## Core Components
- Staff Attendance Page: Provides the classroom register UI for selecting a class and date, loading the student roster, marking attendance, searching students, saving changes, and displaying summary statistics.
- Staff Shell and Context: Supplies authenticated user context, navigation gating, and scope information such as assigned classes and permissions.
- Scope Utilities: Derives teacher roles from database assignments, normalizes class names, and enforces write permissions per table.
- Supabase Client: Initializes the Supabase connection using environment variables.
- Audit Logger: Records staff actions into an audit log table without blocking the UI.
- Styles: Theme-aware CSS for cards, tables, badges, and responsive layouts.

Key responsibilities:
- Load roster from `jmis_student`.
- Load existing attendance for the selected class and date from `jmis_attendance`.
- Maintain local state for marks (`present`, `absent`, `late`).
- Validate that only class teachers can save attendance.
- Upsert attendance rows keyed by `student_name,class,date`.
- Log successful saves to the audit trail.
- Render responsive UI with search and stats.

**Section sources**
- [StaffAttendancePage.jsx:16-169](file://src/pages_components/StaffAttendancePage.jsx#L16-L169)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:10-67](file://src/utils/scope.js#L10-L67)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [auditLog.js:10-42](file://src/api/auditLog.js#L10-L42)
- [Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

## Architecture Overview
The attendance flow integrates routing, UI state, permissions, database queries, and audit logging.

```mermaid
sequenceDiagram
participant User as "Teacher"
participant Route as "Route page.jsx"
participant Page as "StaffAttendancePage.jsx"
participant Shell as "StaffShell.jsx"
participant Scope as "scope.js"
participant DB as "Supabase"
participant Audit as "auditLog.js"
User->>Route : Navigate to /attendance
Route->>Page : Render <Page />
Page->>Shell : Read StaffContext (classTeacherClasses, staff)
Page->>DB : Load jmis_student + jmis_attendance(class,date)
DB-->>Page : Roster + existing marks
Page->>Page : Compute visible list (search filter)
User->>Page : Select status per student
User->>Page : Click Save
Page->>Scope : isClassTeacherOf(cls)
Scope-->>Page : true/false
alt Authorized
Page->>DB : upsert jmis_attendance(student_name,class,date,status,...)
DB-->>Page : success/error
Page->>Audit : logAction(action="class_attendance_save", details={class,date,pupils})
Audit-->>DB : insert jmis_auditlogs (fire-and-forget)
Page-->>User : Success toast
else Unauthorized
Page-->>User : Error toast
end
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/attendance/page.jsx#L1-L7)
- [StaffAttendancePage.jsx:27-80](file://src/pages_components/StaffAttendancePage.jsx#L27-L80)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:41-67](file://src/utils/scope.js#L41-L67)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Classroom Attendance Page
Responsibilities:
- Initialize default class and date.
- Load student roster and existing attendance when class or date changes.
- Allow marking each student as present, absent, or late.
- Enforce class teacher permission before saving.
- Persist attendance via upsert on conflict key `student_name,class,date`.
- Record audit event after successful save.
- Provide search filtering and live statistics.

State management:
- `cls`: selected class.
- `date`: selected date.
- `students`: filtered roster for the selected class.
- `marks`: mapping of student name to status.
- `loading`, `saving`: UI flags.
- `search`: text filter.

Data flows:
- On mount or selection change, fetch all students and attendance for the selected class/date.
- Filter roster by normalized class name.
- Build marks map from existing attendance; default to present if no record exists.
- On save, build payload including `recorded_by` and `method`, then upsert.

Error handling:
- Display toast errors for failed loads and saves.
- Guard against saving without a loaded roster.
- Prevent unauthorized users from saving attendance.

UI features:
- Class selector dropdown.
- Date picker.
- Search input.
- Refresh button.
- Summary pill showing counts for present, absent, and late.
- Responsive table layout.

```mermaid
flowchart TD
Start(["Load Attendance Page"]) --> Init["Initialize cls, date, empty marks"]
Init --> Fetch["Fetch jmis_student and jmis_attendance(class,date)"]
Fetch --> FilterRoster["Filter roster by normalized class"]
FilterRoster --> BuildMarks["Build marks map from existing records"]
BuildMarks --> Render["Render table with search and stats"]
Render --> Mark["User selects present/absent/late"]
Mark --> SaveCheck{"Authorized class teacher?"}
SaveCheck --> |No| ShowError["Show error toast"]
SaveCheck --> |Yes| Upsert["Upsert jmis_attendance onConflict(student_name,class,date)"]
Upsert --> Audit["logAction(class_attendance_save)"]
Audit --> Success["Show success toast"]
ShowError --> End(["End"])
Success --> End
```

**Diagram sources**
- [StaffAttendancePage.jsx:27-80](file://src/pages_components/StaffAttendancePage.jsx#L27-L80)
- [StaffAttendancePage.jsx:82-91](file://src/pages_components/StaffAttendancePage.jsx#L82-L91)
- [StaffAttendancePage.jsx:107-169](file://src/pages_components/StaffAttendancePage.jsx#L107-L169)

**Section sources**
- [StaffAttendancePage.jsx:16-169](file://src/pages_components/StaffAttendancePage.jsx#L16-L169)

### Permission System and Scope
The permission model derives from staff assignments:
- `class_teacher` assignments grant full access to a specific class.
- `subject_teacher` assignments grant subject-specific access.
- No assignments result in general staff mode.

Relevant behaviors:
- Navigation hides Attendance unless the user has class assignments.
- Attendance page reads `classTeacherClasses` to populate the class selector.
- Save operation checks `isClassTeacherOf(cls)` and normalizes class names.
- Write guard in scope utilities explicitly restricts writes to `jmis_attendance` to class teachers.

Normalization:
- `normCls` removes spaces and punctuation and lowercases class names to ensure consistent comparisons across tables.

```mermaid
classDiagram
class Scope {
+staff
+session
+assignments
+classTeacherClasses
+subjectPairs
+allClasses
+isGeneral
+isClassTeacherOf(cls) bool
+subjectsOf(cls)
+mayTeach(cls, subject) bool
}
class StaffAttendancePage {
+cls
+date
+students
+marks
+load()
+save()
}
class StaffShell {
+StaffContext
+NAV
}
StaffAttendancePage --> Scope : "uses isClassTeacherOf, normCls"
StaffShell --> Scope : "builds scope from jmis_staff_assignments"
```

**Diagram sources**
- [scope.js:10-67](file://src/utils/scope.js#L10-L67)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [StaffAttendancePage.jsx:17-25](file://src/pages_components/StaffAttendancePage.jsx#L17-L25)
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)

**Section sources**
- [scope.js:10-67](file://src/utils/scope.js#L10-L67)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)

### Data Persistence and Upsert Strategy
Persistence uses Supabase’s upsert with a conflict target:
- Conflict key: `student_name,class,date`.
- Payload includes:
  - `student_id` (optional),
  - `student_name`,
  - `class`,
  - `date`,
  - `status` (present/absent/late),
  - `recorded_by` (teacher email),
  - `method` ("class").

This ensures re-saving updates existing records rather than duplicating them.

```mermaid
flowchart TD
Prepare["Prepare payload array"] --> Upsert["supabase.from('jmis_attendance').upsert(payload,<br/>onConflict='student_name,class,date')"]
Upsert --> Result{"error?"}
Result --> |Yes| ToastErr["toast.error(error.message)"]
Result --> |No| Audit["logAction(...)"]
Audit --> ToastOk["toast.success(...)"]
```

**Diagram sources**
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

**Section sources**
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)

### Student Roster Loading and Filtering
Roster loading:
- Fetches all students from `jmis_student`.
- Filters to those whose normalized class matches the selected class.

Existing attendance loading:
- Queries `jmis_attendance` for matching class and date.
- Builds a map of `student_name -> status`.

Search filtering:
- Filters displayed students by lowercase substring match on name.

Statistics:
- Computes counts of present, absent, and late from current marks.

```mermaid
flowchart TD
Load["Click Refresh or change class/date"] --> QueryAll["Query jmis_student"]
QueryAll --> QueryDay["Query jmis_attendance(class,date)"]
QueryDay --> MapStatus["Map student_name -> status"]
MapStatus --> FilterVisible["Apply search filter"]
FilterVisible --> Stats["Compute present/absent/late counts"]
```

**Diagram sources**
- [StaffAttendancePage.jsx:32-51](file://src/pages_components/StaffAttendancePage.jsx#L32-L51)
- [StaffAttendancePage.jsx:82-91](file://src/pages_components/StaffAttendancePage.jsx#L82-L91)

**Section sources**
- [StaffAttendancePage.jsx:32-51](file://src/pages_components/StaffAttendancePage.jsx#L32-L51)
- [StaffAttendancePage.jsx:82-91](file://src/pages_components/StaffAttendancePage.jsx#L82-L91)

### QR-Based Check-In/Out Clarification
The attendance page comment clarifies that QR-based sign-in/out is handled by the admin dashboard and mobile app, not this classroom register. The classroom register focuses on manual daily attendance marking by class teachers.

If you need QR check-in/out integration here, it would require additional components for camera access, QR scanning, and session state management beyond the current implementation.

**Section sources**
- [StaffAttendancePage.jsx:12-15](file://src/pages_components/StaffAttendancePage.jsx#L12-L15)

### Statistical Reporting Features
Current reporting:
- Live summary pill shows counts for present, absent, and late for the selected class and date.
- The results page references attendance data for term-based reporting, indicating broader usage of `jmis_attendance` elsewhere in the application.

For extended reporting (e.g., per-student attendance history, exportable reports), additional views and queries would be needed.

**Section sources**
- [StaffAttendancePage.jsx:82-86](file://src/pages_components/StaffAttendancePage.jsx#L82-L86)
- [Result.jsx:375-404](file://src/pages_components/Result.jsx#L375-L404)

### Responsive UI Design Patterns
Styles provide:
- Theme-aware variables for colors and backgrounds.
- Card-based layout with headers and bodies.
- Responsive grid and table wrappers.
- Badge styles for statuses and methods.
- Form control styling with focus states.
- Media queries for smaller screens.

These patterns ensure usability across devices while maintaining visual consistency.

**Section sources**
- [Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

## Dependency Analysis
The attendance feature depends on several modules:

- Route delegates rendering to the page component.
- Page consumes StaffContext for permissions and user info.
- Page uses scope helpers for class normalization and permission checks.
- Page interacts with Supabase for reading/writing attendance and student data.
- Page logs actions via the audit logger.
- Styles are applied globally within the page.

```mermaid
graph LR
Page["StaffAttendancePage.jsx"] --> Context["StaffShell.jsx (StaffContext)"]
Page --> Scope["scope.js"]
Page --> DB["supabaseClient.js"]
Page --> Audit["auditLog.js"]
Page --> CSS["Attendance.css"]
```

**Diagram sources**
- [StaffAttendancePage.jsx:1-10](file://src/pages_components/StaffAttendancePage.jsx#L1-L10)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:10-67](file://src/utils/scope.js#L10-L67)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

**Section sources**
- [StaffAttendancePage.jsx:1-10](file://src/pages_components/StaffAttendancePage.jsx#L1-L10)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:10-67](file://src/utils/scope.js#L10-L67)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

## Performance Considerations
- Concurrent queries: The page loads students and attendance concurrently using Promise.all to reduce latency.
- Local state minimization: Marks are stored in a simple object keyed by student name for O(1) updates.
- Memoized computations: Statistics and visible list are memoized to avoid unnecessary recalculations.
- Upsert strategy: Using a conflict key prevents duplicate rows and reduces storage growth.
- Fire-and-forget audit logging: Audit inserts do not block UI operations.

Potential optimizations:
- Paginate or virtualize large rosters if class sizes grow significantly.
- Debounce search input to reduce re-renders.
- Cache recent attendance data locally to minimize repeated queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Empty class list: If the user has no class assignments, the Attendance route is hidden and the page displays an informational message directing users to gate sign-in/out on the dashboard.
- Load failures: Network or query errors display a toast with the error message.
- Save failures: Upsert errors are caught and shown via toast; audit logging continues independently.
- Unauthorized save attempts: Non-class teachers receive an error toast and cannot save attendance.
- Audit logging failures: Failures are logged to console but do not affect the save flow.

Operational tips:
- Ensure environment variables for Supabase are configured correctly.
- Verify that `jmis_attendance` has the expected columns (`student_name`, `class`, `date`, `status`, `recorded_by`, `method`) and the conflict constraint.
- Confirm that staff assignments include `class_teacher` entries for the intended classes.

**Section sources**
- [StaffAttendancePage.jsx:32-47](file://src/pages_components/StaffAttendancePage.jsx#L32-L47)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [StaffAttendancePage.jsx:95-105](file://src/pages_components/StaffAttendancePage.jsx#L95-L105)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Conclusion
The attendance tracking system provides a focused classroom register for class teachers to mark daily attendance, persist records safely with upsert semantics, and maintain an audit trail. Permissions are enforced at both the UI and utility levels to ensure only authorized teachers can modify attendance. The interface is responsive and theme-aware, with clear feedback for user actions and errors. While QR-based check-in/out is outside the scope of this page, the architecture supports future enhancements for richer reporting and real-time synchronization.

[No sources needed since this section summarizes without analyzing specific files]