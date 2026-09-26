# Participation Monitoring System

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/participation/page.jsx)
- [StaffParticipation.jsx](file://src/pages_components/StaffParticipation.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [auditLog.js](file://src/api/auditLog.js)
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
This document explains the participation monitoring system used by staff to record and track student engagement per lesson. The system provides:
- A class-based interface for recording daily participation scores
- Activity logging for auditability
- Integration with academic scope so only assigned teachers can edit data
- A foundation for future trend analysis, reporting, and automated alerts

The current implementation focuses on capturing per-lesson participation scores (0–5), storing them in a dedicated table, and ensuring that only authorized staff can write records. It does not yet include built-in visualization components, automated low-participation alerts, or cross-module aggregation pipelines; those are described as extension points.

## Project Structure
The participation feature is implemented as a Next.js client route backed by a React component:
- Route entry point renders the participation page component
- The page component handles UI, state, filtering, saving, and audit logging
- Scope utilities enforce permissions based on staff assignments
- Audit logging writes an asynchronous trail for compliance

```mermaid
graph TB
Route["Route<br/>app/(staff)/participation/page.jsx"] --> Page["Page Component<br/>src/pages_components/StaffParticipation.jsx"]
Page --> Shell["Staff Shell Context<br/>src/components/StaffShell.jsx"]
Page --> Scope["Scope Utilities<br/>src/utils/scope.js"]
Page --> Academics["Academic Options<br/>src/pages_components/AcademicsKit.jsx"]
Page --> Audit["Audit Logger<br/>src/api/auditLog.js"]
Page --> DB["Database Tables<br/>jmis_student<br/>jmis_class_participation"]
```

**Diagram sources**
- [page.jsx:1-7](file://app/(staff)/participation/page.jsx#L1-L7)
- [StaffParticipation.jsx:1-165](file://src/pages_components/StaffParticipation.jsx#L1-L165)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)
- [auditLog.js:1-42](file://src/api/auditLog.js#L1-L42)

**Section sources**
- [page.jsx:1-7](file://app/(staff)/participation/page.jsx#L1-L7)
- [StaffParticipation.jsx:1-165](file://src/pages_components/StaffParticipation.jsx#L1-L165)

## Core Components
- Participation route: minimal client wrapper that renders the participation page component.
- Participation page: main UI for selecting class, subject, date; loading roster; entering scores; saving records; searching students; refreshing data.
- Staff shell: provides authenticated context, navigation, and role gating including the “Participation” menu item.
- Scope utilities: compute allowed classes/subjects, normalize names, and guard writes for tables including participation.
- Academic options: helper hook to derive available classes and subjects for the logged-in staff member.
- Audit logger: fire-and-forget utility to record actions like participation saves.

Key responsibilities:
- Data access: reads students and existing participation rows from the database
- Validation: clamps scores to 0–5, enforces assignment constraints
- Persistence: upserts participation records keyed by student name, class, subject, and date
- Auditing: logs save actions asynchronously

**Section sources**
- [StaffParticipation.jsx:13-89](file://src/pages_components/StaffParticipation.jsx#L13-L89)
- [StaffShell.jsx:49-55](file://src/components/StaffShell.jsx#L49-L55)
- [scope.js:63-67](file://src/utils/scope.js#L63-L67)
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Architecture Overview
The participation flow integrates user input, scoped authorization, and database operations:

```mermaid
sequenceDiagram
participant Teacher as "Teacher"
participant Route as "Participation Route"
participant Page as "StaffParticipation.jsx"
participant Scope as "scope.js"
participant DB as "Supabase"
participant Audit as "auditLog.js"
Teacher->>Route : Open /participation
Route->>Page : Render participation UI
Page->>DB : Load jmis_student (roster)
Page->>DB : Load jmis_class_participation (class, subject, date)
Page->>Page : Filter roster by class scope
Page->>Page : Map existing scores to local state
Teacher->>Page : Enter score and note
Page->>Scope : mayTeach(class, subject)
Scope-->>Page : Allow/Deny
Page->>DB : Upsert jmis_class_participation
Page->>Audit : Log participation_save action
Audit-->>DB : Insert jmis_auditlogs (fire-and-forget)
Page-->>Teacher : Success toast
```

**Diagram sources**
- [StaffParticipation.jsx:44-89](file://src/pages_components/StaffParticipation.jsx#L44-L89)
- [scope.js:63-67](file://src/utils/scope.js#L63-L67)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Participation Route
- Purpose: Exposes the participation screen under the staff portal.
- Behavior: Renders the participation page component without additional logic.

**Section sources**
- [page.jsx:1-7](file://app/(staff)/participation/page.jsx#L1-L7)

### Participation Page Component
- State model:
  - Class, subject, date filters
  - Student roster list
  - Scores map keyed by student name with score and optional note
  - Loading and saving flags
  - Search query
- Data loading:
  - Fetches all students and filters by the selected class
  - Fetches existing participation records for the selected class, subject, and date
  - Builds a map of existing scores and notes
- Scoring rules:
  - Scores are clamped to 0–5 before persistence
  - Only non-empty scores are included in the save payload
- Authorization:
  - Uses mayTeach to ensure the teacher is assigned to the selected class and subject
- Persistence:
  - Upserts records into jmis_class_participation using a unique key of student_name, class, subject, date
  - Records recorded_by as the staff email
- Auditing:
  - Logs participation_save with details about class, subject, date, and number of students updated
- UI features:
  - Toolbar for class, subject, date selection
  - Search box to filter students
  - Refresh button to reload data
  - Save button disabled while saving or when no students are loaded

```mermaid
flowchart TD
Start(["Open Participation"]) --> SelectFilters["Select Class, Subject, Date"]
SelectFilters --> LoadData["Load Roster + Existing Scores"]
LoadData --> HasStudents{"Any Students?"}
HasStudents --> |No| ShowEmpty["Show empty state"]
HasStudents --> |Yes| EditScores["Enter Score (0-5) and Optional Note"]
EditScores --> ValidateSave{"At least one score set?"}
ValidateSave --> |No| WarnUser["Warn to set at least one score"]
ValidateSave --> |Yes| CheckAuth["Check mayTeach(class, subject)"]
CheckAuth --> |Denied| ErrorAuth["Show authorization error"]
CheckAuth --> |Allowed| BuildPayload["Build upsert payload"]
BuildPayload --> Persist["Upsert jmis_class_participation"]
Persist --> AuditLog["Log participation_save"]
AuditLog --> Success["Show success toast"]
WarnUser --> End(["Exit"])
ErrorAuth --> End
Success --> End
```

**Diagram sources**
- [StaffParticipation.jsx:44-89](file://src/pages_components/StaffParticipation.jsx#L44-L89)

**Section sources**
- [StaffParticipation.jsx:13-89](file://src/pages_components/StaffParticipation.jsx#L13-L89)
- [StaffParticipation.jsx:91-94](file://src/pages_components/StaffParticipation.jsx#L91-L94)
- [StaffParticipation.jsx:98-164](file://src/pages_components/StaffParticipation.jsx#L98-L164)

### Staff Shell and Navigation
- Provides the StaffContext containing the signed-in staff profile and computed scope
- Includes the Participation link in the navigation menu, gated by teaching permission
- Handles authentication lifecycle and guards against blocked/suspended accounts

**Section sources**
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)

### Scope and Permissions
- Computes allowed classes and subjects for the current staff member
- Normalizes class and subject names to avoid mismatches across tables
- Guards writes to participation and other academic tables
- Participation-specific rule: only teachers assigned to the specific class and subject pair may write participation records

**Section sources**
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [scope.js:69-77](file://src/utils/scope.js#L69-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Academic Options Helper
- Derives available classes and subjects for the logged-in staff member
- For class teachers, returns all subjects; for subject teachers, returns only assigned subjects per class

**Section sources**
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)

### Audit Logging
- Fire-and-forget insertion into audit logs
- Skips developer emails and unknown users
- Does not throw errors into UI flows; logs warnings on failure

**Section sources**
- [auditLog.js:1-42](file://src/api/auditLog.js#L1-L42)

## Dependency Analysis
The participation feature depends on:
- Staff shell context for authentication and scope
- Scope utilities for authorization and normalization
- Academic options for deriving valid class/subject combinations
- Database tables for students and participation records
- Audit logger for compliance tracking

```mermaid
graph LR
Participation["StaffParticipation.jsx"] --> ShellCtx["StaffShell.jsx"]
Participation --> ScopeUtils["scope.js"]
Participation --> AcadOps["AcademicsKit.jsx"]
Participation --> Audit["auditLog.js"]
Participation --> DBStudent["jmis_student"]
Participation --> DBParticipation["jmis_class_participation"]
```

**Diagram sources**
- [StaffParticipation.jsx:1-165](file://src/pages_components/StaffParticipation.jsx#L1-L165)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [AcademicsKit.jsx:36-47](file://src/pages_components/AcademicsKit.jsx#L36-L47)
- [auditLog.js:1-42](file://src/api/auditLog.js#L1-L42)

**Section sources**
- [StaffParticipation.jsx:1-165](file://src/pages_components/StaffParticipation.jsx#L1-L165)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)

## Performance Considerations
- Data loading uses two parallel queries for roster and participation records, minimizing round-trip latency.
- Local state maps scores by student name for O(1) updates and lookups.
- Client-side search filters the already-loaded roster array; this is efficient for typical class sizes but could be paginated if rosters grow large.
- Upsert operation batches multiple student records in a single request, reducing server load.
- Audit logging is fire-and-forget to avoid blocking UI interactions.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No students appear:
  - Ensure a class is selected; the roster is filtered by the selected class
  - Verify the staff member has the class in their scope
- Cannot save scores:
  - At least one score must be set; otherwise a warning is shown
  - If the class/subject is outside the teacher’s assignment, an error is displayed
  - Check mayTeach logic and staff assignments in scope
- Save fails:
  - Inspect toast error messages for database errors
  - Confirm the unique constraint on student_name, class, subject, date is intact
- Audit log missing:
  - Audit logging is fire-and-forget; failures do not block saves
  - Developer emails are intentionally excluded from audit logs

**Section sources**
- [StaffParticipation.jsx:68-89](file://src/pages_components/StaffParticipation.jsx#L68-L89)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Conclusion
The participation monitoring system currently provides a robust, scoped interface for recording daily student participation scores, with strong authorization controls and audit trails. It stores per-lesson scores in a normalized table keyed by student, class, subject, and date. While it does not yet include built-in visualization, automated alerts, or cross-module aggregation, its structure supports these extensions:
- Trend analysis: aggregate scores over time per student/class/subject
- Reporting: generate summaries and exportable reports
- Automated alerts: flag low participation thresholds and notify stakeholders
- Integration: combine participation with attendance, assignments, and results for holistic engagement insights

Future enhancements should add:
- Aggregation functions for historical trends and dashboards
- Alerting rules and notification workflows
- Export formats (CSV/PDF) for reporting
- Cross-module joins between participation, attendance, assignments, and results

[No sources needed since this section summarizes without analyzing specific files]