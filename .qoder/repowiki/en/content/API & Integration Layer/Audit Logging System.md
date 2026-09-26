# Audit Logging System

<cite>
**Referenced Files in This Document**
- [auditLog.js](file://src/api/auditLog.js)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [AnnouncementsPage.jsx](file://src/pages_components/AnnouncementsPage.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
- [StaffLessonPlans.jsx](file://src/pages_components/StaffLessonPlans.jsx)
- [StaffParticipation.jsx](file://src/pages_components/StaffParticipation.jsx)
- [StaffProfile.jsx](file://src/pages_components/StaffProfile.jsx)
- [StaffReviews.jsx](file://src/pages_components/StaffReviews.jsx)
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
9. [Compliance and Privacy Guidance](#compliance-and-privacy-guidance)
10. [Conclusion](#conclusion)

## Introduction
This document explains the audit logging system used across the staff portal. The system records user-initiated actions such as data modifications, attendance marking, participation scoring, review submission, announcement posting, lesson plan changes, CBT question management, and password updates. It is designed to be non-blocking: audit failures must not break normal application flows.

The implementation uses a shared helper that writes entries into a `jmis_auditlogs` table through the Supabase client. Each feature page imports this helper and calls it after successful write operations.

## Project Structure
The audit logging capability is centralized in one API helper and consumed by multiple page components.

```mermaid
graph TB
subgraph "Audit Layer"
A["src/api/auditLog.js"]
end
subgraph "Feature Pages"
B["AcademicsKit.jsx"]
C["AnnouncementsPage.jsx"]
D["CbtQuestions.jsx"]
E["Result.jsx"]
F["StaffAttendancePage.jsx"]
G["StaffLessonPlans.jsx"]
H["StaffParticipation.jsx"]
I["StaffProfile.jsx"]
J["StaffReviews.jsx"]
end
subgraph "External Systems"
K["Supabase Client"]
L["jmis_auditlogs Table"]
end
B --> A
C --> A
D --> A
E --> A
F --> A
G --> A
H --> A
I --> A
J --> A
A --> K
K --> L
```

**Diagram sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:8-8](file://src/pages_components/AcademicsKit.jsx#L8-L8)
- [AnnouncementsPage.jsx:7-7](file://src/pages_components/AnnouncementsPage.jsx#L7-L7)
- [CbtQuestions.jsx:10-10](file://src/pages_components/CbtQuestions.jsx#L10-L10)
- [Result.jsx:18-18](file://src/pages_components/Result.jsx#L18-L18)
- [StaffAttendancePage.jsx:7-7](file://src/pages_components/StaffAttendancePage.jsx#L7-L7)
- [StaffLessonPlans.jsx:9-9](file://src/pages_components/StaffLessonPlans.jsx#L9-L9)
- [StaffParticipation.jsx:7-7](file://src/pages_components/StaffParticipation.jsx#L7-L7)
- [StaffProfile.jsx:6-6](file://src/pages_components/StaffProfile.jsx#L6-L6)
- [StaffReviews.jsx:7-7](file://src/pages_components/StaffReviews.jsx#L7-L7)

**Section sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:8-8](file://src/pages_components/AcademicsKit.jsx#L8-L8)
- [AnnouncementsPage.jsx:7-7](file://src/pages_components/AnnouncementsPage.jsx#L7-L7)
- [CbtQuestions.jsx:10-10](file://src/pages_components/CbtQuestions.jsx#L10-L10)
- [Result.jsx:18-18](file://src/pages_components/Result.jsx#L18-L18)
- [StaffAttendancePage.jsx:7-7](file://src/pages_components/StaffAttendancePage.jsx#L7-L7)
- [StaffLessonPlans.jsx:9-9](file://src/pages_components/StaffLessonPlans.jsx#L9-L9)
- [StaffParticipation.jsx:7-7](file://src/pages_components/StaffParticipation.jsx#L7-L7)
- [StaffProfile.jsx:6-6](file://src/pages_components/StaffProfile.jsx#L6-L6)
- [StaffReviews.jsx:7-7](file://src/pages_components/StaffReviews.jsx#L7-L7)

## Core Components
The core component is the audit helper. It exports a single function for writing audit entries and an exclusion list for developer accounts.

Key responsibilities:
- Accepts a Supabase client and an entry object.
- Skips logging when no email is provided, when the email belongs to an excluded developer account, or when the actor is marked as unknown.
- Performs a fire-and-forget insert into `jmis_auditlogs`.
- Logs warnings on errors without throwing exceptions.

```mermaid
flowchart TD
Start(["logAction called"]) --> CheckEmail["Check email presence<br/>and exclusions"]
CheckEmail --> |Skip| ExitNoop["Return without logging"]
CheckEmail --> |Proceed| Insert["Insert row into jmis_auditlogs"]
Insert --> Success{"Write succeeded?"}
Success --> |Yes| ExitOk["Exit silently"]
Success --> |No| WarnError["Warn error message"]
WarnError --> ExitOk
```

**Diagram sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

**Section sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

## Architecture Overview
The audit architecture follows a simple producer-consumer pattern:

- Producers are feature pages that perform business operations.
- After a successful write, producers call `logAction`.
- The consumer is the database table `jmis_auditlogs`, written via Supabase.

```mermaid
sequenceDiagram
participant UI as "Feature Page"
participant DB as "Supabase Client"
participant AUDIT as "jmis_auditlogs Table"
UI->>DB : Perform business write
DB-->>UI : Write result
UI->>UI : Validate success
UI->>AUDIT : Fire-and-forget audit insert
AUDIT-->>UI : No blocking response expected
```

**Diagram sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)
- [AcademicsKit.jsx:160-183](file://src/pages_components/AcademicsKit.jsx#L160-L183)
- [AnnouncementsPage.jsx:51-72](file://src/pages_components/AnnouncementsPage.jsx#L51-L72)
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [StaffLessonPlans.jsx:91-123](file://src/pages_components/StaffLessonPlans.jsx#L91-L123)
- [StaffParticipation.jsx:68-89](file://src/pages_components/StaffParticipation.jsx#L68-L89)
- [StaffProfile.jsx:34-44](file://src/pages_components/StaffProfile.jsx#L34-L44)
- [StaffReviews.jsx:66-90](file://src/pages_components/StaffReviews.jsx#L66-L90)

## Detailed Component Analysis

### Audit Helper: Action Tracking Engine
The helper centralizes audit behavior and ensures consistent fields:

- Actor identity: `email`.
- Role context: `role`, commonly set to `staff`, but other features may resolve roles such as `admin`, `teacher`, or `developer`.
- Action type: descriptive string such as `student_add`, `result_update`, `announcement_add`, `cbt_question_delete`, `class_attendance_save`, `jmis_lesson_plans_add`, `participation_save`, `staff_password_change`, `student_review_save`.
- Target entity: `targetTable` identifies the business table affected.
- Record identity: `recordId` stores the affected record identifier.
- Contextual metadata: `details` captures additional information such as class, subject, term, audience, number of pupils, or brief snapshots.

```mermaid
classDiagram
class AuditEntry {
+string email
+string role
+string action
+string target_table
+string record_id
+object details
}
class AuditHelper {
+logAction(supabase, entry) void
}
AuditHelper --> AuditEntry : "writes"
```

**Diagram sources**
- [auditLog.js:10-42](file://src/api/auditLog.js#L10-L42)

**Section sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

### Academics Feature Audit Points
The academics CRUD screen logs add, update, and delete actions for academic records. It includes contextual details such as class, subject, and title/topic.

- Add action: logs the new record with class, subject, and title/topic.
- Update action: logs the updated record with class, subject, and title/topic.
- Delete action: logs deletion with class and subject.

```mermaid
sequenceDiagram
participant User as "Staff Member"
participant Academics as "Academics Page"
participant DB as "Business Table"
participant Audit as "jmis_auditlogs"
User->>Academics : Save or Delete
Academics->>DB : Insert/Update/Delete
DB-->>Academics : Success
Academics->>Audit : logAction with action, targetTable, recordId, details
```

**Diagram sources**
- [AcademicsKit.jsx:160-183](file://src/pages_components/AcademicsKit.jsx#L160-L183)

**Section sources**
- [AcademicsKit.jsx:143-183](file://src/pages_components/AcademicsKit.jsx#L143-L183)

### Announcements Audit Points
Announcement creation and deletion are logged with audience and title context.

- Announcement add: logs audience and title.
- Announcement delete: logs title.

**Section sources**
- [AnnouncementsPage.jsx:51-72](file://src/pages_components/AnnouncementsPage.jsx#L51-L72)

### CBT Questions Audit Points
CBT question management logs add, update, and delete actions. The component resolves the acting user’s role and determines the target table based on session type.

- Question add: logs session type and optional question text.
- Question update: logs question text.
- Question delete: logs target table and record ID.

**Section sources**
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [CbtQuestions.jsx:610-730](file://src/pages_components/CbtQuestions.jsx#L610-L730)
- [CbtQuestions.jsx:732-780](file://src/pages_components/CbtQuestions.jsx#L732-L780)

### Results Audit Points
The results page integrates audit logging alongside student result handling. It also provides role resolution helpers and user email resolution utilities.

- Result-related actions use the same audit helper pattern.
- Role resolution supports `developer`, `admin`, and `teacher`.
- Email resolution returns the current user’s email or a fallback value.

**Section sources**
- [Result.jsx:224-236](file://src/pages_components/Result.jsx#L224-L236)

### Attendance Audit Points
Class attendance saving logs the class, date, and number of pupils recorded.

**Section sources**
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)

### Lesson Plans Audit Points
Lesson plan creation, update, and deletion are logged with class, subject, and topic context.

**Section sources**
- [StaffLessonPlans.jsx:91-123](file://src/pages_components/StaffLessonPlans.jsx#L91-L123)

### Participation Audit Points
Per-lesson participation scoring logs class, subject, date, and number of students scored.

**Section sources**
- [StaffParticipation.jsx:68-89](file://src/pages_components/StaffParticipation.jsx#L68-L89)

### Profile Audit Points
Password change is logged with minimal sensitive metadata.

**Section sources**
- [StaffProfile.jsx:34-44](file://src/pages_components/StaffProfile.jsx#L34-L44)

### Student Reviews Audit Points
Student review submission logs class, subject, term, and number of students reviewed.

**Section sources**
- [StaffReviews.jsx:66-90](file://src/pages_components/StaffReviews.jsx#L66-L90)

## Dependency Analysis
The audit helper has no internal dependencies beyond the Supabase client passed by callers. Feature pages depend on the helper and on their own business logic.

```mermaid
graph LR
FeaturePages["Feature Pages"] --> AuditHelper["auditLog.js"]
AuditHelper --> Supabase["Supabase Client"]
Supabase --> AuditTable["jmis_auditlogs"]
```

**Diagram sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)
- [AcademicsKit.jsx:160-183](file://src/pages_components/AcademicsKit.jsx#L160-L183)
- [AnnouncementsPage.jsx:51-72](file://src/pages_components/AnnouncementsPage.jsx#L51-L72)
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [StaffLessonPlans.jsx:91-123](file://src/pages_components/StaffLessonPlans.jsx#L91-L123)
- [StaffParticipation.jsx:68-89](file://src/pages_components/StaffParticipation.jsx#L68-L89)
- [StaffProfile.jsx:34-44](file://src/pages_components/StaffProfile.jsx#L34-L44)
- [StaffReviews.jsx:66-90](file://src/pages_components/StaffReviews.jsx#L66-L90)

**Section sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

## Performance Considerations
Current design uses fire-and-forget inserts, which avoids blocking UI paths. This is appropriate for moderate traffic. For high-volume scenarios, consider:

- Batched inserts: group multiple audit events before sending them to reduce network overhead.
- Background queue: enqueue audit events and process them asynchronously.
- Sampling policy: sample low-risk actions while always recording high-risk actions such as deletions and security-sensitive changes.
- Rate limiting: prevent excessive audit writes from a single actor or feature.
- Storage optimization: ensure indexes exist on frequently queried columns such as `email`, `action`, `target_table`, and timestamps.
- Metadata size control: keep `details` concise; avoid storing large payloads unless required.
- Error resilience: continue warning on failures without impacting user experience.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and how to investigate them:

- Audit event missing:
  - Verify the caller passes a valid email.
  - Check whether the email is in the developer exclusion list.
  - Confirm the business write succeeded before calling `logAction`.
  - Inspect browser console for `[audit] failed to log` or `[audit] unexpected error` warnings.

- Excessive noise:
  - Review action types and ensure they represent meaningful state changes.
  - Avoid logging read-only operations.
  - Reduce redundant logs when multiple UI actions trigger the same backend operation.

- Sensitive data exposure:
  - Ensure `details` does not include passwords, tokens, or unnecessary personal data.
  - Use minimal identifiers and contextual labels instead of full payloads.

- Database constraints:
  - If `jmis_auditlogs` schema changes, verify field names and types match what the helper inserts.

**Section sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Compliance and Privacy Guidance
This section provides operational guidance aligned with the current implementation.

- Action tracking scope:
  - Data modifications: add, update, delete for academics, announcements, lesson plans, participation, reviews, and CBT questions.
  - User activities: attendance marking, participation scoring, review submission, password changes.
  - Security monitoring: password changes and deletions are important signals for incident investigation.

- Log entry format:
  - Actor: `email`.
  - Role: `staff`, `admin`, `teacher`, or `developer`.
  - Action: descriptive string indicating the operation.
  - Target: `target_table` identifying the affected business table.
  - Record: `record_id` linking the audit event to a specific entity.
  - Details: JSON-like metadata capturing relevant context.

- Query patterns:
  - By actor: filter by `email`.
  - By time range: filter by timestamp column if present in your schema.
  - By action type: filter by `action`.
  - By target: filter by `target_table`.
  - By record: filter by `record_id`.

- Compliance reporting:
  - Generate reports by action category such as data modification, user activity, and security-sensitive changes.
  - Include counts, actors, targets, and representative details.
  - Export summaries for audits and investigations.

- Retention policies:
  - Define retention periods based on regulatory requirements and organizational policy.
  - Archive older audit records separately.
  - Purge expired records securely.

- Data privacy considerations:
  - Minimize sensitive data in `details`.
  - Restrict access to audit logs to authorized personnel.
  - Mask or redact sensitive values in reports where necessary.
  - Document legal basis for processing audit data.

[No sources needed since this section provides general guidance]

## Conclusion
The audit logging system provides lightweight, non-blocking tracking of key staff actions across the portal. It centralizes audit behavior in a helper and delegates responsibility to feature pages to emit meaningful events. To strengthen compliance and security, extend query interfaces, implement retention and archival strategies, and carefully control metadata content. For high-volume environments, introduce batching, queuing, sampling, and indexing to maintain performance while preserving audit integrity.

[No sources needed since this section summarizes without analyzing specific files]