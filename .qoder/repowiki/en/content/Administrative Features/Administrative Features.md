# Administrative Features

<cite>
**Referenced Files in This Document**
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
- [StaffStudents.jsx](file://src/pages_components/StaffStudents.jsx)
- [AnnouncementsPage.jsx](file://src/pages_components/AnnouncementsPage.jsx)
- [MyClasses.jsx](file://src/pages_components/MyClasses.jsx)
- [StaffProfile.jsx](file://src/pages_components/StaffProfile.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [auditLog.js](file://src/api/auditLog.js)
- [supabaseClient.js](file://src/supabaseClient.js)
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
This document explains the administrative features available to staff in the portal: attendance tracking, student management, class administration, and announcements. It also documents how QR-based check-in/out is integrated with the profile view, how daily classroom attendance is managed, and how permissions are enforced through role-based scope and a client-side write guard. The system integrates with Supabase for data persistence and uses React context for real-time state sharing across pages.

## Project Structure
The administrative features are implemented as Next.js app routes that render reusable page components under src/pages_components. A shared shell (StaffShell) provides authentication, navigation, and scoped context. Utility modules enforce permissions and audit logging.

```mermaid
graph TB
subgraph "Next.js Routes"
R1["app/(staff)/attendance/page.jsx"]
R2["app/(staff)/students/page.jsx"]
R3["app/(staff)/announcements/page.jsx"]
R4["app/(staff)/classes/page.jsx"]
R5["app/(staff)/profile/page.jsx"]
end
subgraph "Page Components"
P1["StaffAttendancePage.jsx"]
P2["StaffStudents.jsx"]
P3["AnnouncementsPage.jsx"]
P4["MyClasses.jsx"]
P5["StaffProfile.jsx"]
end
subgraph "Shared"
S1["StaffShell.jsx"]
U1["scope.js"]
U2["writeGuard.js"]
A1["auditLog.js"]
DB["Supabase Client<br/>supabaseClient.js"]
end
R1 --> P1
R2 --> P2
R3 --> P3
R4 --> P4
R5 --> P5
P1 --> S1
P2 --> S1
P3 --> S1
P4 --> S1
P5 --> S1
S1 --> U1
S1 --> U2
P1 --> U2
P3 --> U2
P1 --> A1
P3 --> A1
P5 --> A1
P1 --> DB
P2 --> DB
P3 --> DB
P4 --> DB
P5 --> DB
```

**Diagram sources**
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)

## Core Components
- Attendance: Classroom register for marking present/absent/late per day; integrates with audit logs and scope checks.
- Students: Read-only roster for classes where the user is a class teacher; includes search and basic fields.
- Announcements: Broadcast messages to all staff or specific classes; supports pinning and deletion by author.
- My Classes: Displays assigned classes and subject pairings with links to relevant tools.
- Profile: View own record, change password, and review gate sign-in/out history.

Key responsibilities:
- StaffShell resolves session, loads staff scope, installs write guard, and exposes context.
- scope.js computes permissions based on assignments and current academic session.
- writeGuard.js intercepts Supabase writes to enforce scope before requests leave the browser.
- auditLog.js records actions without blocking UI flows.

**Section sources**
- [StaffAttendancePage.jsx:12-16](file://src/pages_components/StaffAttendancePage.jsx#L12-L16)
- [StaffStudents.jsx:11-14](file://src/pages_components/StaffStudents.jsx#L11-L14)
- [AnnouncementsPage.jsx:12-14](file://src/pages_components/AnnouncementsPage.jsx#L12-L14)
- [MyClasses.jsx:9-11](file://src/pages_components/MyClasses.jsx#L9-L11)
- [StaffProfile.jsx:11-14](file://src/pages_components/StaffProfile.jsx#L11-L14)
- [StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

## Architecture Overview
The portal follows a layered architecture:
- Presentation layer: Next.js route files render page components.
- Application layer: Page components orchestrate UI state, validation, and calls to Supabase.
- Security layer: StaffShell loads scope and installs a write guard that enforces permissions at the client level.
- Data layer: Supabase client connects to the database; tables include students, attendance, announcements, staff, and audit logs.

```mermaid
sequenceDiagram
participant User as "User"
participant Shell as "StaffShell"
participant Scope as "scope.js"
participant Guard as "writeGuard.js"
participant API as "Supabase Client"
participant DB as "Database"
User->>Shell : Open portal
Shell->>API : getSession()
API-->>Shell : Session
Shell->>Scope : fetchStaffScope(email)
Scope->>API : Query jmis_staff + assignments
API-->>Scope : Staff + assignments
Scope-->>Shell : Scope object
Shell->>Guard : installWriteGuard()
Note over Shell,Guard : Write guard installed once
User->>Shell : Navigate to feature page
Shell-->>User : Render page with context
User->>API : Read/Write operations
API->>Guard : Patched insert/update/upsert
Guard->>Scope : guardWrite(scope, table, rows)
Scope-->>Guard : { ok, reason }
alt Allowed
Guard-->>API : Proceed
API->>DB : Persist
DB-->>API : Result
API-->>User : Success
else Blocked
Guard-->>User : Error toast + PostgREST-like error
end
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### Attendance Tracking
Classroom attendance allows class teachers to mark each student present, absent, or late for a selected date. It:
- Loads the class roster from the student table and existing attendance for the date.
- Validates that the user is a class teacher for the selected class.
- Upserts attendance records with method "class" and recorded_by set to the staff email.
- Logs the action to the audit log.

```mermaid
flowchart TD
Start(["Open Class Attendance"]) --> Select["Select Class and Date"]
Select --> Load["Load Roster + Existing Marks"]
Load --> Mark["Mark Present/Absent/Late"]
Mark --> Validate{"Is user class teacher?"}
Validate --> |No| Block["Show error toast"]
Validate --> |Yes| Save["Upsert jmis_attendance"]
Save --> Audit["Log action to audit log"]
Audit --> Done(["Success toast"])
Block --> End(["Exit"])
Done --> End
```

**Diagram sources**
- [StaffAttendancePage.jsx:32-49](file://src/pages_components/StaffAttendancePage.jsx#L32-L49)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)

Key behaviors:
- Filtering: Only shows students belonging to the selected class using normalized class comparison.
- Validation: Prevents saving if not a class teacher for the class.
- Persistence: Uses upsert with conflict key on student_name, class, date.
- Auditing: Records save actions with details including class, date, and pupil count.

**Section sources**
- [StaffAttendancePage.jsx:32-49](file://src/pages_components/StaffAttendancePage.jsx#L32-L49)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [scope.js:125-130](file://src/utils/scope.js#L125-L130)

### Student Management
The Students page provides a read-only roster for classes where the user is a class teacher. It:
- Loads student records including name, class, sex, parent contact, passport image, and result token.
- Filters to the selected class and supports text search by name.
- Shows an empty state for non-class teachers directing them to other teaching tools.

```mermaid
flowchart TD
Start(["Open Students"]) --> CheckScope{"Has class assignments?"}
CheckScope --> |No| Empty["Show general staff message"]
CheckScope --> |Yes| Load["Load jmis_student"]
Load --> Filter["Filter by selected class"]
Filter --> Search["Search by name"]
Search --> Render["Render table with fields"]
Render --> End(["Done"])
```

**Diagram sources**
- [StaffStudents.jsx:29-44](file://src/pages_components/StaffStudents.jsx#L29-L44)
- [StaffStudents.jsx:46-49](file://src/pages_components/StaffStudents.jsx#L46-L49)

Notes:
- Access control: Only class teachers can see this page’s content; otherwise, a guidance message is shown.
- Fields: Includes passport image and result token status.

**Section sources**
- [StaffStudents.jsx:29-44](file://src/pages_components/StaffStudents.jsx#L29-L44)
- [StaffStudents.jsx:53-63](file://src/pages_components/StaffStudents.jsx#L53-L63)

### Class Administration
The My Classes page displays:
- Cards for each class where the user is a class teacher, linking to Students, Attendance, and Results.
- Cards for each (class, subject) pairing where the user is a subject teacher, linking to Results, Notes, Participation.
- An empty state when no assignments exist.

```mermaid
flowchart TD
Start(["Open My Classes"]) --> LoadScope["Read scope.classTeacherClasses + subjectPairs"]
LoadScope --> General{"isGeneral?"}
General --> |Yes| Empty["Show 'no assignment' message"]
General --> |No| RenderCT["Render class teacher cards"]
RenderCT --> LinksCT["Links: Students, Attendance, Results"]
LoadScope --> RenderST["Render subject teacher cards"]
RenderST --> LinksST["Links: Results, Notes, Participation"]
LinksCT --> End(["Done"])
LinksST --> End
```

**Diagram sources**
- [MyClasses.jsx:15-27](file://src/pages_components/MyClasses.jsx#L15-L27)
- [MyClasses.jsx:39-71](file://src/pages_components/MyClasses.jsx#L39-L71)

**Section sources**
- [MyClasses.jsx:15-27](file://src/pages_components/MyClasses.jsx#L15-L27)
- [MyClasses.jsx:39-71](file://src/pages_components/MyClasses.jsx#L39-L71)

### Announcements System
The Announcements page enables:
- Viewing announcements targeted to all staff or to classes the user teaches.
- Creating new announcements with title, body, audience selection, and optional pinning.
- Deleting only one’s own announcements.
- Sorting pinned items first and most recent last.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "AnnouncementsPage"
participant Scope as "scope.js"
participant API as "Supabase Client"
participant Audit as "auditLog.js"
User->>Page : Open page
Page->>API : SELECT jmis_announcements WHERE audience IN (all_staff, class : X)
API-->>Page : Rows
Page-->>User : Render list (pinned first)
User->>Page : New announcement (title, body, audience, pinned)
Page->>API : INSERT jmis_announcements
API-->>Page : Created row
Page->>Audit : Log announcement_add
Audit-->>Page : Fire-and-forget
Page-->>User : Success toast + refresh list
```

**Diagram sources**
- [AnnouncementsPage.jsx:25-44](file://src/pages_components/AnnouncementsPage.jsx#L25-L44)
- [AnnouncementsPage.jsx:51-64](file://src/pages_components/AnnouncementsPage.jsx#L51-L64)
- [AnnouncementsPage.jsx:66-73](file://src/pages_components/AnnouncementsPage.jsx#L66-L73)

Permissions:
- Audience targeting is restricted to all_staff or classes where the user is a class teacher.
- Deletion is limited to the creator.

**Section sources**
- [AnnouncementsPage.jsx:25-44](file://src/pages_components/AnnouncementsPage.jsx#L25-L44)
- [AnnouncementsPage.jsx:51-64](file://src/pages_components/AnnouncementsPage.jsx#L51-L64)
- [AnnouncementsPage.jsx:66-73](file://src/pages_components/AnnouncementsPage.jsx#L66-L73)
- [scope.js:105-113](file://src/utils/scope.js#L105-L113)

### QR-Based Attendance Integration and Daily Management
- Gate check-in/out: Staff can view their personal sign-in/out history in the Profile page, which reads from jmis_staff_attendance.
- Classroom attendance: Separate from gate QR; used by class teachers to mark daily attendance for their class.

```mermaid
flowchart TD
Start(["Open Profile"]) --> LoadHistory["Query jmis_staff_attendance for logged-in staff"]
LoadHistory --> Render["Display date, check_in_time, check_out_time, method"]
Render --> End(["Done"])
```

**Diagram sources**
- [StaffProfile.jsx:22-32](file://src/pages_components/StaffProfile.jsx#L22-L32)
- [StaffProfile.jsx:117-142](file://src/pages_components/StaffProfile.jsx#L117-L142)

Integration notes:
- Gate attendance is captured externally (QR scanner) and surfaced here for visibility.
- Classroom attendance is managed via the Attendance page and stored in jmis_attendance.

**Section sources**
- [StaffProfile.jsx:22-32](file://src/pages_components/StaffProfile.jsx#L22-L32)
- [StaffProfile.jsx:117-142](file://src/pages_components/StaffProfile.jsx#L117-L142)
- [StaffAttendancePage.jsx:12-16](file://src/pages_components/StaffAttendancePage.jsx#L12-L16)

### Permission-Based Access Controls
- Role resolution: StaffShell loads the staff record and assignments filtered by the current academic session.
- Scope utilities: Provide helpers like isClassTeacherOf, subjectsOf, mayTeach, and guardWrite for defensive checks.
- Write guard: Intercepts Supabase insert/update/upsert to block out-of-scope writes and surface meaningful errors.

```mermaid
classDiagram
class StaffShell {
+resolve()
+signOut()
+render()
}
class Scope {
+fetchStaffScope(email)
+guardWrite(scope, table, rows)
+normCls(v)
+normSub(v)
}
class WriteGuard {
+setActiveScope(scope)
+installWriteGuard()
}
class SupabaseClient {
+from(table)
+insert(rows)
+update(rows)
+upsert(rows)
}
StaffShell --> Scope : "loads"
StaffShell --> WriteGuard : "installs"
WriteGuard --> Scope : "uses guardWrite"
StaffShell --> SupabaseClient : "auth/session"
Pages --> SupabaseClient : "data access"
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Dependency Analysis
- Pages depend on StaffContext for scope and navigation.
- Attendance and Announcements depend on audit logging for compliance.
- All pages use the Supabase client for data operations.
- Write guard depends on scope guards to validate writes before they reach the server.

```mermaid
graph LR
Attendance["StaffAttendancePage.jsx"] --> Context["StaffShell.jsx"]
Students["StaffStudents.jsx"] --> Context
Announcements["AnnouncementsPage.jsx"] --> Context
MyClasses["MyClasses.jsx"] --> Context
Profile["StaffProfile.jsx"] --> Context
Attendance --> Audit["auditLog.js"]
Announcements --> Audit
Profile --> Audit
Attendance --> DB["supabaseClient.js"]
Students --> DB
Announcements --> DB
MyClasses --> DB
Profile --> DB
Context --> Scope["scope.js"]
Context --> Guard["writeGuard.js"]
Guard --> Scope
```

**Diagram sources**
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [StaffShell.jsx:39-55](file://src/components/StaffShell.jsx#L39-L55)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Performance Considerations
- Minimize re-renders: Use memoization for computed lists (e.g., visible students, stats).
- Batch operations: Use upsert for attendance to reduce round-trips.
- Defensive filtering: Apply client-side filters after fetching minimal required data.
- Avoid heavy queries: Keep selects narrow and filter on the client when appropriate.
- Audit logging: Use fire-and-forget to prevent blocking UI paths.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No classes assigned:
  - Symptom: “No class has been assigned” messages in Students or My Classes.
  - Resolution: Ensure staff has valid assignments in the current academic session.
- Cannot save attendance:
  - Symptom: Toast indicating only class teachers may take attendance.
  - Resolution: Verify class teacher assignment for the selected class.
- Announcement blocked:
  - Symptom: Error toast about audience or created_by mismatch.
  - Resolution: Target allowed audiences (all_staff or your classes) and ensure created_by matches your email.
- Write blocked by guard:
  - Symptom: Generic “outside your class/subject assignment” error.
  - Resolution: Confirm scope and target table/fields match your assignments.
- Profile sign-in history missing:
  - Symptom: Empty gate attendance table.
  - Resolution: Confirm QR scanner is recording entries to jmis_staff_attendance.

**Section sources**
- [StaffStudents.jsx:53-63](file://src/pages_components/StaffStudents.jsx#L53-L63)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [AnnouncementsPage.jsx:51-73](file://src/pages_components/AnnouncementsPage.jsx#L51-L73)
- [scope.js:105-130](file://src/utils/scope.js#L105-L130)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)
- [StaffProfile.jsx:22-32](file://src/pages_components/StaffProfile.jsx#L22-L32)

## Conclusion
The administrative features provide robust tools for managing attendance, students, classes, and announcements within a secure, permission-driven environment. The integration with Supabase ensures reliable data persistence, while the scope and write guard mechanisms protect against unauthorized changes. Real-time updates are facilitated through React context and efficient data loading patterns. For best results, ensure proper staff assignments and leverage the provided UI controls for accurate and auditable operations.

[No sources needed since this section summarizes without analyzing specific files]