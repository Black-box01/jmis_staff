# Student Management

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/students/page.jsx)
- [StaffStudents.jsx](file://src/pages_components/StaffStudents.jsx)
- [supabaseClient.js](file://src/supabaseClient.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
- [StaffChat.jsx](file://src/components/StaffChat.jsx)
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
This document explains the student management features available to staff members in the school portal. It focuses on:
- Viewing a read-only student roster for classes where the staff member is the class teacher.
- Displaying basic student profile information such as name, class, sex, parent contact, and result token status.
- Tracking enrollment-related data through related screens such as results and attendance.
- Accessing academic history indirectly via results and attendance records.
- How Supabase is used for student data retrieval.
- Search and filtering capabilities.
- Permission-based access controls derived from staff assignments.
- Data model relationships, display formatting, available CRUD operations, validation, error handling, and performance strategies for large datasets.

The current implementation provides a read-only student roster view for class teachers. Other staff roles interact with students through subject-scoped screens such as Results, Participation, Notes, and Attendance.

## Project Structure
The student management feature is implemented as a Next.js client route backed by a React page component that reads from Supabase. The main entry point is the staff route for Students, which renders the reusable `StaffStudents` component.

```mermaid
graph TB
Route["app/(staff)/students/page.jsx"] --> Component["src/pages_components/StaffStudents.jsx"]
Component --> Client["src/supabaseClient.js"]
Component --> ShellContext["src/components/StaffShell.jsx"]
ShellContext --> ScopeUtils["src/utils/scope.js"]
Component --> SupabaseDB["Supabase Database<br/>jmis_student"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:1-10](file://src/pages_components/StaffStudents.jsx#L1-L10)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [scope.js:1-7](file://src/utils/scope.js#L1-L7)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:1-10](file://src/pages_components/StaffStudents.jsx#L1-L10)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Core Components
- Staff route wrapper: A minimal client route that renders the student page component.
- Student roster page: Displays a searchable, filterable list of students for the selected class.
- Supabase client: Initializes the Supabase JavaScript client using environment variables.
- Staff shell and context: Provides authenticated staff identity, role scope, and navigation.
- Scope utilities: Derive permissions from staff assignments and normalize class names.

Key responsibilities:
- Student roster page handles loading, searching, filtering by class, and rendering the table.
- Staff shell resolves authentication and staff scope once per session.
- Scope utilities compute allowed classes, subjects, and write guards.

**Section sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:11-49](file://src/pages_components/StaffStudents.jsx#L11-L49)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

## Architecture Overview
The student management architecture combines Next.js routing, React state, Supabase queries, and staff permission scoping.

```mermaid
sequenceDiagram
participant User as "Staff Member"
participant Route as "Students Route"
participant Page as "StaffStudents.jsx"
participant Context as "StaffContext"
participant Supabase as "Supabase Client"
participant DB as "jmis_student Table"
User->>Route : Open /students
Route->>Page : Render student page
Page->>Context : Read staff scope (classTeacherClasses)
alt No assigned classes
Page-->>User : Show guidance for subject teachers
else Has assigned classes
Page->>Supabase : Query jmis_student fields
Supabase->>DB : SELECT id,name,class,sex,parentcontact,passport,token
DB-->>Supabase : Rows
Supabase-->>Page : Data or error
Page->>Page : Filter by selected class and search term
Page-->>User : Render roster table
end
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:14-49](file://src/pages_components/StaffStudents.jsx#L14-L49)
- [StaffStudents.jsx:65-127](file://src/pages_components/StaffStudents.jsx#L65-L127)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### Student Roster Page
The student roster page is a read-only interface for class teachers. It:
- Reads the staff scope to determine which classes the user can manage.
- Defaults to the first assigned class if none is selected.
- Loads all students from the database and filters them by the selected class.
- Supports client-side search by student name.
- Displays student avatar, name, class, sex, parent contact, and result token status.
- Shows an empty state when no classes are assigned, guiding subject teachers to other screens.

Data flow:
- On mount, the component checks whether the staff scope exists.
- When the selected class changes, it reloads the student list.
- The visible rows are computed using memoization based on search input and loaded rows.

Error handling:
- If the Supabase query fails, it shows an error toast and clears the row list.
- Defensive filtering ensures only the selected class is shown even if the underlying data changes.

Display formatting:
- Passport image is displayed inline when present.
- Result token presence is shown as a badge indicating issued or none.
- Missing values are rendered as placeholders.

Available operations:
- View: Yes.
- Create: No.
- Update: No.
- Delete: No.

Search and filtering:
- Class filter: Select one of the staff member’s assigned classes.
- Name search: Case-insensitive substring match against student name.

```mermaid
flowchart TD
Start(["Open Students Page"]) --> CheckScope["Check Staff Scope"]
CheckScope --> HasClasses{"Has Assigned Classes?"}
HasClasses --> |No| ShowGuidance["Show Guidance for Subject Teachers"]
HasClasses --> |Yes| DefaultClass["Default First Class"]
DefaultClass --> LoadStudents["Load All Students from Supabase"]
LoadStudents --> FilterByClass["Filter Rows by Selected Class"]
FilterByClass --> ApplySearch["Apply Client-Side Name Search"]
ApplySearch --> RenderTable["Render Student Table"]
RenderTable --> End(["User Interacts with Roster"])
```

**Diagram sources**
- [StaffStudents.jsx:14-49](file://src/pages_components/StaffStudents.jsx#L14-L49)
- [StaffStudents.jsx:65-127](file://src/pages_components/StaffStudents.jsx#L65-L127)

**Section sources**
- [StaffStudents.jsx:11-49](file://src/pages_components/StaffStudents.jsx#L11-L49)
- [StaffStudents.jsx:65-127](file://src/pages_components/StaffStudents.jsx#L65-L127)

### Staff Authentication and Scope Resolution
The staff shell:
- Checks the Supabase session and redirects unauthenticated users to login.
- Resolves the staff record and computes the scope, including assigned classes and subjects.
- Handles blocked and suspended accounts.
- Installs a write guard so subsequent writes are validated against the staff scope.
- Provides the scope through React context for all pages.

Permission behavior relevant to students:
- Only class teachers see the Students menu item and can access the roster.
- Subject teachers are guided to subject-scoped screens like Results, Notes, and Participation.

```mermaid
sequenceDiagram
participant App as "Next.js App"
participant Shell as "StaffShell.jsx"
participant Auth as "Supabase Auth"
participant Scope as "fetchStaffScope()"
participant Guard as "Write Guard"
App->>Shell : Mount shell
Shell->>Auth : Get session
alt No session
Shell-->>App : Redirect to /login
else Session exists
Shell->>Scope : Resolve staff record and assignments
Scope-->>Shell : Return scope object
Shell->>Guard : Install write guard
Shell-->>App : Provide scope via context
end
```

**Diagram sources**
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

### Supabase Integration for Student Data
The Supabase client is initialized with environment variables for URL and anonymous key. Student data is retrieved using direct table queries.

Common usage patterns:
- Student roster page selects specific fields from the student table.
- Results screen loads student names and classes to build dropdowns and mappings.
- Attendance page loads students and existing attendance records for a given date and class.
- Chat component loads students within the staff member’s classes to build contacts.

```mermaid
graph LR
Env["Environment Variables"] --> Client["supabaseClient.js"]
Client --> Roster["StaffStudents.jsx"]
Client --> Results["Result.jsx"]
Client --> Attendance["StaffAttendancePage.jsx"]
Client --> Chat["StaffChat.jsx"]
Roster --> DB["jmis_student"]
Results --> DB
Attendance --> DB
Chat --> DB
```

**Diagram sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffStudents.jsx:32-40](file://src/pages_components/StaffStudents.jsx#L32-L40)
- [Result.jsx:316-340](file://src/pages_components/Result.jsx#L316-L340)
- [StaffAttendancePage.jsx:32-48](file://src/pages_components/StaffAttendancePage.jsx#L32-L48)
- [StaffChat.jsx:22-33](file://src/components/StaffChat.jsx#L22-L33)

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffStudents.jsx:32-40](file://src/pages_components/StaffStudents.jsx#L32-L40)
- [Result.jsx:316-340](file://src/pages_components/Result.jsx#L316-L340)
- [StaffAttendancePage.jsx:32-48](file://src/pages_components/StaffAttendancePage.jsx#L32-L48)
- [StaffChat.jsx:22-33](file://src/components/StaffChat.jsx#L22-L33)

### Enrollment Status Tracking and Academic History Access
Enrollment and academic history are not directly modeled in the student roster page but are accessible through related screens:
- Results: Builds a mapping of student names to IDs and classes, then loads results and attendance for selected terms and subjects.
- Attendance: Records daily attendance per student and class, enabling tracking of enrollment participation over time.
- Chat: Lists students by class for communication with parents.

Academic history access:
- Results screen fetches attendance history for the selected student and term, computing days present and absent.
- Results also aggregates subject scores across terms.

```mermaid
sequenceDiagram
participant Teacher as "Teacher"
participant Results as "Result.jsx"
participant Attendance as "StaffAttendancePage.jsx"
participant Supabase as "Supabase Client"
participant DB as "jmis_result / jmis_attendance"
Teacher->>Results : Select student, class, term
Results->>Supabase : Fetch students and results
Supabase->>DB : Query jmis_student and jmis_result
DB-->>Supabase : Data
Supabase-->>Results : Mappings and scores
Teacher->>Attendance : Mark attendance for class/date
Attendance->>Supabase : Upsert attendance records
Supabase->>DB : Insert/update jmis_attendance
DB-->>Supabase : Success
Supabase-->>Attendance : Save confirmation
```

**Diagram sources**
- [Result.jsx:316-340](file://src/pages_components/Result.jsx#L316-L340)
- [Result.jsx:372-413](file://src/pages_components/Result.jsx#L372-L413)
- [StaffAttendancePage.jsx:32-80](file://src/pages_components/StaffAttendancePage.jsx#L32-L80)

**Section sources**
- [Result.jsx:316-340](file://src/pages_components/Result.jsx#L316-L340)
- [Result.jsx:372-413](file://src/pages_components/Result.jsx#L372-L413)
- [StaffAttendancePage.jsx:32-80](file://src/pages_components/StaffAttendancePage.jsx#L32-L80)

### Data Model Relationships
Based on the codebase, the following relationships are evident:
- Students are stored in a student table referenced by ID and name across multiple modules.
- Results are associated with student names and classes, and may include term-specific subject lists.
- Attendance records link student names, classes, dates, and statuses, and may reference student IDs.
- Staff assignments define class and subject permissions, influencing which students and records are accessible.

Conceptual entity relationships:
- Staff has assignments to classes and subjects.
- Students belong to classes and have profiles including name, sex, parent contact, passport, and token.
- Results are tied to students, classes, and terms.
- Attendance is tied to students, classes, dates, and statuses.

```mermaid
erDiagram
STAFF {
uuid id PK
string email UK
string name
string designation
string status
}
STAFF_ASSIGNMENT {
uuid id PK
uuid staff_id FK
string class
string subject
string assignment_type
string academic_session
}
STUDENT {
uuid id PK
string name
string class
string sex
string parentcontact
string passport
string token
}
RESULT {
uuid id PK
string studentName
string studentClass
json term1Subjects
json term2Subjects
json term3Subjects
}
ATTENDANCE {
uuid id PK
uuid student_id FK
string student_name
string class
date date
string status
string recorded_by
string method
}
STAFF ||--o{ STAFF_ASSIGNMENT : "has"
STAFF_ASSIGNMENT }o--|| STUDENT : "teaches"
STUDENT ||--o{ RESULT : "has"
STUDENT ||--o{ ATTENDANCE : "has"
```

[No sources needed since this diagram shows conceptual relationships inferred from usage patterns]

### Display Formatting and UI Components
- Roster table columns: index, student (with optional avatar), class, sex, parent contact, result token status.
- Empty states: Clear messages when no classes are assigned or no students match the search.
- Loading states: Spinner and text while data is being fetched.
- Badges: Token status shown as issued or none.
- Toolbar: Search input, class selector, refresh button.

Validation:
- Defensive filtering ensures only the selected class is shown.
- Missing fields are handled gracefully with placeholders.

Error handling:
- Toast notifications for load failures.
- Defensive fallbacks when scope or class selection is missing.

**Section sources**
- [StaffStudents.jsx:65-127](file://src/pages_components/StaffStudents.jsx#L65-L127)

### CRUD Operations Available to Staff Members
- Student roster page: Read-only. No create, update, or delete operations are exposed here.
- Attendance page: Allows upserting attendance records for a class and date.
- Results page: Uses student mappings and updates results; however, detailed write logic is beyond the scope of this document.
- Write guard: Centralized permission checks prevent unauthorized writes across tables.

Operations summary:
- Students: View only in the roster page.
- Attendance: Create/Update via upsert.
- Results: Read and potentially update depending on the broader results workflow.

**Section sources**
- [StaffStudents.jsx:11-14](file://src/pages_components/StaffStudents.jsx#L11-L14)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [scope.js:79-134](file://src/utils/scope.js#L79-L134)

## Dependency Analysis
The student management feature depends on:
- Next.js routing for the staff route.
- React context for staff scope.
- Supabase client for data access.
- Utility functions for scope resolution and normalization.

```mermaid
graph TB
StudentsRoute["Students Route"] --> StudentsPage["StaffStudents.jsx"]
StudentsPage --> SupabaseClient["supabaseClient.js"]
StudentsPage --> StaffContext["StaffShell.jsx"]
StaffContext --> ScopeUtils["scope.js"]
StudentsPage --> SupabaseDB["Supabase Database"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:1-10](file://src/pages_components/StaffStudents.jsx#L1-L10)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/students/page.jsx#L1-L7)
- [StaffStudents.jsx:1-10](file://src/pages_components/StaffStudents.jsx#L1-L10)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:34-37](file://src/components/StaffShell.jsx#L34-L37)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

## Performance Considerations
Current implementation characteristics:
- Loads all students from the database and filters client-side by class and name.
- Uses memoization for visible rows to avoid unnecessary re-renders during search.
- Does not paginate or limit results, which may impact performance with large datasets.

Recommendations for large student datasets:
- Server-side pagination and filtering to reduce payload size.
- Indexing student name and class fields in the database for faster searches.
- Debouncing search input to minimize re-renders.
- Caching frequently accessed class rosters in local state or browser storage.
- Using Supabase filters and limits instead of client-side filtering where possible.
- Lazy-loading student avatars and images.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No students displayed:
  - Ensure the staff member has at least one assigned class.
  - Verify the selected class matches the normalized class format.
- Error loading students:
  - Check Supabase connection and environment variables.
  - Inspect toast error message for details.
- Subject teacher cannot access students:
  - Subject teachers should use Results, Notes, or Participation instead of the Students roster.
- Attendance save fails:
  - Confirm the staff member is the class teacher for the selected class.
  - Validate that the date and class are correct.

Error handling patterns:
- Toast notifications for network and validation errors.
- Defensive checks for missing scope or class selection.
- Fallback placeholders for missing student fields.

**Section sources**
- [StaffStudents.jsx:32-40](file://src/pages_components/StaffStudents.jsx#L32-L40)
- [StaffStudents.jsx:53-63](file://src/pages_components/StaffStudents.jsx#L53-L63)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)

## Conclusion
The student management system provides a clear, permission-aware interface for staff to view student rosters and related academic data. Class teachers can browse and search students, while subject teachers are guided to appropriate screens for their responsibilities. The integration with Supabase enables reliable data retrieval, and the scope utilities ensure secure access control. For larger datasets, server-side pagination, indexing, and caching will improve performance. Future enhancements could include richer student profile views, enrollment status indicators, and expanded academic history dashboards.