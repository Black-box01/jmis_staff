# Scheme of Work Planning

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/scheme_of_work/page.jsx)
- [StaffSchemeOfWork.jsx](file://src/pages_components/StaffSchemeOfWork.jsx)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [scope.js](file://src/utils/scope.js)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [lessonPlanApi.js](file://src/utils/lessonPlanApi.js)
- [LessonPlanDoc.jsx](file://src/components/LessonPlanDoc.jsx)
- [StaffAssignments.jsx](file://src/pages_components/StaffAssignments.jsx)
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
10. [Appendices](#appendices)

## Introduction
This document explains the scheme of work planning system for staff, focusing on how teachers plan curriculum content term-wise, organize topics per class and subject, attach supporting documents, and collaborate with lesson plans and assignments. It covers:
- The curriculum planning interface and its configuration-driven design
- Term-wise organization and academic session context
- Progress tracking via attachments and topic outlines
- Template-like scaffolding through reusable components
- Alignment with educational goals via structured fields and cross-referencing to lesson plans and assignments
- Data models inferred from UI and API usage
- Integration points with academic calendars (session/term), deadline management (assignments), and progress reporting (attachments and list views)
- Customization options for subjects and grade levels

## Project Structure
The scheme of work feature is implemented as a Next.js route that renders a page component built by a shared “academics kit.” The academics kit provides a generic CRUD screen for any academic table, including filtering, search, file uploads, and scoped access control.

```mermaid
graph TB
Route["Route: app/(staff)/scheme_of_work/page.jsx"] --> Page["Page: src/pages_components/StaffSchemeOfWork.jsx"]
Page --> Kit["Shared UI: src/pages_components/AcademicsKit.jsx"]
Kit --> Scope["Scope & Permissions: src/utils/scope.js"]
Kit --> Subjects["Subjects & Classes: src/utils/subjectUtils.js"]
Kit --> Storage["Storage Upload: AcademicsKit.jsx uploadAcademicFile()"]
Kit --> DB["Supabase Client: supabaseClient.js"]
StaffShell["Staff Shell: src/components/StaffShell.jsx"] --> Scope
WriteGuard["Write Guard: src/utils/writeGuard.js"] --> DB
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/scheme_of_work/page.jsx#L1-L7)
- [StaffSchemeOfWork.jsx:1-31](file://src/pages_components/StaffSchemeOfWork.jsx#L1-L31)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/scheme_of_work/page.jsx#L1-L7)
- [StaffSchemeOfWork.jsx:1-31](file://src/pages_components/StaffSchemeOfWork.jsx#L1-L31)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

## Core Components
- Route entry point: A minimal client route that imports and renders the page component.
- Scheme of Work page: Declares the target database table, title, blurb, and field definitions for creating/editing records. It also defines list columns for viewing existing entries.
- AcademicsKit: A configuration-driven React component factory that builds a full CRUD interface with:
  - Scoped data loading (only rows for classes/subjects the user may teach)
  - Search and class filter
  - Form modal with dynamic fields (text, textarea, select, date, number, file)
  - File upload to storage bucket under an academics folder
  - Save/update/delete operations with audit logging
  - Term and Academic Session injection into forms when enabled
- Scope utilities: Provide staff permissions, class/subject pairs, and write guards to prevent out-of-scope edits.
- Subject utilities: Define available subjects per grade level and normalization helpers.

**Section sources**
- [StaffSchemeOfWork.jsx:1-31](file://src/pages_components/StaffSchemeOfWork.jsx#L1-L31)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [AcademicsKit.jsx:107-184](file://src/pages_components/AcademicsKit.jsx#L107-L184)
- [AcademicsKit.jsx:186-298](file://src/pages_components/AcademicsKit.jsx#L186-L298)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

## Architecture Overview
The system follows a layered architecture:
- Presentation layer: Next.js route and React components
- Business logic layer: Configuration-driven form handling, validation, and scope checks
- Data layer: Supabase client for relational data and storage for files
- Security layer: Staff scope resolution and write guard interception

```mermaid
sequenceDiagram
participant User as "Teacher"
participant Route as "Route page.jsx"
participant Page as "StaffSchemeOfWork.jsx"
participant Kit as "AcademicsKit.jsx"
participant Scope as "scope.js"
participant DB as "Supabase"
participant Store as "Storage Bucket"
User->>Route : Open /scheme_of_work
Route-->>Page : Render page component
Page->>Kit : makeAcademicsPage(config)
Kit->>Scope : useScopedOptions()
Kit->>DB : Load rows from jmis_scheme_of_work
DB-->>Kit : Rows filtered by scope
User->>Kit : Create/Edit record
Kit->>Store : Upload file (optional)
Store-->>Kit : Public URL
Kit->>DB : Insert/Update row
DB-->>Kit : Success
Kit-->>User : Show success toast and updated list
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/scheme_of_work/page.jsx#L1-L7)
- [StaffSchemeOfWork.jsx:1-31](file://src/pages_components/StaffSchemeOfWork.jsx#L1-L31)
- [AcademicsKit.jsx:71-90](file://src/pages_components/AcademicsKit.jsx#L71-L90)
- [AcademicsKit.jsx:117-129](file://src/pages_components/AcademicsKit.jsx#L117-L129)
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)

## Detailed Component Analysis

### Curriculum Planning Interface
- Purpose: Allow teachers to create and manage term-wise schemes of work for each class and subject they are assigned to teach.
- Key features:
  - Class and subject selection constrained by staff assignment scope
  - Optional academic session and term fields injected automatically or via dropdown
  - Topic and content fields for outlining coverage and notes
  - File attachment support for detailed plans or resources
  - List view showing topic, class, subject, term/session, attached file link, and creation date
  - Search and class filter for quick navigation
  - Audit logging for add/update/delete actions

```mermaid
flowchart TD
Start(["Open Scheme of Work"]) --> Load["Load scoped rows from DB"]
Load --> View{"Search or Filter?"}
View --> |Yes| Filter["Apply search/class filter"]
View --> |No| Action{"Create/Edit/Delete?"}
Filter --> Action
Action --> |Create| NewForm["Open new form modal"]
Action --> |Edit| EditForm["Open edit form modal"]
Action --> |Delete| ConfirmDel["Confirm delete"]
NewForm --> Validate["Validate required fields and scope"]
EditForm --> Validate
Validate --> |Valid| Save["Save to DB (insert/update)"]
Validate --> |Invalid| ToastErr["Show validation error"]
Save --> Upload{"Attach file?"}
Upload --> |Yes| UploadFile["Upload to storage"]
Upload --> |No| Done["Refresh list"]
UploadFile --> Done
ConfirmDel --> Del["Delete row"]
Del --> Done
ToastErr --> End(["End"])
Done --> End
```

**Diagram sources**
- [AcademicsKit.jsx:71-90](file://src/pages_components/AcademicsKit.jsx#L71-L90)
- [AcademicsKit.jsx:107-141](file://src/pages_components/AcademicsKit.jsx#L107-L141)
- [AcademicsKit.jsx:143-184](file://src/pages_components/AcademicsKit.jsx#L143-L184)
- [AcademicsKit.jsx:186-298](file://src/pages_components/AcademicsKit.jsx#L186-L298)

**Section sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [AcademicsKit.jsx:107-184](file://src/pages_components/AcademicsKit.jsx#L107-L184)
- [AcademicsKit.jsx:186-298](file://src/pages_components/AcademicsKit.jsx#L186-L298)

### Term-wise Organization and Academic Calendar Integration
- Academic session and term fields are supported across academic pages:
  - Terms are defined centrally and used in dropdowns
  - Current academic session can be pre-filled from scope settings
- Assignments include due dates, enabling deadline management aligned with terms and sessions
- Lesson plans include week, term, and session fields, allowing alignment between schemes of work and daily teaching activities

```mermaid
classDiagram
class AcademicsKit {
+TERMS : array
+makeAcademicsPage(config)
+uploadAcademicFile(file, folder)
+useScopedOptions()
}
class StaffSchemeOfWork {
+table : string
+title : string
+withTerm : boolean
+withSession : boolean
+columns : array
+listColumns : array
}
class StaffAssignments {
+due_date : date
+assignment_type : enum
}
class LessonPlanApi {
+emptyPlan()
+defaultSteps()
}
AcademicsKit <|-- StaffSchemeOfWork
AcademicsKit <|-- StaffAssignments
LessonPlanApi ..> AcademicsKit : "shares session/term concepts"
```

**Diagram sources**
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)

**Section sources**
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)

### Progress Tracking and Reporting
- Progress is tracked via:
  - Topic and content fields summarizing coverage and notes
  - Attached files providing detailed plans or resources
  - Creation timestamps visible in list view
- Reporting capabilities:
  - List view supports searching and filtering by class
  - Attachments open directly from the list
  - Audit logs capture add/update/delete actions for accountability

```mermaid
sequenceDiagram
participant Teacher as "Teacher"
participant Kit as "AcademicsKit.jsx"
participant DB as "Supabase"
participant Log as "Audit Log"
Teacher->>Kit : Add/Update Scheme of Work
Kit->>DB : Persist row (class, subject, topic, content, term, session, file_url)
DB-->>Kit : Record id and metadata
Kit->>Log : logAction({action, targetTable, recordId, details})
Log-->>Kit : Acknowledged
Kit-->>Teacher : Success toast and updated list
```

**Diagram sources**
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [AcademicsKit.jsx:186-298](file://src/pages_components/AcademicsKit.jsx#L186-L298)

**Section sources**
- [AcademicsKit.jsx:143-175](file://src/pages_components/AcademicsKit.jsx#L143-L175)
- [AcademicsKit.jsx:186-298](file://src/pages_components/AcademicsKit.jsx#L186-L298)

### Template System and Standardization
- While there is no explicit “template” object stored for schemes of work, standardization is achieved through:
  - Reusable configuration-driven page builder (makeAcademicsPage)
  - Shared term/session fields and consistent column definitions
  - Subject lists per grade level ensuring standardized offerings
- Lesson plans provide a more detailed template structure with steps and evaluation fields, which can align with scheme topics

```mermaid
flowchart TD
Config["Page config (table, title, columns)"] --> Builder["makeAcademicsPage()"]
Builder --> Form["Dynamic form fields"]
Builder --> List["List columns and filters"]
Subjects["Subject lists per grade"] --> Form
Terms["Terms and session"] --> Form
Form --> Save["Persist to DB"]
List --> Report["View and search records"]
```

**Diagram sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

**Section sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

### Alignment with Educational Goals
- Schemes of work outline topics and coverage; lesson plans detail objectives, prior knowledge, resources, and steps
- Teachers can align scheme topics with lesson plan objectives and activities
- Assignment due dates help schedule assessments tied to scheme milestones

```mermaid
graph LR
SoW["Scheme of Work<br/>topic + content"] --> LP["Lesson Plan<br/>objectives + steps"]
SoW --> Assign["Assignments<br/>due dates"]
LP --> Assess["Assessments"]
Assign --> Assess
```

**Diagram sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)

**Section sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)

### Data Models
Inferred from UI and API usage:
- jmis_scheme_of_work
  - class: string (select)
  - subject: string (select)
  - topic: string (free text)
  - content: string (textarea)
  - academic_session: string (optional, injected)
  - term: string (select from TERMS)
  - file_url: string (attachment URL)
  - created_at: timestamp
  - created_by: string (author email)
- jmis_assignments
  - class: string
  - subject: string
  - title: string
  - assignment_type: enum ["assignment", "assessment", "project"]
  - due_date: date
  - instructions: string
  - attachment_url: string
- jmis_lesson_plans
  - class, subject, academic_session, term, week, topic, sub_topic, lesson_no, duration, age, lesson_date
  - objectives, prior_knowledge, resources, possible_problems, steps[], evaluation, homework
  - teacher_name, head_teacher, review_status

**Section sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)

### Customization Options
- Subject lists are defined per grade level, enabling customization by class
- Class and subject selections are constrained by staff assignment scope
- Forms support different field types (text, textarea, select, date, number, file)
- List columns can be customized per page to highlight relevant information

**Section sources**
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [AcademicsKit.jsx:21-105](file://src/pages_components/AcademicsKit.jsx#L21-L105)

## Dependency Analysis
Key dependencies and relationships:
- Route depends on the page component
- Page depends on AcademicsKit for UI and behavior
- AcademicsKit depends on:
  - StaffContext (from StaffShell) for scope and session
  - Scope utilities for permission checks and normalization
  - Subject utilities for class/subject options
  - Supabase client for data and storage
- Write guard intercepts Supabase writes to enforce scope rules
- Lesson plans and assignments share common academic concepts (session, term)

```mermaid
graph TB
Route["Route page.jsx"] --> Page["StaffSchemeOfWork.jsx"]
Page --> Kit["AcademicsKit.jsx"]
Kit --> StaffShell["StaffShell.jsx"]
Kit --> Scope["scope.js"]
Kit --> Subjects["subjectUtils.js"]
Kit --> DB["Supabase Client"]
WriteGuard["writeGuard.js"] --> DB
LessonPlan["lessonPlanApi.js"] --> DB
Assignments["StaffAssignments.jsx"] --> Kit
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/scheme_of_work/page.jsx#L1-L7)
- [StaffSchemeOfWork.jsx:1-31](file://src/pages_components/StaffSchemeOfWork.jsx#L1-L31)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)

**Section sources**
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Performance Considerations
- Data loading limits: The academics kit loads up to 500 rows ordered by creation time; consider pagination if datasets grow large.
- Filtering: Client-side search and class filtering reduce server load but may become slower with many records.
- File uploads: Each upload creates a unique path; ensure storage quotas and CDN caching are configured appropriately.
- Scope checks: Server-side guards complement client-side checks; keep scope resolution efficient by minimizing repeated queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Ensure the logged-in email matches a staff record; otherwise sign-out and retry login.
- Account blocked or suspended: Sign out and contact administrator.
- Out-of-scope writes: The write guard blocks inserts/updates outside assigned classes/subjects; verify scope and try again.
- Upload failures: Check storage permissions and network; errors are surfaced via toast messages.
- Missing class/subject options: Verify staff assignments and subject lists for the selected grade level.

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffShell.jsx:142-169](file://src/components/StaffShell.jsx#L142-L169)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [AcademicsKit.jsx:117-129](file://src/pages_components/AcademicsKit.jsx#L117-L129)
- [AcademicsKit.jsx:131-141](file://src/pages_components/AcademicsKit.jsx#L131-L141)

## Conclusion
The scheme of work planning system provides a flexible, configuration-driven interface for teachers to plan curriculum content term-wise, attach supporting documents, and track progress. It integrates with lesson plans and assignments to align teaching activities with educational goals, while enforcing strict access controls based on staff assignments. The system’s modular design allows easy customization for different subjects and grade levels, and supports robust reporting through searchable lists and audit logs.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Curriculum Structures
- Lower primary (Year 1–6): Basic Science, Physical and Health Education, ICT, Pre-Vocational, Numeracy, Literacy, Diction, Cultural and creative arts, Geography, Christian Religious Knowledge, Music, Handwriting
- Upper primary/junior secondary (Year 7–9): Adds Home Economics, Basic Technology, History, Literature, Biology, Business Studies, Civic Education, Social Studies, Agriculture Studies, Physics, Chemistry, Mathematics, English

**Section sources**
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)

### Planning Workflow Examples
- Create a scheme of work entry: Select class and subject, specify topic and content, optionally attach a file, and save. The system validates scope and persists the record.
- Align with lesson plans: Use scheme topics to inform lesson objectives and steps; reference scheme coverage in lesson plans for coherence.
- Schedule assessments: Create assignments with due dates aligned to scheme milestones; students see these in their portal.

**Section sources**
- [StaffSchemeOfWork.jsx:7-31](file://src/pages_components/StaffSchemeOfWork.jsx#L7-L31)
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)
- [StaffAssignments.jsx:1-33](file://src/pages_components/StaffAssignments.jsx#L1-L33)

### Tools for Aligning Teaching Activities with Educational Goals
- Lesson plan templates: Structured fields for objectives, prior knowledge, resources, steps, evaluation, and homework
- Print-ready lesson plan document: Professional rendering for sharing and archiving

**Section sources**
- [lessonPlanApi.js:1-43](file://src/utils/lessonPlanApi.js#L1-L43)
- [LessonPlanDoc.jsx:1-99](file://src/components/LessonPlanDoc.jsx#L1-L99)