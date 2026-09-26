# Personal Features

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/profile/page.jsx)
- [page.jsx](file://app/(staff)/reviews/page.jsx)
- [StaffProfile.jsx](file://src/pages_components/StaffProfile.jsx)
- [StaffReviews.jsx](file://src/pages_components/StaffReviews.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [auditLog.js](file://src/api/auditLog.js)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Security and Privacy Considerations](#security-and-privacy-considerations)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction
This document explains the personal features available to staff members:
- Staff profile management, including viewing personal information, changing passwords, reviewing gate sign-in history, and understanding how settings are derived from the broader staff context.
- Student reviews functionality, including performance evaluation forms, feedback collection, comment management, review history, and integration with class and subject assignments.

The goal is to help both technical and non-technical users understand how these features work, how data flows, what validations are applied, and how security and privacy are handled.

## Project Structure
The personal features are implemented as Next.js client pages that render reusable page components:
- The route entry points for Profile and Reviews are thin wrappers that import and render the corresponding page component.
- The actual logic lives in `StaffProfile.jsx` and `StaffReviews.jsx`.
- Shared context, scope resolution, audit logging, and academic helpers support these features.

```mermaid
graph TB
subgraph "Next.js Routes"
R1["app/(staff)/profile/page.jsx"]
R2["app/(staff)/reviews/page.jsx"]
end
subgraph "Page Components"
P1["src/pages_components/StaffProfile.jsx"]
P2["src/pages_components/StaffReviews.jsx"]
end
subgraph "Shared Context and Utilities"
S1["src/components/StaffShell.jsx"]
U1["src/utils/scope.js"]
A1["src/api/auditLog.js"]
K1["src/pages_components/AcademicsKit.jsx"]
end
R1 --> P1
R2 --> P2
P1 --> S1
P2 --> S1
P2 --> K1
P1 --> A1
P2 --> A1
P1 --> U1
P2 --> U1
```

**Diagram sources**
- [page.jsx](file://app/(staff)/profile/page.jsx#L1-L7)
- [page.jsx](file://app/(staff)/reviews/page.jsx#L1-L7)
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

**Section sources**
- [page.jsx](file://app/(staff)/profile/page.jsx#L1-L7)
- [page.jsx](file://app/(staff)/reviews/page.jsx#L1-L7)
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

## Core Components
- StaffProfile: Displays read-only personal details, allows password changes, and shows recent gate sign-in/out activity. It integrates with authentication services and audit logging.
- StaffReviews: Provides a term-based form to evaluate student performance per class and subject, collect written comments, enforce scope permissions, and persist reviews.

Key responsibilities:
- StaffProfile
  - Display staff record fields (name, designation, department, email, phone, sex, address, status).
  - Change password with validation and audit logging.
  - Load recent attendance records for the current user.
- StaffReviews
  - Select class, subject, and term.
  - Load students and existing reviews.
  - Collect ratings and comments.
  - Validate scope permissions before saving.
  - Persist reviews using upsert semantics.

**Section sources**
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)

## Architecture Overview
The personal features rely on a shared staff context that resolves the signed-in user’s identity, role, and assignment scope. Pages use this context to:
- Restrict access to assigned classes and subjects.
- Populate options like classes and subjects.
- Record audit actions.

```mermaid
sequenceDiagram
participant User as "Staff Member"
participant Route as "Route Page"
participant Component as "Page Component"
participant Shell as "StaffShell Context"
participant Scope as "Scope Helpers"
participant DB as "Database Tables"
participant Audit as "Audit Logger"
User->>Route : Navigate to Profile or Reviews
Route->>Component : Render page component
Component->>Shell : Read staff context
Shell->>Scope : Resolve staff scope and session
Scope-->>Shell : Return assignments, classes, permissions
Component->>DB : Fetch profile data, attendance, students, reviews
DB-->>Component : Return data
Component->>Audit : Log relevant actions
Audit-->>Component : Fire-and-forget success/failure
Component-->>User : Show UI with validated results
```

**Diagram sources**
- [StaffShell.jsx:34-113](file://src/components/StaffShell.jsx#L34-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [StaffProfile.jsx:22-44](file://src/pages_components/StaffProfile.jsx#L22-L44)
- [StaffReviews.jsx:40-90](file://src/pages_components/StaffReviews.jsx#L40-L90)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Staff Profile
The staff profile provides:
- Read-only personal information display.
- Password change capability.
- Gate sign-in history view.

#### Data Flow and Processing Logic
- On mount, if staff ID exists, load recent attendance records ordered by date.
- Password change validates minimum length and confirmation match, updates the authenticated user’s password, logs the action, and clears input fields.
- Attendance rows show check-in/check-out times and method; “still in” is indicated when no checkout time exists.

```mermaid
flowchart TD
Start(["Open Staff Profile"]) --> CheckStaff["Check staff context"]
CheckStaff --> |No staff| Exit["Render nothing"]
CheckStaff --> |Has staff| LoadAttendance["Load last 30 attendance records"]
LoadAttendance --> RenderProfile["Render personal info table"]
RenderProfile --> PasswordForm["Show password change form"]
PasswordForm --> ValidatePw["Validate min length and match"]
ValidatePw --> |Invalid| Warn["Show warning/error toast"]
ValidatePw --> |Valid| UpdatePw["Update password via auth service"]
UpdatePw --> LogAction["Log password change action"]
LogAction --> ClearInputs["Clear password inputs"]
ClearInputs --> Success["Show success toast"]
Success --> End(["Done"])
Warn --> End
```

**Diagram sources**
- [StaffProfile.jsx:22-44](file://src/pages_components/StaffProfile.jsx#L22-L44)
- [StaffProfile.jsx:48-58](file://src/pages_components/StaffProfile.jsx#L48-L58)
- [StaffProfile.jsx:117-142](file://src/pages_components/StaffProfile.jsx#L117-L142)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

#### Form Validation
- Minimum password length enforced.
- Confirm password must match new password.
- Busy state prevents duplicate submissions during update.

#### Data Persistence
- Password updates go through the authentication service.
- Attendance records are read from the attendance table filtered by staff ID.
- Audit log entries are recorded for password changes.

#### User Experience Patterns
- Inline validation messages via toast notifications.
- Disabled button while updating.
- Empty state messaging when no attendance records exist.

**Section sources**
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

### Student Reviews
The student reviews feature supports:
- Class, subject, and term selection.
- Loading the student roster and existing reviews.
- Rating and comment entry per student.
- Scope checks to ensure only assigned classes/subjects can be edited.
- Upsert persistence with conflict handling.

#### Data Flow and Processing Logic
- When class, subject, and term are selected, fetch all students and existing reviews for that combination.
- Normalize class names to match schema variations.
- Build an entries map keyed by student name for rating and review text.
- Save filters out empty entries, enforces scope permission, clamps rating between 0 and 10, and upserts records.

```mermaid
sequenceDiagram
participant User as "Staff Member"
participant Reviews as "StaffReviews Component"
participant DB as "Student & Review Tables"
participant Scope as "Scope Helpers"
participant Audit as "Audit Logger"
User->>Reviews : Select class, subject, term
Reviews->>DB : Load students and existing reviews
DB-->>Reviews : Return lists
Reviews->>Reviews : Normalize class names<br/>Build entries map
User->>Reviews : Enter rating/comment
User->>Reviews : Click Save
Reviews->>Reviews : Filter filled entries
Reviews->>Scope : mayTeach(class, subject)
Scope-->>Reviews : Allow/Deny
Reviews->>DB : Upsert reviews with conflict key
DB-->>Reviews : Success/Error
Reviews->>Audit : Log save action
Reviews-->>User : Toast success or error
```

**Diagram sources**
- [StaffReviews.jsx:40-90](file://src/pages_components/StaffReviews.jsx#L40-L90)
- [scope.js:63-66](file://src/utils/scope.js#L63-L66)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

#### Form Validation
- At least one filled review required before saving.
- Rating clamped to 0–10.
- Subject/class assignment checked against scope.

#### Data Persistence
- Uses upsert with a conflict constraint on student_name, class, subject, term, and academic_session.
- Records the staff member who saved the review.

#### Comment Management
- Each student row has a text field for comments/reviews.
- Existing comments are loaded into the entries map and editable.

#### Review History
- Existing reviews are pre-populated for the selected class/subject/term.
- Refreshing reloads the latest data.

**Section sources**
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)
- [scope.js:63-66](file://src/utils/scope.js#L63-L66)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

### Conceptual Overview
The personal features follow consistent UX patterns:
- Context-driven authorization and data scoping.
- Inline validation with immediate feedback.
- Optimistic UI states (loading, busy) with clear error and success messages.
- Audit logging for sensitive operations.

```mermaid
flowchart TD
UXStart["User opens personal feature"] --> ContextRead["Read staff context"]
ContextRead --> ScopeCheck{"Allowed to act?"}
ScopeCheck --> |No| Deny["Show permission message"]
ScopeCheck --> |Yes| LoadData["Load scoped data"]
LoadData --> EditForm["Edit form fields"]
EditForm --> Validate["Validate inputs"]
Validate --> |Invalid| Feedback["Show validation feedback"]
Validate --> |Valid| Persist["Persist to database"]
Persist --> Audit["Log action"]
Audit --> Done["Show success feedback"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis
The personal features depend on:
- StaffShell for authentication and context provisioning.
- Scope utilities for permission checks and normalization.
- Audit logger for recording actions.
- AcademicsKit for shared academic options and constants.

```mermaid
graph LR
Profile["StaffProfile.jsx"] --> Shell["StaffShell.jsx"]
Profile --> Scope["scope.js"]
Profile --> Audit["auditLog.js"]
Reviews["StaffReviews.jsx"] --> Shell
Reviews --> Scope
Reviews --> Audit
Reviews --> Kit["AcademicsKit.jsx"]
Kit --> Scope
```

**Diagram sources**
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

**Section sources**
- [StaffProfile.jsx:1-148](file://src/pages_components/StaffProfile.jsx#L1-L148)
- [StaffReviews.jsx:1-169](file://src/pages_components/StaffReviews.jsx#L1-L169)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [AcademicsKit.jsx:1-298](file://src/pages_components/AcademicsKit.jsx#L1-L298)

## Performance Considerations
- Profile loads only the most recent 30 attendance records to keep the UI responsive.
- Reviews load students and existing reviews concurrently using parallel promises.
- Audit logging is fire-and-forget to avoid blocking UI interactions.
- Normalization functions reduce mismatch errors across different class name formats.

Recommendations:
- Consider pagination for attendance history if it grows large.
- Debounce search input in reviews to reduce re-renders.
- Cache frequently accessed options (classes, subjects) at the shell level to avoid repeated computations.

[No sources needed since this section provides general guidance]

## Security and Privacy Considerations
- Authentication: Password changes are performed through the authentication service, ensuring credentials are handled securely.
- Authorization: Reviews enforce scope checks so staff can only edit assigned classes and subjects.
- Auditability: Sensitive actions like password changes and review saves are logged for accountability.
- Privacy: Personal profile data is displayed read-only to staff; edits occur in the admin dashboard. Attendance history is limited to the current user.
- Developer exclusion: Audit logging intentionally excludes developer accounts to prevent noise.

Best practices:
- Keep sensitive fields out of logs.
- Use HTTPS and secure storage for tokens.
- Enforce server-side constraints (e.g., database unique constraints) alongside client-side validation.
- Limit exposure of personal data to necessary roles.

**Section sources**
- [StaffProfile.jsx:34-44](file://src/pages_components/StaffProfile.jsx#L34-L44)
- [StaffReviews.jsx:66-90](file://src/pages_components/StaffReviews.jsx#L66-L90)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [scope.js:63-66](file://src/utils/scope.js#L63-L66)

## Troubleshooting Guide
Common issues and resolutions:
- No staff record found: Ensure the staff account exists and is linked to the authenticated email.
- Account blocked or suspended: Contact the school administrator to restore access.
- Permission denied for reviews: Verify class and subject assignments in the staff scope.
- Reviews not saving: Ensure at least one filled review and correct class/subject selection.
- Attendance not showing: Confirm the staff ID matches the attendance records and that records exist.

Operational tips:
- Use toast messages to identify validation and network errors.
- Refresh data after making changes to see updated results.
- Check audit logs for failed background operations if needed.

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [StaffProfile.jsx:22-44](file://src/pages_components/StaffProfile.jsx#L22-L44)
- [StaffReviews.jsx:66-90](file://src/pages_components/StaffReviews.jsx#L66-L90)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Conclusion
The personal features provide staff members with a secure, auditable interface to manage their profile and evaluate student performance. They integrate tightly with the staff context and scope system to ensure appropriate access control, maintain data integrity, and deliver a smooth user experience. Following the recommended best practices will further strengthen security, privacy, and performance.