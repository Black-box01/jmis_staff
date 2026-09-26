# Class Management

<cite>
**Referenced Files in This Document**
- [MyClasses.jsx](file://src/pages_components/MyClasses.jsx)
- [classes page.jsx](file://app/(staff)/classes/page.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [scope.js](file://src/utils/scope.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [StaffStudents.jsx](file://src/pages_components/StaffStudents.jsx)
- [StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
- [StaffParticipation.jsx](file://src/pages_components/StaffParticipation.jsx)
- [Result.jsx](file://src/pages_components/Result.jsx)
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
This document explains the class management system for the staff portal. It covers how classes are organized and presented to staff, how subject assignments are managed, how schedules and rosters are coordinated, and how permissions are enforced per class and per subject. It also documents UI components for class selection, student enrollment management, and class statistics display, along with integration points across administrative modules such as results, participation, notes, assignments, lesson plans, scheme of work, CBT questions, and announcements.

The system distinguishes two primary teaching roles:
- Class teacher: full access to a specific class (all subjects, students, attendance, results).
- Subject teacher: limited access to a specific subject within a specific class.

If no assignments exist for the current academic session, the user is treated as general staff and sees only profile and announcements features until an administrator assigns them a class or subject.

## Project Structure
The class management feature spans several layers:
- Routing layer: Next.js route that renders the My Classes page.
- Presentation layer: React components that render class cards, student rosters, and dashboards.
- Scope and permission layer: Utilities that fetch staff assignments from the database and enforce write/read boundaries.
- Integration layer: Other pages (results, participation, notes, etc.) consume scope data to constrain their behavior.

```mermaid
graph TB
Route["Next Route<br/>app/(staff)/classes/page.jsx"] --> Page["My Classes Page<br/>src/pages_components/MyClasses.jsx"]
Shell["Staff Shell & Context<br/>src/components/StaffShell.jsx"] --> Page
Shell --> Students["Student Roster<br/>src/pages_components/StaffStudents.jsx"]
Shell --> Home["Dashboard Summary<br/>src/pages_components/StaffHome.jsx"]
Page --> Participation["Participation UI<br/>src/pages_components/StaffParticipation.jsx"]
Page --> Results["Results & Stats UI<br/>src/pages_components/Result.jsx"]
Shell --> Scope["Scope & Permissions<br/>src/utils/scope.js"]
Scope --> Guard["Write Guard<br/>src/utils/writeGuard.js"]
```

**Diagram sources**
- [classes page.jsx:1-7](file://app/(staff)/classes/page.jsx#L1-L7)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [StaffParticipation.jsx:108-164](file://src/pages_components/StaffParticipation.jsx#L108-L164)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

**Section sources**
- [classes page.jsx:1-7](file://app/(staff)/classes/page.jsx#L1-L7)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)

## Core Components
- My Classes page: Displays class cards for class teachers and subject cards for subject teachers, with quick links to students, attendance, results, notes, and participation.
- Staff Shell: Resolves the signed-in staff member’s scope once at startup, exposes it via context, and installs the write guard.
- Scope utility: Loads staff record and assignments from the database, computes derived permissions, and provides helpers like mayTeach and subjectsOf.
- Write guard: Intercepts Supabase insert/update/upsert calls and enforces scope-based authorization before requests leave the browser.
- Student roster: Read-only list of students for classes where the user is a class teacher; uses normalized class names to filter accurately.
- Dashboard summary: Shows counts of assigned classes and quick links to available modules based on role.
- Participation UI: Provides class and subject selectors constrained by scope, enabling participation recording for allowed pairs.
- Results and statistics: Computes and displays class-level result completion stats and per-student progress.

Key responsibilities:
- Class organization: Derived from jmis_staff_assignments filtered by the current academic session.
- Subject assignment management: Subjects are attached to class/subject pairs for subject teachers; class teachers get all subjects for their class.
- Schedule coordination: Not implemented here; scheduling conflicts resolution is not present in this codebase.
- Class roster maintenance: Read-only roster view for class teachers; enrollment changes are not exposed in these components.

**Section sources**
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffShell.jsx:57-113](file://src/components/StaffShell.jsx#L57-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [StaffStudents.jsx:14-44](file://src/pages_components/StaffStudents.jsx#L14-L44)
- [StaffHome.jsx:21-51](file://src/pages_components/StaffHome.jsx#L21-L51)
- [StaffParticipation.jsx:108-164](file://src/pages_components/StaffParticipation.jsx#L108-L164)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)

## Architecture Overview
The class management architecture centers around a single source of truth for permissions: the staff assignment scope. The shell resolves this scope once and shares it through context. Pages read the scope to determine what classes and subjects they can interact with. A global write guard intercepts database mutations to ensure every write respects the same rules.

```mermaid
sequenceDiagram
participant User as "Staff User"
participant Shell as "StaffShell"
participant Scope as "fetchStaffScope"
participant DB as "Supabase Tables"
participant Page as "MyClasses / Students / Results"
participant Guard as "writeGuard"
User->>Shell : Open portal
Shell->>DB : Get session + staff row
Shell->>Scope : Resolve assignments for current session
Scope->>DB : Query jmis_staff_assignments
DB-->>Scope : Assignments (class_teacher / subject_teacher)
Scope-->>Shell : {classTeacherClasses, subjectPairs, allClasses, isGeneral}
Shell->>Page : Provide scope via context
Page->>DB : Read data scoped to class/subject
Page->>Guard : Mutate data (insert/update/upsert)
Guard->>Scope : guardWrite(scope, table, rows)
Scope-->>Guard : Allow or deny with reason
Guard-->>Page : Block mutation if out-of-scope
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Detailed Component Analysis

### Class Organization and Selection
- My Classes page renders:
  - Class cards for each class where the staff member is a class teacher, with links to students, attendance, and results.
  - Subject cards for each (class, subject) pair where the staff member is a subject teacher, with links to results, notes, and participation.
- If the user has no assignments, a general-mode message indicates that class features will appear after admin assignment.

```mermaid
flowchart TD
Start(["Render MyClasses"]) --> CheckScope["Read scope from context"]
CheckScope --> IsGeneral{"isGeneral?"}
IsGeneral --> |Yes| ShowGeneral["Show general mode message"]
IsGeneral --> |No| RenderClassCards["Render class cards for classTeacherClasses"]
RenderClassCards --> RenderSubjectCards["Render subject cards for subjectPairs"]
RenderSubjectCards --> End(["End"])
ShowGeneral --> End
```

**Diagram sources**
- [MyClasses.jsx:11-27](file://src/pages_components/MyClasses.jsx#L11-L27)
- [MyClasses.jsx:29-73](file://src/pages_components/MyClasses.jsx#L29-L73)

**Section sources**
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)

### Subject Assignment Management
- Subject assignments are represented as pairs of class and subject for subject teachers.
- Class teachers receive implicit access to all subjects for their class.
- The scope utility derives:
  - classTeacherClasses: unique classes where the staff member is a class teacher.
  - subjectPairs: array of {class, subject} for subject teachers.
  - allClasses: union of all classes from assignments.
  - subjectsOf(cls): null for class teachers (all subjects), otherwise list of subjects for the given class.
  - mayTeach(cls, subject): true if the staff member is a class teacher of cls or a subject teacher for the pair.

```mermaid
flowchart TD
LoadAssignments["Load jmis_staff_assignments"] --> FilterSession["Filter by current academic session"]
FilterSession --> BuildCT["Build classTeacherClasses"]
FilterSession --> BuildSP["Build subjectPairs"]
BuildCT --> MergeAll["Merge allClasses"]
BuildSP --> MergeAll
MergeAll --> ComputeHelpers["Compute subjectsOf / mayTeach"]
```

**Diagram sources**
- [scope.js:31-67](file://src/utils/scope.js#L31-L67)

**Section sources**
- [scope.js:31-67](file://src/utils/scope.js#L31-L67)

### Schedule Coordination
- No explicit schedule or timetable module is present in the analyzed files.
- Scheduling conflict resolution is not implemented in this codebase.

[No sources needed since this section does not analyze specific files]

### Class Roster Maintenance
- Student roster is read-only and restricted to classes where the user is a class teacher.
- The component loads all students and filters by selected class using normalized class names to handle schema inconsistencies.
- Subject teachers do not see the student roster directly; they access student-related data through scoped results, participation, notes, and reviews.

```mermaid
flowchart TD
SelectClass["Select class (class teacher only)"] --> LoadStudents["Load jmis_student"]
LoadStudents --> Normalize["Normalize class names"]
Normalize --> FilterRows["Filter rows to selected class"]
FilterRows --> DisplayRoster["Display search/filterable roster"]
```

**Diagram sources**
- [StaffStudents.jsx:29-44](file://src/pages_components/StaffStudents.jsx#L29-L44)
- [StaffStudents.jsx:46-49](file://src/pages_components/StaffStudents.jsx#L46-L49)

**Section sources**
- [StaffStudents.jsx:11-49](file://src/pages_components/StaffStudents.jsx#L11-L49)

### Class-Specific Permissions
- The scope utility defines fine-grained permissions:
  - Class teacher: full access to class X (students, attendance, all subjects, results).
  - Subject teacher: access to subject S in class X only.
  - General staff: no teaching features until assigned.
- The write guard enforces these rules for writes to tables such as results, CBT sessions, announcements, notes, assignments, lesson plans, scheme of work, participation, and student reviews.
- Attendance writing is restricted to class teachers for a given class.

```mermaid
flowchart TD
Mutation["Insert/Update/Upsert"] --> Intercept["writeGuard intercepts"]
Intercept --> Evaluate["guardWrite(scope, table, rows)"]
Evaluate --> Decision{"Allowed?"}
Decision --> |Yes| Proceed["Allow request"]
Decision --> |No| Block["Block and show toast with reason"]
```

**Diagram sources**
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

**Section sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

### Integration With Administrative Modules
- Results: Uses scope to compute class-level statistics and restrict uploads to assigned classes.
- Participation: Constrains class and subject selectors to those permitted by scope.
- Notes, Assignments, Lesson Plans, Scheme of Work: Require valid class/subject pairs according to scope.
- Announcements: Can target all staff or one of the user’s assigned classes; must be created under the user’s own account.
- CBT Questions: Restricted to class/subject pairs permitted by scope.

```mermaid
graph LR
Scope["Scope (classTeacherClasses, subjectPairs)"] --> Results["Results Module"]
Scope --> Participation["Participation Module"]
Scope --> Notes["Notes Module"]
Scope --> Assignments["Assignments Module"]
Scope --> LessonPlans["Lesson Plans Module"]
Scope --> SchemeOfWork["Scheme of Work Module"]
Scope --> CBT["CBT Questions Module"]
Scope --> Announcements["Announcements Module"]
```

**Diagram sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)
- [StaffParticipation.jsx:108-164](file://src/pages_components/StaffParticipation.jsx#L108-L164)

**Section sources**
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)
- [StaffParticipation.jsx:108-164](file://src/pages_components/StaffParticipation.jsx#L108-L164)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

### Bulk Operations for Class Administration
- No bulk operations for class administration are implemented in the analyzed files.
- The write guard blocks unauthorized writes but does not provide dedicated bulk operation endpoints or workflows.

[No sources needed since this section does not analyze specific files]

### UI Components for Class Selection, Enrollment Management, and Statistics
- Class selection: My Classes page presents class cards and subject cards with navigation to related modules.
- Enrollment management: Student roster is read-only; enrollment changes are not exposed here.
- Class statistics: Results module computes and displays completion charts and per-student progress for classes.

```mermaid
classDiagram
class MyClasses {
+renders class cards
+renders subject cards
+links to students/attendance/results
}
class StaffStudents {
+read-only roster
+filters by class
+search by name
}
class Result {
+computes class stats
+displays completion chart
+per-student progress
}
MyClasses --> StaffStudents : "navigation"
MyClasses --> Result : "navigation"
```

**Diagram sources**
- [MyClasses.jsx:29-73](file://src/pages_components/MyClasses.jsx#L29-L73)
- [StaffStudents.jsx:65-125](file://src/pages_components/StaffStudents.jsx#L65-L125)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)

**Section sources**
- [MyClasses.jsx:29-73](file://src/pages_components/MyClasses.jsx#L29-L73)
- [StaffStudents.jsx:65-125](file://src/pages_components/StaffStudents.jsx#L65-L125)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)

## Dependency Analysis
The following diagram shows key dependencies between components and utilities:

```mermaid
graph TB
Shell["StaffShell.jsx"] --> Scope["scope.js"]
Shell --> Guard["writeGuard.js"]
MyClasses["MyClasses.jsx"] --> Shell
Students["StaffStudents.jsx"] --> Shell
Home["StaffHome.jsx"] --> Shell
Participation["StaffParticipation.jsx"] --> Shell
Results["Result.jsx"] --> Shell
Scope --> Guard
```

**Diagram sources**
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)
- [MyClasses.jsx:1-76](file://src/pages_components/MyClasses.jsx#L1-L76)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [StaffParticipation.jsx:108-164](file://src/pages_components/StaffParticipation.jsx#L108-L164)
- [Result.jsx:501-513](file://src/pages_components/Result.jsx#L501-L513)

**Section sources**
- [StaffShell.jsx:34-55](file://src/components/StaffShell.jsx#L34-L55)
- [scope.js:1-67](file://src/utils/scope.js#L1-L67)
- [writeGuard.js:1-50](file://src/utils/writeGuard.js#L1-L50)

## Performance Considerations
- Scope resolution occurs once during shell initialization and is cached in context, avoiding repeated database queries for permissions.
- Student roster loading filters client-side after fetching all students; consider server-side filtering if datasets grow large.
- Normalization functions (normCls, normSub) are used to compare class and subject names robustly across different schema spellings.
- Write guard intercepts mutations early to prevent unnecessary network requests when actions are out-of-scope.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No classes displayed:
  - Cause: User has no assignments for the current academic session.
  - Resolution: Admin assigns class or subject; verify jmis_staff_assignments entries match the current session.
- Cannot upload results:
  - Cause: Write guard blocks uploads for classes outside the user’s assignment.
  - Resolution: Ensure the class matches the user’s assigned classes; check normalization of class names.
- Cannot create CBT sessions:
  - Cause: User is not assigned to the specified class/subject pair.
  - Resolution: Confirm subject teacher assignment for the pair.
- Cannot take attendance:
  - Cause: Only class teachers may take attendance for a class.
  - Resolution: Verify class teacher assignment for the class.
- Announcements blocked:
  - Cause: Audience targets a class not assigned to the user or created_by mismatch.
  - Resolution: Target all staff or one of your assigned classes; ensure created_by matches your email.

**Section sources**
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [writeGuard.js:33-44](file://src/utils/writeGuard.js#L33-L44)

## Conclusion
The class management system organizes classes and subjects based on staff assignments, enforces strict permissions through a centralized scope and write guard, and integrates seamlessly with other administrative modules. While scheduling conflict resolution and bulk class administration are not implemented in the analyzed code, the existing architecture provides a solid foundation for extending these capabilities. The UI components offer clear pathways for class selection, student roster viewing, and class statistics display, ensuring a coherent experience for both class teachers and subject teachers.