# Supabase Integration

<cite>
**Referenced Files in This Document**
- [supabaseClient.js](file://src/supabaseClient.js)
- [next.config.mjs](file://next.config.mjs)
- [StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
- [writeGuard.js](file://src/utils/writeGuard.js)
- [StaffAttendancePage.jsx](file://src/pages_components/StaffAttendancePage.jsx)
- [StaffStudents.jsx](file://src/pages_components/StaffStudents.jsx)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [Chat.jsx](file://src/components/Chat.jsx)
- [chatApi.js](file://src/utils/chatApi.js)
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
This document explains how the application integrates with Supabase for client configuration, database operations, authentication integration, and real-time-like chat features. It covers environment setup, connection initialization, staff login flows, session management, data modeling patterns, CRUD usage across pages, and the chat subsystem that polls for updates. It also includes error handling strategies, scope-based write guards, and performance considerations.

## Project Structure
The Supabase integration spans a small set of core modules:
- Client initialization and environment variables
- Authentication UI and shell context
- Data access utilities (attendance, students, results)
- Chat API layer and UI

```mermaid
graph TB
A["Environment Variables<br/>next.config.mjs"] --> B["Supabase Client<br/>supabaseClient.js"]
B --> C["Auth UI<br/>StaffLogin.jsx"]
B --> D["Staff Shell & Session<br/>StaffShell.jsx"]
B --> E["Data Pages<br/>StaffAttendancePage.jsx / StaffStudents.jsx / Result.jsx"]
B --> F["Chat API Layer<br/>chatApi.js"]
F --> G["Chat UI<br/>Chat.jsx"]
```

**Diagram sources**
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [Result.jsx:330-442](file://src/pages_components/Result.jsx#L330-L442)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

**Section sources**
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Core Components
- Supabase client initialization reads environment variables and exports a shared client instance used throughout the app.
- Next.js config exposes public environment variables to the browser bundle.
- Staff login uses Supabase Auth with email/password and password recovery.
- Staff shell manages sessions, resolves staff scope, and provides global state via React context.
- Data pages perform read/write operations against tables like jmis_student, jmis_attendance, jmis_result, etc.
- Chat subsystem uses a dedicated API layer to manage conversations and messages, polling for updates.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [Result.jsx:330-442](file://src/pages_components/Result.jsx#L330-L442)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

## Architecture Overview
The system follows a layered approach:
- Environment and client layer: environment variables are exposed and the Supabase client is created once.
- Authentication layer: UI triggers auth flows; shell maintains session and staff scope.
- Data layer: pages call Supabase directly or through utility functions.
- Chat layer: a thin API module encapsulates conversation/message operations and storage uploads; UI polls for updates.

```mermaid
sequenceDiagram
participant User as "User"
participant Login as "StaffLogin.jsx"
participant Shell as "StaffShell.jsx"
participant Supa as "Supabase Client"
participant DB as "Database Tables"
User->>Login : Enter credentials
Login->>Supa : signInWithPassword()
Supa-->>Login : Session or error
Login-->>User : Show success/error
User->>Shell : Navigate to portal
Shell->>Supa : getSession()
Supa-->>Shell : Session + user
Shell->>DB : fetchStaffScope(email)
DB-->>Shell : Staff scope
Shell-->>User : Render portal with context
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### Supabase Client Configuration
- The client is initialized using environment variables for URL and anon key.
- Next.js config maps these environment variables to be available at runtime.

Key points:
- Use NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
- Export a single supabase instance for consistent configuration.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)

### Authentication Integration
- Staff login uses email/password sign-in and supports password reset with a redirect to the profile page.
- The shell checks for an active session, resolves staff scope, and handles blocked/suspended states.
- Role helpers provide utility functions for admin/teacher/dev roles and attendance permissions.

```mermaid
flowchart TD
Start(["Sign In"]) --> CheckCreds["Validate inputs"]
CheckCreds --> CallAuth["Call supabase.auth.signInWithPassword"]
CallAuth --> AuthOK{"Auth OK?"}
AuthOK --> |Yes| ResolveScope["Resolve staff scope in shell"]
AuthOK --> |No| ShowError["Show toast error"]
ResolveScope --> ScopeOK{"Scope resolved?"}
ScopeOK --> |Yes| Ready["Render portal"]
ScopeOK --> |No| SignOut["Sign out and redirect"]
```

**Diagram sources**
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [authUtils.js:15-57](file://src/utils/authUtils.js#L15-L57)

**Section sources**
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

### Database Operations and Data Modeling
Common patterns:
- Read-only rosters: select specific columns from jmis_student.
- Attendance marking: parallel load of student roster and existing attendance rows; upsert with conflict on composite keys.
- Results editing: query live and archived result records; insert/update based on presence.

Examples:
- Querying student data: selects id, name, class, sex, parentcontact, passport, token from jmis_student.
- Updating attendance records: upserts into jmis_attendance with onConflict constraints.
- Managing academic data: queries jmis_result and related tables to build per-class stats and edit results.

```mermaid
flowchart TD
LoadStart["Load Class Roster"] --> Parallel["Parallel Queries:<br/>jmis_student + jmis_attendance"]
Parallel --> MapMarks["Map existing status by student_name"]
MapMarks --> EditUI["Teacher marks present/absent/late"]
EditUI --> SaveUpsert["Upsert jmis_attendance<br/>onConflict(student_name,class,date)"]
SaveUpsert --> Audit["Log action via auditLog"]
Audit --> Done["Success toast"]
```

**Diagram sources**
- [StaffAttendancePage.jsx:32-80](file://src/pages_components/StaffAttendancePage.jsx#L32-L80)

**Section sources**
- [StaffStudents.jsx:29-44](file://src/pages_components/StaffStudents.jsx#L29-L44)
- [StaffAttendancePage.jsx:32-80](file://src/pages_components/StaffAttendancePage.jsx#L32-L80)
- [Result.jsx:438-467](file://src/pages_components/Result.jsx#L438-L467)
- [Result.jsx:632-659](file://src/pages_components/Result.jsx#L632-L659)

### Real-Time Features (Chat)
The chat feature simulates real-time updates via periodic polling:
- Conversation list refreshes every 10 seconds.
- Message list refreshes every 5 seconds when a thread is active.
- Attachments are uploaded to Supabase Storage under a public bucket.

```mermaid
sequenceDiagram
participant UI as "Chat.jsx"
participant API as "chatApi.js"
participant Supa as "Supabase Client"
participant Store as "Storage Bucket"
UI->>API : listConversations(filter)
API->>Supa : SELECT jmis_chat_conversations
Supa-->>API : Conversations[]
API-->>UI : Conversations[]
UI->>API : getMessages(conversationId)
API->>Supa : SELECT jmis_chat_messages
Supa-->>API : Messages[]
API-->>UI : Messages[]
UI->>API : uploadAttachment(conversationId, file)
API->>Supa : storage.upload(path, file)
Supa-->>API : Upload result
API->>Supa : storage.getPublicUrl(path)
Supa-->>API : Public URL
API-->>UI : Attachment metadata
```

**Diagram sources**
- [Chat.jsx:50-78](file://src/components/Chat.jsx#L50-L78)
- [chatApi.js:29-54](file://src/utils/chatApi.js#L29-L54)
- [chatApi.js:68-97](file://src/utils/chatApi.js#L68-L97)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

**Section sources**
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)

### Error Handling Strategies
- Toast notifications for user-facing errors during auth, data loading, and save operations.
- Scope guard intercepts writes outside allowed classes/subjects and returns a PostgREST-shaped error object so existing flows handle it gracefully.
- Chat operations catch and log errors, showing user-friendly toasts.

```mermaid
flowchart TD
WriteOp["Write Operation"] --> GuardCheck["Scope Guard Checks"]
GuardCheck --> Allowed{"Allowed?"}
Allowed --> |Yes| Execute["Execute Supabase Write"]
Allowed --> |No| Block["Return scoped error object"]
Execute --> HandleRes["Handle response/error"]
Block --> HandleRes
HandleRes --> Notify["Toast user feedback"]
```

**Diagram sources**
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)

**Section sources**
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)
- [StaffLogin.jsx:21-33](file://src/components/StaffLogin.jsx#L21-L33)
- [StaffAttendancePage.jsx:55-80](file://src/pages_components/StaffAttendancePage.jsx#L55-L80)
- [Chat.jsx:108-118](file://src/components/Chat.jsx#L108-L118)

## Dependency Analysis
High-level dependencies between components:

```mermaid
graph LR
SC["supabaseClient.js"] --> SL["StaffLogin.jsx"]
SC --> SS["StaffShell.jsx"]
SC --> SAP["StaffAttendancePage.jsx"]
SC --> SStu["StaffStudents.jsx"]
SC --> Res["Result.jsx"]
SC --> CA["chatApi.js"]
CA --> CH["Chat.jsx"]
```

**Diagram sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [Result.jsx:330-442](file://src/pages_components/Result.jsx#L330-L442)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [StaffLogin.jsx:1-131](file://src/components/StaffLogin.jsx#L1-L131)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [StaffAttendancePage.jsx:1-169](file://src/pages_components/StaffAttendancePage.jsx#L1-L169)
- [StaffStudents.jsx:1-128](file://src/pages_components/StaffStudents.jsx#L1-L128)
- [Result.jsx:330-442](file://src/pages_components/Result.jsx#L330-L442)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

## Performance Considerations
- Prefer selecting only needed columns to reduce payload size (e.g., selecting id, name, class).
- Batch independent reads using Promise.all where appropriate (as seen in attendance load).
- Use upsert with explicit onConflict constraints to avoid duplicate writes and simplify retries.
- Poll intervals for chat are conservative (5–10 seconds); adjust based on expected message volume and network conditions.
- Limit attachment sizes to 2 MB to prevent large payloads and slow uploads.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures: check email/password validity and ensure Supabase project settings allow email/password sign-in. Verify NEXT_PUBLIC environment variables are correctly set.
- No staff record found: after successful auth, the shell expects a matching staff record; if missing, the user is signed out. Confirm staff provisioning and role mappings.
- Blocked/Suspended accounts: shell renders appropriate screens and prevents access until resolved by admin.
- Write blocked by scope: the write guard intercepts unauthorized writes and returns a structured error; verify staff assignment and class/subject mapping.
- Chat not updating: ensure polling intervals are running and that the correct conversation ID is active; confirm storage bucket permissions for attachments.

**Section sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)
- [writeGuard.js:33-49](file://src/utils/writeGuard.js#L33-L49)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

## Conclusion
The application integrates Supabase through a centralized client, robust staff authentication, and clear data access patterns. The chat subsystem demonstrates practical real-time-like behavior via polling and storage integration. With careful column selection, batched reads, and scoped write guards, the system balances usability, security, and performance.

[No sources needed since this section summarizes without analyzing specific files]