# CBT Questions System

<cite>
**Referenced Files in This Document**
- [page.jsx](file://app/(staff)/cbt_questions/page.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
- [CbtQuestions.css](file://src/styles/CbtQuestions.css)
- [supabaseClient.js](file://src/supabaseClient.js)
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [auditLog.js](file://src/api/auditLog.js)
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [package.json](file://package.json)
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
This document explains the computer-based test (CBT) questions system used by staff to create, organize, and manage assessments. It covers:
- Question creation for multiple question types: objective (multiple choice), completion (fill-in-the-blank), and essay (free text).
- Organization and categorization by subject, class, term, purpose, and session type.
- Test session management through a unified interface with filtering, archiving, export, and deletion.
- Data models for questions, options, and test configurations.
- Supabase integration for storing question data and images.
- Validation rules per question type.
- User workflow for creating and managing CBT assessments.
- Performance considerations for large question banks and best practices for organizing materials.

## Project Structure
The CBT feature is implemented as a Next.js App Router page that wraps a React component responsible for all UI logic and data operations.

```mermaid
graph TB
Route["app/(staff)/cbt_questions/page.jsx"] --> Component["src/pages_components/CbtQuestions.jsx"]
Component --> Styles["src/styles/CbtQuestions.css"]
Component --> Supabase["src/supabaseClient.js"]
Component --> Email["src/api/emailNotificationService.js"]
Component --> Audit["src/api/auditLog.js"]
Component --> Subjects["src/utils/subjectUtils.js"]
```

**Diagram sources**
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)
- [CbtQuestions.jsx:1-33](file://src/pages_components/CbtQuestions.jsx#L1-L33)
- [CbtQuestions.css:1-20](file://src/styles/CbtQuestions.css#L1-L20)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:1-20](file://src/api/emailNotificationService.js#L1-L20)
- [auditLog.js:1-10](file://src/api/auditLog.js#L1-L10)
- [subjectUtils.js:1-10](file://src/utils/subjectUtils.js#L1-L10)

**Section sources**
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)
- [CbtQuestions.jsx:1-33](file://src/pages_components/CbtQuestions.jsx#L1-L33)

## Core Components
- Route wrapper: The Next.js route renders the CBT component inside a scope guard to constrain access and context.
- Main component: Implements the full user experience for adding, editing, filtering, exporting, and deleting question sets. It also handles file uploads, template downloads, and notifications.
- Styling: A dedicated stylesheet provides theme-aware styles for cards, modals, filters, and buttons.
- Supabase client: Initializes the database and storage clients using environment variables.
- Email service: Sends notifications via a server endpoint when questions are created, updated, or deleted.
- Audit logging: Records actions in an audit table without blocking UI flows.
- Subject utilities: Provide standardized subjects and normalization helpers used across the application.

**Section sources**
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)
- [CbtQuestions.jsx:63-149](file://src/pages_components/CbtQuestions.jsx#L63-L149)
- [CbtQuestions.css:1-20](file://src/styles/CbtQuestions.css#L1-L20)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

## Architecture Overview
The CBT system follows a client-side React architecture backed by Supabase for persistence and storage.

```mermaid
sequenceDiagram
participant User as "User"
participant Route as "Route page.jsx"
participant UI as "CbtQuestions.jsx"
participant SB as "Supabase Client"
participant Store as "Supabase Tables"
participant Storage as "Supabase Storage"
participant Email as "Email Service"
participant Audit as "Audit Logger"
User->>Route : Open CBT page
Route->>UI : Render CbtQuestions
UI->>SB : Fetch auth + roles
UI->>Store : Read jmis_cbtQuestions, jmis_cbt_completion, jmis_cbt_essay
Store-->>UI : Question sets
UI->>Storage : Upload image (optional)
UI->>Store : Insert/Update/Delete question set
UI->>Audit : Log action (fire-and-forget)
UI->>Email : Send notification (optional)
UI-->>User : Show toast feedback
```

**Diagram sources**
- [page.jsx:1-15](file://app/(staff)/cbt_questions/page.jsx#L1-L15)
- [CbtQuestions.jsx:119-149](file://src/pages_components/CbtQuestions.jsx#L119-L149)
- [CbtQuestions.jsx:213-231](file://src/pages_components/CbtQuestions.jsx#L213-L231)
- [CbtQuestions.jsx:732-770](file://src/pages_components/CbtQuestions.jsx#L732-L770)
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Question Types and Data Models
The system supports three session types, each with its own data model and validation rules.

- Objective (Multiple Choice)
  - Fields: questionText, answerOptions array where each option has answerText and isCorrect.
  - Validation: At least one option must be marked correct; typically two or more options are expected.
  - Storage: Stored in jmis_cbtQuestions.

- Completion (Fill-in-the-Blank)
  - Fields: questionText, expectedAnswers (array), acceptableSynonyms (array), requiredKeywords (array), points (number).
  - Validation: Expected answers and keywords should be provided; synonyms improve grading tolerance.
  - Storage: Stored in jmis_cbt_completion.

- Essay (Free Text)
  - Fields: questionText, expectedAnswer (string), requiredKeywords (array), acceptableSynonyms (array), minWords (number), points (number).
  - Validation: Minimum word count and keywords guide scoring.
  - Storage: Stored in jmis_cbt_essay.

```mermaid
classDiagram
class ObjectiveQuestion {
+string questionText
+Option[] answerOptions
}
class Option {
+string answerText
+boolean isCorrect
}
class CompletionQuestion {
+string questionText
+string[] expectedAnswers
+string[] acceptableSynonyms
+string[] requiredKeywords
+number points
}
class EssayQuestion {
+string questionText
+string expectedAnswer
+string[] requiredKeywords
+string[] acceptableSynonyms
+number minWords
+number points
}
ObjectiveQuestion --> Option : "has many"
```

**Diagram sources**
- [CbtQuestions.jsx:896-927](file://src/pages_components/CbtQuestions.jsx#L896-L927)

**Section sources**
- [CbtQuestions.jsx:896-927](file://src/pages_components/CbtQuestions.jsx#L896-L927)

### Question Creation Interface
The interface offers two entry methods:
- Manual entry: Inline form fields tailored to the selected session type.
- File upload: JSON templates for bulk import; DOCX parsing for objective questions.

Key behaviors:
- Session type selection drives the form layout and validation.
- For objective questions, DOCX parsing recognizes numbered questions, options labeled A–D, and “Answer: X” lines to mark correct options.
- For completion and essay, JSON templates define expected answers, synonyms, keywords, and scoring parameters.

```mermaid
flowchart TD
Start(["Open Add New"]) --> ChooseMethod{"Manual or Upload?"}
ChooseMethod --> |Manual| BuildForm["Build form based on session type"]
ChooseMethod --> |Upload| ParseFile["Parse JSON or DOCX"]
BuildForm --> ValidateFields["Validate fields per type"]
ParseFile --> FormatData["Format into target model"]
ValidateFields --> SaveSet["Save question set"]
FormatData --> SaveSet
SaveSet --> Notify["Send email + audit log"]
Notify --> Refresh["Refresh list"]
```

**Diagram sources**
- [CbtQuestions.jsx:314-331](file://src/pages_components/CbtQuestions.jsx#L314-L331)
- [CbtQuestions.jsx:333-512](file://src/pages_components/CbtQuestions.jsx#L333-L512)
- [CbtQuestions.jsx:896-927](file://src/pages_components/CbtQuestions.jsx#L896-L927)
- [CbtQuestions.jsx:732-770](file://src/pages_components/CbtQuestions.jsx#L732-L770)

**Section sources**
- [CbtQuestions.jsx:314-331](file://src/pages_components/CbtQuestions.jsx#L314-L331)
- [CbtQuestions.jsx:333-512](file://src/pages_components/CbtQuestions.jsx#L333-L512)
- [CbtQuestions.jsx:896-927](file://src/pages_components/CbtQuestions.jsx#L896-L927)
- [CbtQuestions.jsx:732-770](file://src/pages_components/CbtQuestions.jsx#L732-L770)

### Organization and Categorization
Question sets are categorized by:
- Subject: Free text input with suggestions from schoolSubjects.
- Class: Dropdown covering Creche through Year 9.
- Term: First, Second, Third Term.
- Purpose: Practice, Midterm, Exam.
- Session Type: Objective, Completion, Essay.

Filters allow users to narrow the view by any combination of these attributes. Archived items can be toggled for developers.

```mermaid
flowchart TD
Filters["Purpose, Class, Term, Session Type, Subject Search"] --> Visible["Compute visibleQuestions"]
Visible --> Grid["Render card grid"]
ArchivedToggle["Show Archive toggle (dev only)"] --> Visible
```

**Diagram sources**
- [CbtQuestions.jsx:978-986](file://src/pages_components/CbtQuestions.jsx#L978-L986)
- [CbtQuestions.jsx:1054-1128](file://src/pages_components/CbtQuestions.jsx#L1054-L1128)
- [CbtQuestions.jsx:1131-1146](file://src/pages_components/CbtQuestions.jsx#L1131-L1146)

**Section sources**
- [CbtQuestions.jsx:978-986](file://src/pages_components/CbtQuestions.jsx#L978-L986)
- [CbtQuestions.jsx:1054-1128](file://src/pages_components/CbtQuestions.jsx#L1054-L1128)
- [CbtQuestions.jsx:1131-1146](file://src/pages_components/CbtQuestions.jsx#L1131-L1146)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

### Test Session Management
- Listing: All question sets are fetched from three tables and merged with a sessionType field.
- Editing: Loads existing set metadata and questions into the modal for modification.
- Deletion: Removes the set from the appropriate table based on sessionType and refreshes the list.
- Export: Generates a .doc file containing questions and options for objective sets.
- Archiving: Marks sets as archived if not updated within two months; archive visibility is developer-only.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "CbtQuestions.jsx"
participant SB as "Supabase"
participant Store as "Tables"
User->>UI : Click Edit
UI->>UI : Load set metadata + questions
UI-->>User : Modal with editable fields
User->>UI : Click Delete
UI->>Store : Delete by id and sessionType
Store-->>UI : Success
UI->>UI : Refresh list
```

**Diagram sources**
- [CbtQuestions.jsx:514-526](file://src/pages_components/CbtQuestions.jsx#L514-L526)
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [CbtQuestions.jsx:233-269](file://src/pages_components/CbtQuestions.jsx#L233-L269)
- [CbtQuestions.jsx:47-52](file://src/pages_components/CbtQuestions.jsx#L47-L52)

**Section sources**
- [CbtQuestions.jsx:119-149](file://src/pages_components/CbtQuestions.jsx#L119-L149)
- [CbtQuestions.jsx:514-526](file://src/pages_components/CbtQuestions.jsx#L514-L526)
- [CbtQuestions.jsx:528-608](file://src/pages_components/CbtQuestions.jsx#L528-L608)
- [CbtQuestions.jsx:233-269](file://src/pages_components/CbtQuestions.jsx#L233-L269)
- [CbtQuestions.jsx:47-52](file://src/pages_components/CbtQuestions.jsx#L47-L52)

### Supabase Integration
- Database tables:
  - jmis_cbtQuestions: Objective question sets.
  - jmis_cbt_completion: Completion question sets.
  - jmis_cbt_essay: Essay question sets.
- Storage:
  - Bucket cbt stores images referenced by question sets.
- Client initialization:
  - Uses NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.

```mermaid
graph LR
UI["CbtQuestions.jsx"] --> DB["Supabase DB<br/>jmis_cbtQuestions<br/>jmis_cbt_completion<br/>jmis_cbt_essay"]
UI --> Store["Supabase Storage<br/>bucket: cbt"]
```

**Diagram sources**
- [CbtQuestions.jsx:119-149](file://src/pages_components/CbtQuestions.jsx#L119-L149)
- [CbtQuestions.jsx:213-231](file://src/pages_components/CbtQuestions.jsx#L213-L231)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [CbtQuestions.jsx:119-149](file://src/pages_components/CbtQuestions.jsx#L119-L149)
- [CbtQuestions.jsx:213-231](file://src/pages_components/CbtQuestions.jsx#L213-L231)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Validation Rules by Question Type
- Objective:
  - Requires questionText and at least one answer option.
  - Exactly one option should be marked correct.
- Completion:
  - Requires questionText and expectedAnswers.
  - Acceptable synonyms and requiredKeywords improve grading flexibility.
  - Points determine scoring weight.
- Essay:
  - Requires questionText and expectedAnswer.
  - RequiredKeywords and acceptableSynonyms guide evaluation.
  - minWords enforces minimum length; points determine scoring weight.

These rules are enforced both during manual entry and when parsing uploaded files.

**Section sources**
- [CbtQuestions.jsx:896-927](file://src/pages_components/CbtQuestions.jsx#L896-L927)
- [CbtQuestions.jsx:358-389](file://src/pages_components/CbtQuestions.jsx#L358-L389)
- [CbtQuestions.jsx:475-484](file://src/pages_components/CbtQuestions.jsx#L475-L484)

### User Workflow for Creating and Managing Assessments
1. Select session type (Objective, Completion, Essay).
2. Choose entry method:
   - Manual: Fill in fields specific to the session type.
   - Upload: Use provided JSON templates or DOCX for objective questions.
3. Set metadata: subject, class, term, duration, purpose, optional image.
4. Save: Inserts or updates the record in the corresponding table.
5. Notifications: Optional email sent with details; audit log recorded.
6. Manage: Filter, edit, export, delete, and toggle archive view.

```mermaid
flowchart TD
Sess["Select Session Type"] --> Entry{"Manual or Upload"}
Entry --> |Manual| Fields["Enter fields per type"]
Entry --> |Upload| Templates["Download Template<br/>Parse JSON/DOCX"]
Fields --> Meta["Set Metadata<br/>Subject, Class, Term, Duration, Purpose, Image"]
Templates --> Meta
Meta --> Save["Save to Supabase"]
Save --> Notify["Email + Audit"]
Notify --> Manage["Filter/Edit/Export/Delete"]
```

**Diagram sources**
- [CbtQuestions.jsx:314-331](file://src/pages_components/CbtQuestions.jsx#L314-L331)
- [CbtQuestions.jsx:333-512](file://src/pages_components/CbtQuestions.jsx#L333-L512)
- [CbtQuestions.jsx:732-770](file://src/pages_components/CbtQuestions.jsx#L732-L770)
- [CbtQuestions.jsx:1017-1045](file://src/pages_components/CbtQuestions.jsx#L1017-L1045)

**Section sources**
- [CbtQuestions.jsx:314-331](file://src/pages_components/CbtQuestions.jsx#L314-L331)
- [CbtQuestions.jsx:333-512](file://src/pages_components/CbtQuestions.jsx#L333-L512)
- [CbtQuestions.jsx:732-770](file://src/pages_components/CbtQuestions.jsx#L732-L770)
- [CbtQuestions.jsx:1017-1045](file://src/pages_components/CbtQuestions.jsx#L1017-L1045)

## Dependency Analysis
The main component depends on several modules:
- Supabase client for database and storage.
- Email notification service for sending alerts.
- Audit logger for recording actions.
- Subject utilities for standardized subjects.
- Bootstrap and React components for UI.

```mermaid
graph TB
Cbt["CbtQuestions.jsx"] --> Supa["supabaseClient.js"]
Cbt --> Mail["emailNotificationService.js"]
Cbt --> Aud["auditLog.js"]
Cbt --> Subj["subjectUtils.js"]
Cbt --> CSS["CbtQuestions.css"]
Cbt --> Pkg["package.json"]
```

**Diagram sources**
- [CbtQuestions.jsx:1-33](file://src/pages_components/CbtQuestions.jsx#L1-L33)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:1-20](file://src/api/emailNotificationService.js#L1-L20)
- [auditLog.js:1-10](file://src/api/auditLog.js#L1-L10)
- [subjectUtils.js:1-10](file://src/utils/subjectUtils.js#L1-L10)
- [CbtQuestions.css:1-20](file://src/styles/CbtQuestions.css#L1-L20)
- [package.json:11-24](file://package.json#L11-L24)

**Section sources**
- [CbtQuestions.jsx:1-33](file://src/pages_components/CbtQuestions.jsx#L1-L33)
- [package.json:11-24](file://package.json#L11-L24)

## Performance Considerations
- Parallel data fetching: The component fetches auth roles and question sets concurrently to reduce load time.
- Filtering in memory: Visible questions are computed client-side; consider pagination or server-side filtering for very large datasets.
- Image handling: Images are stored in Supabase storage and referenced by URL; avoid embedding large base64 images in state.
- DOM rendering: Card grids render efficiently; virtualize lists if the number of question sets grows significantly.
- Toast notifications: Use sparingly to avoid overwhelming users during bulk operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication issues: If the user is not authorized, the component shows a login prompt. Ensure the user exists in teacher, admin, or dev authorization tables.
- Email failures: The email service returns success/failure; check the jmis_settings table for configured recipients and verify the /api/send-email endpoint availability.
- Audit logs: Failures are logged but do not block UI; inspect console warnings if audit inserts fail.
- Supabase errors: Network or permission errors will surface as toast messages; verify environment variables and RLS policies.

**Section sources**
- [CbtQuestions.jsx:151-201](file://src/pages_components/CbtQuestions.jsx#L151-L201)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Conclusion
The CBT questions system provides a comprehensive interface for creating and managing assessments across multiple question types. It integrates with Supabase for persistent storage and optional email notifications, while offering robust organization, filtering, and export capabilities. By following the recommended workflows and performance practices, educators can maintain a scalable and well-structured question bank.

[No sources needed since this section summarizes without analyzing specific files]