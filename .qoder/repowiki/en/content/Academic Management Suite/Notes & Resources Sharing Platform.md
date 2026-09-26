# Notes & Resources Sharing Platform

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/notes/page.jsx)
- [StaffNotes.jsx](file://src/pages_components/StaffNotes.jsx)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [scope.js](file://src/utils/scope.js)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [lessonPlanApi.js](file://src/utils/lessonPlanApi.js)
- [StaffAssignments.jsx](file://src/pages_components/StaffAssignments.jsx)
- [StaffSchemeOfWork.jsx](file://src/pages_components/StaffSchemeOfWork.jsx)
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
This document explains the notes and resources sharing platform for staff, focusing on how teachers create, organize, attach files to, and share educational materials with classes and subjects. It covers:
- Note creation and organization by class, subject, term, and academic session
- Category management via class and subject selection
- Search and filtering across records
- File attachment capabilities and storage integration
- Resource categorization and metadata handling
- Permission-based access controls for shared materials
- User interface flows for browsing, uploading, editing, and deleting resources
- Collaboration workflows for teacher resource sharing

The platform is built as a Next.js application using React components that render configuration-driven CRUD screens backed by Supabase (database and storage).

## Project Structure
The notes feature is implemented as a route page that renders a reusable academic page generator. The same generator powers other academic features such as assignments and scheme of work.

```mermaid
graph TB
A["app/(staff)/notes/page.jsx"] --> B["src/pages_components/StaffNotes.jsx"]
B --> C["src/pages_components/AcademicsKit.jsx"]
C --> D["src/supabaseClient.js"]
C --> E["src/utils/scope.js"]
C --> F["src/utils/subjectUtils.js"]
C --> G["src/components/StaffShell.jsx"]
C --> H["src/utils/writeGuard.js"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/notes/page.jsx#L1-L7)
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/notes/page.jsx#L1-L7)
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

## Core Components
- Notes route entry point: Renders the Notes page component.
- StaffNotes: Defines the Notes table schema, columns, list view, and file attachment behavior.
- AcademicsKit: Provides a generic, configuration-driven page generator for academic tables with search, filters, file upload, validation, and audit logging.
- Scope utilities: Compute staff permissions based on class and subject assignments.
- Subject utilities: Provide normalized subject names and school-wide subject lists.
- Supabase client: Initializes database and storage clients.
- Staff shell: Provides authentication context, navigation, and scope setup.
- Write guard: Enforces permission checks before writes.

Key responsibilities:
- NotesPage configures the data model and UI for notes.
- makeAcademicsPage builds the full UI and data flow for any academic table.
- useScopedOptions derives allowed classes and subjects from staff scope.
- uploadAcademicFile uploads attachments to Supabase Storage and returns public URLs.
- fetchStaffScope computes role-based access for staff members.

**Section sources**
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:26-47](file://src/pages_components/AcademicsKit.jsx#L26-L47)
- [AcademicsKit.jsx:58-298](file://src/pages_components/AcademicsKit.jsx#L58-L298)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

## Architecture Overview
The platform uses a layered architecture:
- Presentation layer: Next.js pages and React components render the user interface.
- Business logic layer: AcademicsKit orchestrates CRUD operations, validation, search, and file uploads.
- Data layer: Supabase provides relational data and object storage.
- Security layer: StaffShell resolves staff identity and scope; scope.js enforces read/write permissions; writeGuard intercepts writes.

```mermaid
graph TB
subgraph "Presentation"
P1["app/(staff)/notes/page.jsx"]
P2["src/pages_components/StaffNotes.jsx"]
P3["src/pages_components/AcademicsKit.jsx"]
end
subgraph "Business Logic"
L1["useScopedOptions()"]
L2["uploadAcademicFile()"]
L3["makeAcademicsPage()"]
end
subgraph "Security"
S1["src/components/StaffShell.jsx"]
S2["src/utils/scope.js"]
S3["src/utils/writeGuard.js"]
end
subgraph "Data"
D1["Supabase Database"]
D2["Supabase Storage (cbt bucket)"]
end
P1 --> P2 --> P3
P3 --> L1
P3 --> L2
P3 --> L3
L3 --> D1
L2 --> D2
S1 --> S2
S1 --> S3
S2 --> P3
S3 --> P3
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/notes/page.jsx#L1-L7)
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:26-47](file://src/pages_components/AcademicsKit.jsx#L26-L47)
- [AcademicsKit.jsx:58-298](file://src/pages_components/AcademicsKit.jsx#L58-L298)
- [StaffShell.jsx:57-120](file://src/components/StaffShell.jsx#L57-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

## Detailed Component Analysis

### Notes Page Configuration
The Notes page defines:
- Target table: jmis_notes
- Title and icon for UI
- Blurb describing purpose
- Term and academic session toggles
- File attachment field key
- Form columns: class (select), subject (select), title (text), content (textarea)
- List columns: title, class, subject, term (session + term combined), file link, created date

This configuration drives the entire form and list experience through the generic generator.

**Section sources**
- [StaffNotes.jsx:8-30](file://src/pages_components/StaffNotes.jsx#L8-L30)

### Generic Academic Page Generator (makeAcademicsPage)
Responsibilities:
- Load rows from the configured table and apply defensive scope filtering
- Build effective column set including optional academic session, term, and file fields
- Open new/edit modals with pre-filled defaults
- Validate required fields and enforce mayTeach constraints
- Save inserts or updates to the database
- Log actions to audit logs
- Delete records with confirmation
- Filter by class and perform text search across row JSON
- Render a responsive table with actions and modal forms

```mermaid
flowchart TD
Start(["Open Notes Page"]) --> Load["Load rows from table<br/>Apply scope filter"]
Load --> View{"User action?"}
View --> |Search/Filter| FilterRows["Compute visible rows"]
View --> |New/Edit| OpenModal["Open modal with columns"]
OpenModal --> Validate["Validate required fields<br/>Check mayTeach(class, subject)"]
Validate --> |Invalid| ShowError["Show toast warning"]
Validate --> |Valid| Save["Insert or Update row"]
Save --> Audit["Log action to audit log"]
Audit --> Refresh["Update local state"]
FilterRows --> Render["Render table with listColumns"]
Refresh --> Render
Render --> End(["End"])
```

**Diagram sources**
- [AcademicsKit.jsx:71-93](file://src/pages_components/AcademicsKit.jsx#L71-L93)
- [AcademicsKit.jsx:94-105](file://src/pages_components/AcademicsKit.jsx#L94-L105)
- [AcademicsKit.jsx:107-141](file://src/pages_components/AcademicsKit.jsx#L107-L141)
- [AcademicsKit.jsx:143-184](file://src/pages_components/AcademicsKit.jsx#L143-L184)
- [AcademicsKit.jsx:186-193](file://src/pages_components/AcademicsKit.jsx#L186-L193)
- [AcademicsKit.jsx:198-298](file://src/pages_components/AcademicsKit.jsx#L198-L298)

**Section sources**
- [AcademicsKit.jsx:58-298](file://src/pages_components/AcademicsKit.jsx#L58-L298)

### File Attachment and Storage Integration
- Upload function: Generates a unique path under academics/{folder}/{timestamp}-{random}.{ext}, uploads to Supabase Storage bucket cbt, and returns a public URL.
- Notes and Assignments configure a file field key (file_url or attachment_url) which the generator adds to the form and list view.
- Attachments are stored alongside metadata in the academic table row.

```mermaid
sequenceDiagram
participant U as "User"
participant UI as "AcademicsKit Modal"
participant API as "uploadAcademicFile()"
participant SB as "Supabase Storage"
participant DB as "Supabase Database"
U->>UI : Select file
UI->>API : uploadAcademicFile(file, folder=table)
API->>SB : Upload path academics/{folder}/{id}.{ext}
SB-->>API : Public URL
API-->>UI : Return publicUrl
UI->>DB : Insert/Update row with file_url
DB-->>UI : Success
UI-->>U : Toast success + open link available
```

**Diagram sources**
- [AcademicsKit.jsx:26-34](file://src/pages_components/AcademicsKit.jsx#L26-L34)
- [AcademicsKit.jsx:117-129](file://src/pages_components/AcademicsKit.jsx#L117-L129)
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)

**Section sources**
- [AcademicsKit.jsx:26-34](file://src/pages_components/AcademicsKit.jsx#L26-L34)
- [AcademicsKit.jsx:117-129](file://src/pages_components/AcademicsKit.jsx#L117-L129)
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)

### Category Management (Class and Subject)
- Classes: Derived from staff assignments; used for filtering and selecting target classes.
- Subjects: Determined per class:
  - Class teachers can select all subjects for their assigned classes.
  - Subject teachers can only select subjects assigned to them for specific classes.
- Subject normalization ensures consistent comparisons across different naming conventions.

```mermaid
classDiagram
class StaffScope {
+allClasses
+classTeacherClasses
+subjectPairs
+mayTeach(cls, subject)
+subjectsOf(cls)
}
class AcademicsKit {
+useScopedOptions()
+columns
+listColumns
}
class SubjectUtils {
+schoolSubjects
+normalizeSubjectName()
}
AcademicsKit --> StaffScope : "uses"
AcademicsKit --> SubjectUtils : "uses ALL_SUBJECTS"
```

**Diagram sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

### Search and Filtering
- Text search: Filters rows by converting each row to JSON and checking if the query string appears anywhere.
- Class filter: Limits results to a selected class from the staff’s assigned classes.
- Visible rows are computed reactively and displayed in the table.

```mermaid
flowchart TD
Q["User types search"] --> Normalize["Normalize query to lowercase"]
Normalize --> CheckClass{"Class filter selected?"}
CheckClass --> |Yes| MatchClass["Match normCls(row.class) == normCls(filter)"]
CheckClass --> |No| IncludeAll["Include all rows"]
MatchClass --> Combine["Combine with text match"]
IncludeAll --> Combine
Combine --> Result["Return visible rows"]
```

**Diagram sources**
- [AcademicsKit.jsx:186-193](file://src/pages_components/AcademicsKit.jsx#L186-L193)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)

**Section sources**
- [AcademicsKit.jsx:186-193](file://src/pages_components/AcademicsKit.jsx#L186-L193)
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)

### Access Controls and Permissions
- StaffShell resolves staff identity and loads scope from jmis_staff and jmis_staff_assignments for the current academic session.
- Scope determines:
  - All classes the staff member can interact with
  - Class teacher status for a given class
  - Subject pairs for class+subject restrictions
- Write guard enforces permissions for academic tables (notes, assignments, lesson plans, scheme of work) ensuring class/subject alignment.

```mermaid
sequenceDiagram
participant Auth as "Supabase Auth"
participant Shell as "StaffShell"
participant Scope as "fetchStaffScope()"
participant Guard as "writeGuard()"
participant DB as "Supabase Database"
Auth-->>Shell : Session event
Shell->>Scope : Resolve staff scope
Scope-->>Shell : Staff + assignments + mayTeach
Shell->>Guard : Install write guard
Shell-->>Shell : Ready state
Note over Shell,DB : All subsequent writes pass through guard
```

**Diagram sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

**Section sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

### Metadata Management
- Notes include:
  - class, subject, title, content
  - academic_session, term (optional toggles)
  - file_url (attachment)
  - created_by (author email)
  - created_at (timestamp)
- Other academic resources follow similar patterns:
  - Assignments include assignment_type, due_date, instructions, attachment_url
  - Scheme of Work includes topic, content, file_url
  - Lesson Plans have extensive structured fields managed by lessonPlanApi

```mermaid
erDiagram
JMIS_NOTES {
uuid id PK
string class
string subject
string title
text content
string academic_session
string term
string file_url
string created_by
timestamp created_at
}
JMIS_ASSIGNMENTS {
uuid id PK
string class
string subject
string title
string assignment_type
date due_date
text instructions
string attachment_url
timestamp created_at
}
JMIS_SCHEME_OF_WORK {
uuid id PK
string class
string subject
string topic
text content
string file_url
string academic_session
string term
timestamp created_at
}
JMIS_LESSON_PLANS {
uuid id PK
string class
string subject
string academic_session
string term
string week
string topic
string sub_topic
string lesson_no
string duration
string age
date lesson_date
text objectives
text prior_knowledge
text resources
text possible_problems
json steps
text evaluation
text homework
string teacher_name
string head_teacher
string review_status
timestamp updated_at
}
```

**Diagram sources**
- [StaffNotes.jsx:16-29](file://src/pages_components/StaffNotes.jsx#L16-L29)
- [StaffAssignments.jsx:16-31](file://src/pages_components/StaffAssignments.jsx#L16-L31)
- [StaffSchemeOfWork.jsx:16-29](file://src/pages_components/StaffSchemeOfWork.jsx#L16-L29)
- [lessonPlanApi.js:11-36](file://src/utils/lessonPlanApi.js#L11-L36)

**Section sources**
- [StaffNotes.jsx:16-29](file://src/pages_components/StaffNotes.jsx#L16-L29)
- [StaffAssignments.jsx:16-31](file://src/pages_components/StaffAssignments.jsx#L16-L31)
- [StaffSchemeOfWork.jsx:16-29](file://src/pages_components/StaffSchemeOfWork.jsx#L16-L29)
- [lessonPlanApi.js:11-36](file://src/utils/lessonPlanApi.js#L11-L36)

### Collaboration Workflows for Teacher Resource Sharing
- Teachers create notes, assignments, or schemes of work for their assigned classes and subjects.
- Students see these resources in their portal (as indicated by the blurb in Notes).
- Multiple teachers can collaborate by creating resources aligned to the same class/subject pair, with scope ensuring they only modify relevant entries.
- Audit logging tracks who created, updated, or deleted resources.

```mermaid
sequenceDiagram
participant T1 as "Teacher A"
participant T2 as "Teacher B"
participant UI as "AcademicsKit"
participant DB as "Supabase Database"
participant AUD as "Audit Logs"
T1->>UI : Create note for Class X · Subject Y
UI->>DB : Insert row (jmis_notes)
DB-->>UI : Record ID
UI->>AUD : Log add action
T2->>UI : Edit/update same note
UI->>DB : Update row
UI->>AUD : Log update action
```

**Diagram sources**
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [scope.js:114-120](file://src/utils/scope.js#L114-L120)

**Section sources**
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [scope.js:114-120](file://src/utils/scope.js#L114-L120)

## Dependency Analysis
The following diagram shows key dependencies between components and utilities:

```mermaid
graph LR
NotesRoute["app/(staff)/notes/page.jsx"] --> NotesPage["src/pages_components/StaffNotes.jsx"]
NotesPage --> AcademicsKit["src/pages_components/AcademicsKit.jsx"]
AcademicsKit --> Scope["src/utils/scope.js"]
AcademicsKit --> Subjects["src/utils/subjectUtils.js"]
AcademicsKit --> Supabase["src/supabaseClient.js"]
StaffShell["src/components/StaffShell.jsx"] --> Scope
StaffShell --> WriteGuard["src/utils/writeGuard.js"]
AcademicsKit --> StaffShell
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/notes/page.jsx#L1-L7)
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/notes/page.jsx#L1-L7)
- [StaffNotes.jsx:1-32](file://src/pages_components/StaffNotes.jsx#L1-L32)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

## Performance Considerations
- Data loading limits: Rows are limited to 500 per load to avoid large payloads.
- Client-side search: Simple JSON string matching is efficient for small-to-medium datasets but may degrade with very large tables.
- File uploads: Each upload triggers a network call to storage; consider batching or progress indicators for better UX.
- Normalization functions: Class and subject normalization are lightweight string operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Ensure the staff email exists in jmis_staff and matches the authenticated session.
- Account blocked or suspended: StaffShell handles these states and displays appropriate messages; contact admin to restore access.
- Permission denied when saving: Verify class/subject assignments in jmis_staff_assignments for the current academic session; ensure mayTeach returns true.
- File upload failures: Check Supabase Storage bucket permissions and environment variables for Supabase URL and anon key.
- Search not returning expected results: Confirm normalization of class/subject names and ensure the query matches stored values.

**Section sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [AcademicsKit.jsx:117-129](file://src/pages_components/AcademicsKit.jsx#L117-L129)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Conclusion
The Notes & Resources Sharing Platform provides a robust, permission-aware system for teachers to create, organize, and share educational materials. Through a configuration-driven approach, it supports multiple academic resource types, integrates file storage, and enforces access controls based on staff assignments. The architecture emphasizes clarity, reusability, and security, making it suitable for collaborative teaching environments.

[No sources needed since this section summarizes without analyzing specific files]