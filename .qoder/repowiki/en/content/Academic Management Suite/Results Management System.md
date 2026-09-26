# Results Management System

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/results/page.jsx)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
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
This document explains the results management system used by staff to record, calculate, preview, export, and publish student grades across classes and terms. It covers:
- Grade calculation algorithms and remark generation
- Data transformation for subject entries and overall summaries
- Exporting results to Excel (XLSX) with filtering by term, type, and scope
- User interface flows for viewing, editing, and managing results
- Supabase integration for storing and retrieving result data
- Email notifications on upload/update/publish actions
- Error handling and validation strategies

Note: The current implementation does not include CSV/XLSX import functionality; it supports XLSX export only.

## Project Structure
The results feature is implemented as a Next.js client route that renders a React component responsible for all user interactions and data operations.

```mermaid
graph TB
A["app/(staff)/results/page.jsx"] --> B["src/pages_components/Result.jsx"]
B --> C["src/supabaseClient.js"]
B --> D["src/utils/subjectUtils.js"]
B --> E["src/api/emailNotificationService.js"]
B --> F["src/utils/writeGuard.js"]
```

**Diagram sources**
- [page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [Result.jsx:1-45](file://src/pages_components/Result.jsx#L1-L45)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [subjectUtils.js:1-30](file://src/utils/subjectUtils.js#L1-L30)
- [emailNotificationService.js:1-20](file://src/api/emailNotificationService.js#L1-L20)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)

**Section sources**
- [page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)
- [Result.jsx:1-45](file://src/pages_components/Result.jsx#L1-L45)

## Core Components
- Route wrapper: Applies role-based scoping via a guard component before rendering the results page.
- Result component: Central UI and logic for selecting student/class/term, entering scores, calculating totals and grades, previewing results, exporting to Excel, uploading/updating records, finalizing/publishing, and sending email notifications.
- Subject utilities: Provide normalized subject names, per-class subject lists, and grade-to-remark mappings.
- Supabase client: Configures the database client using environment variables.
- Email notification service: Sends emails via an internal API endpoint with recipients from settings or explicit list.
- Write guard: Enforces staff assignment scope on write operations to prevent out-of-scope updates.

**Section sources**
- [Result.jsx:109-166](file://src/pages_components/Result.jsx#L109-L166)
- [subjectUtils.js:190-392](file://src/utils/subjectUtils.js#L190-L392)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:24-127](file://src/api/emailNotificationService.js#L24-L127)
- [writeGuard.js:19-50](file://src/utils/writeGuard.js#L19-L50)

## Architecture Overview
The system follows a client-side React architecture backed by Supabase for persistence and an internal email API for notifications.

```mermaid
sequenceDiagram
participant U as "User"
participant R as "Result.jsx"
participant S as "Supabase Client"
participant DB as "jmis_result / jmis_student"
participant E as "Email Notification Service"
U->>R : Select Student, Class, Term, Purpose
R->>S : Fetch students, existing results, attendance
S-->>R : Data (students, results, attendance)
R->>R : Calculate totals, grades, remarks
U->>R : Enter/Edit scores
U->>R : Upload/Publish/Export
alt Upload or Update
R->>S : Insert/Update jmis_result
S-->>R : Success/Error
R->>E : Send email notification
E-->>R : Status
else Export
R->>S : Query jmis_result (filtered)
S-->>R : Records
R->>R : Build XLSX and download
end
```

**Diagram sources**
- [Result.jsx:238-310](file://src/pages_components/Result.jsx#L238-L310)
- [Result.jsx:1184-1437](file://src/pages_components/Result.jsx#L1184-L1437)
- [Result.jsx:1440-1492](file://src/pages_components/Result.jsx#L1440-L1492)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Detailed Component Analysis

### Results Page Route
- Wraps the main results component with a scope gate to enforce teacher/admin assignments.
- Ensures only authorized users can access and modify results within their assigned class/subject scope.

**Section sources**
- [page.jsx:1-15](file://app/(staff)/results/page.jsx#L1-L15)

### Result Component: UI and State
- Manages selection state for student, class, term, and purpose (full term vs midterm).
- Loads students, existing results, and attendance history; normalizes subjects and merges defaults with stored values.
- Provides input fields for test/project/examination or midterm score, auto-calculates totals and grades, and allows custom or auto remarks.

Key behaviors:
- Auto-fills attendance days present/absent based on active term settings and check-ins.
- Supports preview modal to review results before publishing.
- Displays completion statistics per class and per student with charts and progress bars.

**Section sources**
- [Result.jsx:109-166](file://src/pages_components/Result.jsx#L109-L166)
- [Result.jsx:316-413](file://src/pages_components/Result.jsx#L316-L413)
- [Result.jsx:441-567](file://src/pages_components/Result.jsx#L441-L567)
- [Result.jsx:569-959](file://src/pages_components/Result.jsx#L569-L959)
- [Result.jsx:961-1026](file://src/pages_components/Result.jsx#L961-L1026)
- [Result.jsx:1604-1716](file://src/pages_components/Result.jsx#L1604-L1716)
- [Result.jsx:1719-1778](file://src/pages_components/Result.jsx#L1719-L1778)
- [Result.jsx:1780-2283](file://src/pages_components/Result.jsx#L1780-L2283)

### Grade Calculation and Remarks
- Total per subject: sum of test, project, examination for full term; midterm score for midterm mode.
- Overall total: average of subject totals across subjects for the selected term.
- Grading thresholds:
  - Full term: A+ ≥ 96, A ≥ 86, B+ ≥ 80, B ≥ 70, C+ ≥ 66, C ≥ 56, D ≥ 46, else E.
  - Midterm: A+ ≥ 29, A ≥ 26, B+ ≥ 24, B ≥ 21, C+ ≥ 20, C ≥ 17, D ≥ 14, else E.
- Remarks:
  - Per subject and overall remarks can be auto-generated based on grade or customized by the user.
  - Principal’s remark similarly supports auto/custom modes.

```mermaid
flowchart TD
Start(["Enter Scores"]) --> CalcTotal["Calculate Subject Total<br/>Test + Project + Examination"]
CalcTotal --> DetermineGrade["Determine Grade<br/>Based on Thresholds"]
DetermineGrade --> GenerateRemark["Generate Remark<br/>Auto or Custom"]
GenerateRemark --> OverallAvg["Compute Overall Average"]
OverallAvg --> OverallGrade["Compute Overall Grade"]
OverallGrade --> Finalize["Finalize & Publish"]
```

**Diagram sources**
- [Result.jsx:1027-1093](file://src/pages_components/Result.jsx#L1027-L1093)
- [Result.jsx:1095-1104](file://src/pages_components/Result.jsx#L1095-L1104)

**Section sources**
- [Result.jsx:1027-1093](file://src/pages_components/Result.jsx#L1027-L1093)
- [Result.jsx:1095-1104](file://src/pages_components/Result.jsx#L1095-L1104)

### Data Transformation and Storage
- Subject normalization: Uses utility functions to normalize subject names and merge default subjects with stored ones.
- Term mapping: Maps selected term to corresponding arrays and overall objects for storage.
- Record structure: Stores per-term subject arrays and overall summaries including attendance and psychomotor/affective domain ratings.
- Archival fallback: If no live result exists, loads the most recent archived result for view-only editing.

```mermaid
classDiagram
class ResultComponent {
+state : selectedStudent
+state : studentClassFilter
+state : termFilter
+state : purpose
+uploadResults()
+finalizeAndPublishResult()
+handleExport()
}
class SubjectUtils {
+schoolSubjects
+normalizeSubjectName()
+getStandardRemarks()
}
class SupabaseClient {
+from(table)
+select()
+insert()
+update()
}
class EmailService {
+sendEmailNotification()
}
ResultComponent --> SubjectUtils : "uses"
ResultComponent --> SupabaseClient : "reads/writes"
ResultComponent --> EmailService : "notifies"
```

**Diagram sources**
- [Result.jsx:1184-1437](file://src/pages_components/Result.jsx#L1184-L1437)
- [subjectUtils.js:163-185](file://src/utils/subjectUtils.js#L163-L185)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

**Section sources**
- [Result.jsx:569-959](file://src/pages_components/Result.jsx#L569-L959)
- [Result.jsx:1184-1437](file://src/pages_components/Result.jsx#L1184-L1437)
- [subjectUtils.js:163-185](file://src/utils/subjectUtils.js#L163-L185)

### Export Functionality (XLSX)
- Filters results by term, type (midterm/general), and scope (all or individual student).
- Transforms stored records into a flat spreadsheet format with columns for student name, class, term, type, subject scores, totals, grades, and remarks.
- Generates and downloads an XLSX file using a spreadsheet library.

Supported export options:
- Term: 1st, 2nd, 3rd
- Type: Midterm or General Exam
- Scope: All Students or Individual Student (with name filter)

Validation rules:
- Requires term/type/scope selections; prompts for student name when exporting an individual.
- Gracefully handles empty datasets with informative messages.

**Section sources**
- [Result.jsx:238-310](file://src/pages_components/Result.jsx#L238-L310)
- [Result.jsx:1719-1778](file://src/pages_components/Result.jsx#L1719-L1778)

### Import Functionality (CSV/XLSX)
- Not implemented in the current codebase. There is no file parsing or import logic for CSV/XLSX in the results module.

[No sources needed since this section clarifies absence of functionality]

### Supabase Integration
- Reads and writes to tables such as jmis_result, jmis_student, jmis_attendance, jmis_settings, and others.
- Handles multiple result scenarios (single, multiple, archived fallback) and preserves cross-term data during updates.
- Sets a token field associated with the student record during upload.

Error handling:
- Catches database errors and displays toast notifications.
- Uses a defensive write guard to block out-of-scope writes at the client level.

**Section sources**
- [Result.jsx:316-413](file://src/pages_components/Result.jsx#L316-L413)
- [Result.jsx:569-959](file://src/pages_components/Result.jsx#L569-L959)
- [Result.jsx:1184-1437](file://src/pages_components/Result.jsx#L1184-L1437)
- [writeGuard.js:19-50](file://src/utils/writeGuard.js#L19-L50)

### Email Notification System
- Sends notifications on result upload, update, and publish actions.
- Recipients can be configured via settings or explicitly provided.
- Uses an internal API endpoint to send emails; logs status and message IDs.

Common issues:
- No recipients configured in settings will result in a warning and non-delivery.
- Network errors or API failures are caught and logged.

**Section sources**
- [Result.jsx:1347-1416](file://src/pages_components/Result.jsx#L1347-L1416)
- [Result.jsx:1477-1486](file://src/pages_components/Result.jsx#L1477-L1486)
- [emailNotificationService.js:24-127](file://src/api/emailNotificationService.js#L24-L127)

### User Interface Flows
- Session toolbar: Select student, class, term, and result type.
- Score entry table: Inputs for test/project/examination or midterm score; auto-calculated totals and grades; auto/custom remarks.
- Additional evaluation: Attendance, affective domain, psychomotor domain, and optional debit amount for authorized roles.
- Progress panel: Charts and per-student completeness indicators.
- Preview modal: Read-only view of current results.
- Export modal: Configure term/type/scope and generate XLSX.

**Section sources**
- [Result.jsx:1604-1716](file://src/pages_components/Result.jsx#L1604-L1716)
- [Result.jsx:1719-1778](file://src/pages_components/Result.jsx#L1719-L1778)
- [Result.jsx:1780-2283](file://src/pages_components/Result.jsx#L1780-L2283)

## Dependency Analysis
- The results page depends on the Result component for all business logic.
- Result depends on:
  - Supabase client for data operations
  - Subject utilities for normalization and subject lists
  - Email notification service for alerts
  - Write guard for enforcing scope on writes
- External libraries:
  - Spreadsheet library for XLSX export
  - Charting library for progress visualization
  - Toast notifications for user feedback

```mermaid
graph LR
Result["Result.jsx"] --> Supabase["supabaseClient.js"]
Result --> Subjects["subjectUtils.js"]
Result --> Email["emailNotificationService.js"]
Result --> Guard["writeGuard.js"]
Result --> XLSX["xlsx (library)"]
Result --> Chart["chart.js/react-chartjs-2"]
```

**Diagram sources**
- [Result.jsx:1-45](file://src/pages_components/Result.jsx#L1-L45)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [subjectUtils.js:1-30](file://src/utils/subjectUtils.js#L1-L30)
- [emailNotificationService.js:1-20](file://src/api/emailNotificationService.js#L1-L20)
- [writeGuard.js:1-10](file://src/utils/writeGuard.js#L1-L10)

**Section sources**
- [Result.jsx:1-45](file://src/pages_components/Result.jsx#L1-L45)

## Performance Considerations
- Batch queries: Fetching students and results together reduces round trips.
- Local calculations: Totals and grades are computed client-side to avoid unnecessary server calls.
- Conditional rendering: Only load attendance and stats when relevant filters are set.
- Export optimization: Transform data in-memory and stream to file without intermediate storage.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing student/class/term selections: Ensure all required fields are filled before uploading or exporting.
- Multiple results found: The system uses the first match; verify student identity and class mapping.
- No results to export: Confirm filters and dataset existence; handle empty states gracefully.
- Email delivery failures: Check recipient configuration and network connectivity; inspect console logs for error details.
- Out-of-scope writes: The write guard blocks unauthorized operations; confirm your assignment scope.

**Section sources**
- [Result.jsx:1184-1210](file://src/pages_components/Result.jsx#L1184-L1210)
- [Result.jsx:1333-1437](file://src/pages_components/Result.jsx#L1333-L1437)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [writeGuard.js:19-50](file://src/utils/writeGuard.js#L19-L50)

## Conclusion
The results management system provides a comprehensive workflow for recording, calculating, previewing, exporting, and publishing student grades. It integrates tightly with Supabase for data persistence, enforces scope-based security, and supports email notifications for key actions. While XLSX export is fully implemented, CSV/XLSX import is not currently available. The system balances usability with robust validation and error handling to ensure accurate and secure result management.

[No sources needed since this section summarizes without analyzing specific files]