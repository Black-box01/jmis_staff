# Academic Management Suite

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
- [StaffLessonPlans.jsx](file://src/pages_components/StaffLessonPlans.jsx)
- [ScopeGate.jsx](file://src/components/ScopeGate.jsx)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [scope.js](file://src/utils/scope.js)
- [lessonPlanApi.js](file://src/utils/lessonPlanApi.js)
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [LessonPlanDoc.jsx](file://src/components/LessonPlanDoc.jsx)
- [results page route](file://app/(staff)/results/page.jsx)
- [cbt_questions page route](file://app/(staff)/cbt_questions/page.jsx)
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
This document provides comprehensive documentation for the Academic Management Suite, focusing on educational tools and workflows available to staff. It covers:
- Results management: grade entry, calculations, CSV/XLSX import/export, and email notifications
- CBT questions system: creating and managing computer-based test questions across session types and organizing test sessions
- Lesson plan management: creating documents, using templates, and file organization
- Additional academic features: assignments tracking, notes and resources sharing, scheme of work planning, and participation monitoring
- Data models, API integrations, user workflows, and permission-based access controls

The suite is built with Next.js and React, uses Supabase for data and storage, and integrates email notifications via a server endpoint.

## Project Structure
The application follows a Next.js App Router structure under app/(staff) for staff-only routes, with shared pages components in src/pages_components, reusable UI in src/components, utilities in src/utils, and API helpers in src/api.

```mermaid
graph TB
subgraph "Routes"
R1["Results Route"]
R2["CBT Questions Route"]
R3["Lesson Plans Route"]
end
subgraph "Pages Components"
P1["Result.jsx"]
P2["CbtQuestions.jsx"]
P3["StaffLessonPlans.jsx"]
P4["AcademicsKit.jsx"]
end
subgraph "Components"
C1["ScopeGate.jsx"]
C2["LessonPlanDoc.jsx"]
end
subgraph "Utilities"
U1["writeGuard.js"]
U2["scope.js"]
U3["lessonPlanApi.js"]
end
subgraph "API"
A1["emailNotificationService.js"]
end
R1 --> P1
R2 --> P2
R3 --> P3
P1 --> C1
P2 --> C1
P3 --> C2
P3 --> U3
P1 --> A1
P2 --> A1
P1 --> U1
P2 --> U1
P1 --> U2
P2 --> U2
P3 --> U2
```

**Diagram sources**
- [results page route:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [cbt_questions page route:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)
- [Result.jsx:1-800](file://src/pages_components/Result.jsx#L1-L800)
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)

**Section sources**
- [package.json:1-36](file://package.json#L1-L36)

## Core Components
- Results management (Result.jsx): Handles student result entry per term, subject mapping, grading logic, attendance integration, class statistics visualization, XLSX export, and audit logging.
- CBT questions (CbtQuestions.jsx): Manages objective, completion, and essay question sets; supports manual entry and JSON/DOCX upload; stores images in storage; sends email notifications and audit logs.
- Lesson plans (StaffLessonPlans.jsx + lessonPlanApi.js + LessonPlanDoc.jsx): Provides a structured editor for lesson plans, preview/print as PDF, and review workflow with statuses.
- Scope and permissions (ScopeGate.jsx, writeGuard.js, scope.js): Enforces staff assignment-based access at both UI and network layers.
- Shared academics toolkit (AcademicsKit.jsx): Reusable CRUD screen generator for academic tables with scoped options and file uploads.

**Section sources**
- [Result.jsx:1-800](file://src/pages_components/Result.jsx#L1-L800)
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

## Architecture Overview
The system enforces role-based scoping through two layers:
- UI layer: ScopeGate hides or disables out-of-scope options in selects/datalists based on the signed-in staff member’s assignments.
- Network layer: writeGuard intercepts Supabase insert/update/upsert calls and rejects payloads outside the staff member’s assigned classes/subjects.

Data flows use Supabase client for reads/writes and Supabase Storage for files. Email notifications are sent via a server endpoint from the email service helper.

```mermaid
sequenceDiagram
participant User as "Staff User"
participant Route as "Next Route"
participant Page as "Page Component"
participant Guard as "ScopeGate / writeGuard"
participant DB as "Supabase"
participant Store as "Storage"
participant Email as "Email API"
User->>Route : Navigate to feature
Route->>Page : Render guarded component
Page->>Guard : Perform read/write
Guard-->>DB : Allow/Deny request
alt Write allowed
Page->>DB : Insert/Update/Upset
Page->>Store : Upload file (optional)
Page->>Email : Send notification (optional)
else Write blocked
Guard-->>Page : Block with reason
end
```

**Diagram sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)

## Detailed Component Analysis

### Results Management
- Grade entry and calculations: Supports primary and secondary grading levels, merges default subjects with saved results, computes totals, grades, and remarks per subject and overall.
- Attendance integration: Pulls current-term attendance to prefill present/absent days when available.
- Class statistics: Aggregates per-class completion metrics and renders a stacked bar chart showing recorded vs not recorded pupils.
- Export: Generates XLSX with term-specific columns and filters by individual student name.
- Audit and notifications: Logs actions and can send email notifications (service provided).

```mermaid
flowchart TD
Start(["Select Student, Class, Term"]) --> LoadExisting["Load existing result or archive"]
LoadExisting --> MergeSubjects["Merge default subjects with saved subjects"]
MergeSubjects --> ComputeGrades["Compute per-subject totals, grades, remarks"]
ComputeGrades --> AttendancePrefill["Prefill attendance if available"]
AttendancePrefill --> SaveOrUpdate{"Save or Update?"}
SaveOrUpdate --> |Save| Persist["Persist to jmis_result"]
SaveOrUpdate --> |Export| BuildSheet["Build XLSX sheet"]
Persist --> Notify["Audit log + optional email"]
BuildSheet --> Download["Download .xlsx"]
Notify --> End(["Done"])
Download --> End
```

**Diagram sources**
- [Result.jsx:1-800](file://src/pages_components/Result.jsx#L1-L800)

**Section sources**
- [Result.jsx:1-800](file://src/pages_components/Result.jsx#L1-L800)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)

### CBT Questions System
- Question types: Objective (multiple choice), Completion (fill-in-the-blank), Essay (free text).
- Creation and editing: Manual entry or bulk import from JSON/DOCX; image attachments stored in Supabase Storage.
- Session management: Each set includes metadata such as subject, class, term, duration, purpose, and session type.
- Notifications and audit: On create/update/delete, logs actions and optionally sends email notifications.

```mermaid
sequenceDiagram
participant Teacher as "Teacher"
participant UI as "CbtQuestions.jsx"
participant DB as "Supabase"
participant Store as "Storage"
participant Email as "Email API"
Teacher->>UI : Add/Edit/Delete Question Set
UI->>Store : Upload image (if any)
UI->>DB : Insert/Update/Delete in jmis_cbt* table
DB-->>UI : Success/Failure
UI->>Email : Send notification (optional)
UI-->>Teacher : Toast feedback
```

**Diagram sources**
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)

**Section sources**
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)

### Lesson Plan Management
- Editor: Structured form with fields for class, subject, topic, objectives, steps, evaluation, homework, and sign-off.
- Templates: Default step rows mirror the school’s paper template; preview renders a print-ready document.
- Review workflow: Plans are created with status pending; admin can update review status.
- File organization: Uses shared storage bucket for attachments where applicable.

```mermaid
classDiagram
class LessonPlanForm {
+class
+subject
+topic
+objectives
+steps[]
+evaluation
+homework
+review_status
}
class LessonPlanDoc {
+render(plan)
}
class LessonPlanApi {
+listPlans()
+savePlan(form)
+deletePlan(id)
+setReview(id,status,reviewer)
}
LessonPlanForm --> LessonPlanApi : "uses"
LessonPlanDoc --> LessonPlanForm : "renders"
```

**Diagram sources**
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)

**Section sources**
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)

### Assignments, Notes, Scheme of Work, Participation
- Generics: The AcademicsKit provides a configurable CRUD screen for academic tables (e.g., assignments, notes, scheme of work) with scoped options, search, filtering, and file uploads.
- Permissions: All writes are validated against staff scope before reaching the database.

```mermaid
flowchart TD
A["User opens Academics screen"] --> B["Load scoped classes/subjects"]
B --> C["List records from configured table"]
C --> D{"Create/Edit/Delete?"}
D --> |Create/Edit| E["Validate required fields + scope"]
E --> F["Insert/Update via Supabase"]
F --> G["Log action + toast"]
D --> |Delete| H["Delete record + log"]
```

**Diagram sources**
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

**Section sources**
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Dependency Analysis
- UI routing wraps core pages with ScopeGate to enforce scoped selection.
- writeGuard patches Supabase client methods to block out-of-scope writes early.
- scope.js defines normalization and guard rules used by both UI and network guards.
- emailNotificationService centralizes recipient resolution and email dispatch via a server endpoint.

```mermaid
graph LR
ScopeGate["ScopeGate.jsx"] --> Result["Result.jsx"]
ScopeGate --> Cbt["CbtQuestions.jsx"]
writeGuard["writeGuard.js"] --> Supabase["Supabase Client"]
scope["scope.js"] --> writeGuard
scope --> ScopeGate
Result --> Email["emailNotificationService.js"]
Cbt --> Email
```

**Diagram sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [Result.jsx:1-800](file://src/pages_components/Result.jsx#L1-L800)
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)

**Section sources**
- [ScopeGate.jsx:1-96](file://src/components/ScopeGate.jsx#L1-L96)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)

## Performance Considerations
- Batched queries: CBT questions fetch multiple tables concurrently to reduce load time.
- Local state optimization: Results page maintains local maps and normalized keys to avoid repeated computations.
- Chart rendering: Stacked bar charts are configured for responsiveness and minimal reflows.
- File uploads: Images and attachments are uploaded to storage with unique paths to prevent collisions.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Out-of-scope writes: If a save fails with a scope-related message, verify the staff member’s class/subject assignments and ensure the target row’s class/subject matches their scope.
- Missing recipients: Email notifications may fail if no recipients are configured in settings; check the email recipients configuration.
- Import errors: DOCX/JSON imports require specific formats; ensure correct question structures and option markers.
- Preview issues: Lesson plan preview relies on print styles; ensure the overlay container is visible and browser print dialog is accessible.

**Section sources**
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)
- [CbtQuestions.jsx:1-800](file://src/pages_components/CbtQuestions.jsx#L1-L800)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)

## Conclusion
The Academic Management Suite provides a robust, permission-aware platform for staff to manage results, CBT questions, lesson plans, and other academic artifacts. Two-layer scoping ensures safe operations, while modular components enable consistent UX and extensibility. Email notifications and audit logs support accountability and communication.

[No sources needed since this section summarizes without analyzing specific files]