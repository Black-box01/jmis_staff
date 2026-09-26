# Lesson Plans Management

<cite>
**Referenced Files in This Document**
- [StaffLessonPlans.jsx](file://src/pages_components/StaffLessonPlans.jsx)
- [LessonPlanDoc.jsx](file://src/components/LessonPlanDoc.jsx)
- [lessonPlanApi.js](file://src/utils/lessonPlanApi.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [scope.js](file://src/utils/scope.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [page.jsx](file://app/(staff)/lesson_plans/page.jsx)
- [LessonPlanDoc.css](file://src/styles/LessonPlanDoc.css)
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
This document explains the lesson plans management system used by staff to create, edit, preview, and print standardized lesson plans. It covers:
- The document creation and editing interface for teachers
- The template system that standardizes lesson planning structure
- File organization and data model conventions
- The LessonPlanDoc component for rendering a print-ready A4 document
- Integration with Supabase for storing lesson plan metadata
- Review workflow and versioning via status fields
- Sharing mechanisms between teachers through shared database records
- Guidance on file formats, storage limits, and backup strategies

The system is built as a Next.js application with React components, a client-side API layer, and Supabase as the backend for relational data.

## Project Structure
The lesson plans feature spans several layers:
- Route entry point under app/(staff)/lesson_plans
- Page component StaffLessonPlans.jsx for listing, creating, editing, and previewing plans
- Data layer lessonPlanApi.js for CRUD operations against Supabase
- Rendering component LessonPlanDoc.jsx for print-ready output
- Styling LessonPlanDoc.css for A4 layout and print behavior
- Authentication and scope utilities (StaffShell.jsx, scope.js) for access control
- Supabase client configuration (supabaseClient.js)

```mermaid
graph TB
Route["Route page.jsx"] --> Page["StaffLessonPlans.jsx"]
Page --> Api["lessonPlanApi.js"]
Page --> Doc["LessonPlanDoc.jsx"]
Page --> Scope["scope.js"]
Page --> Shell["StaffShell.jsx"]
Api --> Client["supabaseClient.js"]
Doc --> Styles["LessonPlanDoc.css"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/lesson_plans/page.jsx#L1-L7)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/lesson_plans/page.jsx#L1-L7)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Core Components
- StaffLessonPlans.jsx: Main UI for listing, filtering, creating, editing, deleting, and previewing lesson plans. Integrates validation, audit logging, and review status display.
- LessonPlanDoc.jsx: Print-ready renderer mirroring the school’s paper form, including header, metadata grid, lesson structure table, evaluation/homework, and sign-off section.
- lessonPlanApi.js: Shared data layer for listing, retrieving, saving, deleting, and reviewing lesson plans; normalizes rows and defines default templates.
- supabaseClient.js: Initializes the Supabase client using environment variables.
- scope.js: Provides staff permissions and write guards based on class/subject assignments.
- StaffShell.jsx: Authenticated shell providing context, navigation, and role-based visibility.
- LessonPlanDoc.css: A4 print styles and editor helpers for step rows and overlays.

Key responsibilities:
- Data persistence: Supabase table jmis_lesson_plans
- Template scaffolding: emptyPlan() and defaultSteps()
- Validation and scoping: mayTeach(), guardWrite()
- Printing: CSS @media print rules and overlay

**Section sources**
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)

## Architecture Overview
The lesson plans flow connects user interactions to a normalized data model and Supabase storage. Teachers author plans within a modal editor, which validates inputs and enforces scope. On save, plans are inserted or updated with a review_status field. Administrators can update review status via an admin flow (not shown here). The same data is rendered by LessonPlanDoc for preview and printing.

```mermaid
sequenceDiagram
participant Teacher as "Teacher"
participant Page as "StaffLessonPlans.jsx"
participant Api as "lessonPlanApi.js"
participant DB as "Supabase (jmis_lesson_plans)"
participant Render as "LessonPlanDoc.jsx"
Teacher->>Page : Open New/Edit Lesson Plan
Page->>Page : Validate fields + scope
Page->>Api : savePlan(form, {editing, authorEmail})
Api->>DB : insert/update row
DB-->>Api : normalized row
Api-->>Page : saved plan
Page->>Render : setPreview(saved)
Render-->>Teacher : Print-ready A4 document
```

**Diagram sources**
- [StaffLessonPlans.jsx:91-113](file://src/pages_components/StaffLessonPlans.jsx#L91-L113)
- [lessonPlanApi.js:76-110](file://src/utils/lessonPlanApi.js#L76-L110)
- [LessonPlanDoc.jsx:23-147](file://src/components/LessonPlanDoc.jsx#L23-L147)

## Detailed Component Analysis

### LessonPlanDoc Component
Purpose:
- Renders a normalized lesson plan object into a professional A4 layout.
- Supports optional school branding (name, location, logo).
- Displays metadata, lesson steps, evaluation/homework, and sign-off sections.
- Designed for print: uses id="lp-print" and CSS @media print to isolate the sheet.

Data contract:
- Accepts a normalized plan object with fields such as subject, class, topic, sub_topic, term, week, lesson_no, duration, age, academic_session, objectives, prior_knowledge, resources, possible_problems, steps[], evaluation, homework, teacher_name, head_teacher, lesson_date.
- Steps array items include step, time, teacher, student.

Rendering highlights:
- Header with school name/location and logos
- Metadata grid table
- Lesson structure table with columns Step/Activity, Time, Teacher Activities, Student Activities
- Evaluation/Homework grid
- Sign-off area for teacher, head teacher, and date

Print behavior:
- Overlay hides non-print elements
- Only #lp-print content is visible during print
- Repeats table headers across pages

```mermaid
classDiagram
class LessonPlanDoc {
+plan : object
+school : object
+render() JSX
}
class NormalizedPlan {
+string subject
+string class
+string topic
+string sub_topic
+string term
+number week
+string lesson_no
+string duration
+string age
+string academic_session
+string objectives
+string prior_knowledge
+string resources
+string possible_problems
+steps : Step[]
+string evaluation
+string homework
+string teacher_name
+string head_teacher
+string lesson_date
}
class Step {
+string step
+string time
+string teacher
+string student
}
LessonPlanDoc --> NormalizedPlan : "renders"
NormalizedPlan --> Step : "contains"
```

**Diagram sources**
- [LessonPlanDoc.jsx:23-147](file://src/components/LessonPlanDoc.jsx#L23-L147)

**Section sources**
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)

### StaffLessonPlans Page
Responsibilities:
- Lists all lesson plans, filtered by current staff scope and class filter
- Opens a modal editor for new/editing plans
- Validates required fields and scope before saving
- Saves plans via lessonPlanApi.savePlan and logs actions
- Deletes plans with confirmation and audit logging
- Shows review status badges and last updated dates
- Opens a full-screen preview overlay to print/save as PDF

Editor features:
- Class and subject selection constrained by subjectsFor()
- Academic session pre-filled from scope.session
- Term dropdown from TERMS
- Topic, sub-topic, week, lesson number, duration, age
- Objectives, prior knowledge, resources, possible problems
- Dynamic lesson structure steps with add/remove
- Evaluation, homework, teacher/head teacher names, lesson date

Validation and scope:
- Requires class and subject
- Enforces mayTeach(class, subject)
- Requires at least topic or objective text

Review workflow:
- New plans have review_status = pending
- Admins can change status via setReview() (admin-only function)

```mermaid
flowchart TD
Start(["Open Lesson Plans"]) --> Load["Load plans via listPlans()"]
Load --> Filter["Filter by class and search"]
Filter --> Actions{"User Action?"}
Actions --> |New| OpenNew["Open editor with emptyPlan()"]
Actions --> |Edit| OpenEdit["Open editor with existing plan"]
OpenNew --> Validate["Validate fields + scope"]
OpenEdit --> Validate
Validate --> Valid{"Valid?"}
Valid --> |No| ShowError["Show toast warning"]
Valid --> |Yes| Save["savePlan(form, {editing, authorEmail})"]
Save --> Log["logAction(add/update)"]
Log --> UpdateUI["Update rows state"]
UpdateUI --> Preview{"Save & Preview?"}
Preview --> |Yes| SetPreview["setPreview(saved)"]
Preview --> |No| Close["Close modal"]
SetPreview --> Print["window.print()"]
Actions --> |Delete| Confirm["Confirm delete"]
Confirm --> Delete["deletePlan(id)"]
Delete --> RemoveRow["Remove from rows"]
```

**Diagram sources**
- [StaffLessonPlans.jsx:50-123](file://src/pages_components/StaffLessonPlans.jsx#L50-L123)
- [StaffLessonPlans.jsx:125-132](file://src/pages_components/StaffLessonPlans.jsx#L125-L132)
- [StaffLessonPlans.jsx:201-291](file://src/pages_components/StaffLessonPlans.jsx#L201-L291)

**Section sources**
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)

### Data Layer: lessonPlanApi.js
Responsibilities:
- Defines the table name and review statuses
- Provides emptyPlan() and defaultSteps() for consistent scaffolding
- Normalizes raw DB rows to ensure steps is always an array of objects
- Implements listPlans(), getPlan(), savePlan(), deletePlan(), setReview()

Template system:
- emptyPlan(): initializes all fields expected by the editor and renderer
- defaultSteps(): provides a scaffolded set of steps mirroring the paper form

Normalization:
- Handles steps stored as JSON string or array
- Ensures each step has step, time, teacher, student keys

CRUD operations:
- listPlans(): fetches up to 500 rows ordered by updated_at
- getPlan(): retrieves a single plan by id
- savePlan(): inserts new plans with submitted_by and review_status=pending; updates existing plans
- deletePlan(): deletes by id
- setReview(): updates review_status and reviewed_by (admin-only)

```mermaid
flowchart TD
Input["Form data"] --> Normalize["normalize(row)"]
Normalize --> StepsCheck{"steps is array?"}
StepsCheck --> |No| Parse["Parse JSON or []"]
StepsCheck --> |Yes| MapSteps["Map to {step,time,teacher,student}"]
Parse --> MapSteps
MapSteps --> Output["Normalized plan"]
```

**Diagram sources**
- [lessonPlanApi.js:48-56](file://src/utils/lessonPlanApi.js#L48-L56)

**Section sources**
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)

### Supabase Integration
- supabaseClient.js creates a client using NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
- All lesson plan operations use this client to interact with the jmis_lesson_plans table.
- No direct file uploads are implemented for lesson plans in this codebase; only metadata is persisted.

Environment requirements:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [lessonPlanApi.js:58-127](file://src/utils/lessonPlanApi.js#L58-L127)

### Access Control and Scope
- StaffShell.jsx loads staff profile and sets active scope, enabling role-based navigation.
- scope.js computes permissions based on jmis_staff and jmis_staff_assignments:
  - class_teacher grants full access to a class
  - subject_teacher grants access to specific subject/class pairs
  - mayTeach(class, subject) enforces write constraints
  - guardWrite(table, rows) defensively blocks out-of-scope writes for tables including jmis_lesson_plans

Integration points:
- StaffLessonPlans.jsx uses mayTeach() to prevent saving plans outside assigned classes/subjects
- Audit logging includes targetTable and details for lesson plans

**Section sources**
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [StaffLessonPlans.jsx:83-89](file://src/pages_components/StaffLessonPlans.jsx#L83-L89)

## Dependency Analysis
High-level dependencies:
- Route page.jsx imports StaffLessonPlans.jsx
- StaffLessonPlans.jsx depends on:
  - lessonPlanApi.js for data operations
  - scope.js for permissions
  - StaffShell.jsx context for staff info
  - LessonPlanDoc.jsx for rendering
  - supabaseClient.js indirectly via lessonPlanApi.js
- LessonPlanDoc.jsx depends on LessonPlanDoc.css for styling and print behavior

```mermaid
graph LR
page_jsx["app/(staff)/lesson_plans/page.jsx"] --> staff_page["src/pages_components/StaffLessonPlans.jsx"]
staff_page --> api["src/utils/lessonPlanApi.js"]
staff_page --> doc["src/components/LessonPlanDoc.jsx"]
staff_page --> scope["src/utils/scope.js"]
staff_page --> shell["src/components/StaffShell.jsx"]
api --> client["src/supabaseClient.js"]
doc --> css["src/styles/LessonPlanDoc.css"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/lesson_plans/page.jsx#L1-L7)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/lesson_plans/page.jsx#L1-L7)
- [StaffLessonPlans.jsx:1-304](file://src/pages_components/StaffLessonPlans.jsx#L1-L304)
- [lessonPlanApi.js:1-127](file://src/utils/lessonPlanApi.js#L1-L127)
- [LessonPlanDoc.jsx:1-148](file://src/components/LessonPlanDoc.jsx#L1-L148)
- [LessonPlanDoc.css:1-213](file://src/styles/LessonPlanDoc.css#L1-L213)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Performance Considerations
- List operation limit: listPlans() caps results at 500 rows to avoid large payloads. For larger datasets, consider server-side pagination or filtering by class/term.
- Normalization cost: normalize() parses JSON when needed; ensure steps are stored as arrays to minimize parsing overhead.
- UI responsiveness: Filtering and search are performed client-side; keep the dataset manageable or implement server-side search.
- Print performance: The print stylesheet isolates the A4 sheet; avoid heavy DOM nodes in the preview overlay.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Cannot load lesson plans: Check Supabase connection and environment variables. Verify jmis_lesson_plans table exists and is accessible.
- Save fails due to scope: Ensure the teacher is assigned to the selected class/subject. Use mayTeach() logic to validate before saving.
- Steps not rendering: Ensure steps is an array of objects with step/time/teacher/student keys. normalize() will parse JSON strings but malformed JSON will result in an empty array.
- Print layout issues: Confirm the element with id="lp-print" is present and not hidden by other styles. The @media print rules hide everything except #lp-print.
- Review status not updating: setReview() is admin-only; verify admin permissions and that the reviewer field is populated.

Operational notes:
- Audit logging: Add/update/delete actions are logged with targetTable and details for traceability.
- Status badges: pending, reviewed, approved, revision map to visual indicators.

**Section sources**
- [StaffLessonPlans.jsx:50-63](file://src/pages_components/StaffLessonPlans.jsx#L50-L63)
- [StaffLessonPlans.jsx:83-113](file://src/pages_components/StaffLessonPlans.jsx#L83-L113)
- [lessonPlanApi.js:48-56](file://src/utils/lessonPlanApi.js#L48-L56)
- [lessonPlanApi.js:118-126](file://src/utils/lessonPlanApi.js#L118-L126)
- [LessonPlanDoc.css:185-212](file://src/styles/LessonPlanDoc.css#L185-L212)

## Conclusion
The lesson plans management system provides a robust, standardized workflow for teachers to author, review, and print lesson plans. It leverages Supabase for reliable data storage, enforces role-based access control, and offers a clean print-ready document renderer. While file attachments are not part of the lesson plan module in this codebase, the architecture supports future extensions for sharing materials via existing storage patterns elsewhere in the application.

[No sources needed since this section summarizes without analyzing specific files]