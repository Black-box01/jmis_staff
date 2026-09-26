# API & Integration Layer

<cite>
**Referenced Files in This Document**
- [supabaseClient.js](file://src/supabaseClient.js)
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [auditLog.js](file://src/api/auditLog.js)
- [chatApi.js](file://src/utils/chatApi.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [authUtils.js](file://src/utils/authUtils.js)
- [next.config.mjs](file://next.config.mjs)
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
This document explains the API integration and external service layer for the staff portal. It covers:
- Supabase client configuration, database operations, authentication integration, and real-time capabilities.
- Email notification service using a Next.js API route to send emails, with recipient management from settings.
- Audit logging for action tracking, compliance recording, and security monitoring.
- Chat API utilities for real-time messaging, connection management, and message persistence.
- Configuration examples, error handling patterns, rate limiting considerations, and debugging strategies.

## Project Structure
The integration layer is organized by concern:
- Supabase client initialization and environment configuration.
- Email notifications via an internal API endpoint.
- Audit logging helper for non-blocking audit trail writes.
- Chat data layer for conversation and message persistence.
- Authentication shell and role helpers for access control.

```mermaid
graph TB
subgraph "Frontend"
Shell["StaffShell.jsx"]
ChatUI["Chat UI (pages/components)"]
Pages["Feature Pages"]
end
subgraph "API Layer"
EmailSvc["emailNotificationService.js"]
Audit["auditLog.js"]
ChatAPI["chatApi.js"]
end
subgraph "External Services"
Supabase["Supabase (Auth, DB, Storage, Realtime)"]
EmailAPI["Next.js /api/send-email"]
end
Shell --> Supabase
Pages --> EmailSvc
Pages --> Audit
ChatUI --> ChatAPI
ChatAPI --> Supabase
EmailSvc --> EmailAPI
EmailAPI --> Supabase
```

**Diagram sources**
- [StaffShell.jsx:65-113](file://src/components/StaffShell.jsx#L65-L113)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)
- [chatApi.js:29-152](file://src/utils/chatApi.js#L29-L152)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [package.json:11-24](file://package.json#L11-L24)

## Core Components
- Supabase client: initializes the client with environment variables and exports a shared instance.
- Email notification service: resolves recipients from settings and sends emails through a Next.js API route.
- Audit logger: fire-and-forget insertion into audit logs, excluding developer accounts.
- Chat API: manages conversations, messages, attachments, and contact discovery against Supabase tables.
- Authentication shell: handles session checks, auth state changes, and scope resolution.
- Auth utilities: role helpers and developer email fallbacks.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:24-127](file://src/api/emailNotificationService.js#L24-L127)
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [authUtils.js:1-57](file://src/utils/authUtils.js#L1-L57)

## Architecture Overview
The system integrates with Supabase for authentication, database, storage, and real-time features. Email delivery goes through a Next.js API route that proxies to an email provider. Audit logs are written asynchronously to avoid blocking user flows. Chat data is persisted in Supabase tables and can be extended with real-time subscriptions.

```mermaid
sequenceDiagram
participant UI as "Feature Page"
participant EmailSvc as "emailNotificationService.js"
participant NextAPI as "/api/send-email"
participant Provider as "Email Provider"
participant Supa as "Supabase"
UI->>EmailSvc : sendEmailNotification(supabase, subject, message, recipients?)
EmailSvc->>Supa : get jmis_settings (adminEmail, additionalemails)
Supa-->>EmailSvc : recipients list
EmailSvc->>NextAPI : POST {subject, message, recipients}
NextAPI->>Provider : deliver email
Provider-->>NextAPI : messageId or error
NextAPI-->>EmailSvc : {success, messageId|error}
EmailSvc-->>UI : result object
```

**Diagram sources**
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Detailed Component Analysis

### Supabase Client Configuration
- Initializes the Supabase client using environment variables exposed to the browser.
- Environment variables are mapped in the Next.js config.
- The exported client is used across services for database queries, storage, and real-time subscriptions.

Configuration example:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

Error handling:
- Missing environment variables will cause client initialization issues; ensure they are set in the deployment environment.

Real-time usage:
- Realtime capabilities are available via the Supabase client; chat components can subscribe to message changes.

Authentication integration:
- The shell uses Supabase auth session and onAuthStateChange to manage login state and redirect users.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

### Email Notification Service
Responsibilities:
- Resolve recipients from the settings table.
- Normalize and validate recipient lists.
- Send emails via a Next.js API route.
- Return structured results with success flags and optional message IDs.

Recipient management:
- Reads admin email and additional comma-separated emails from settings.
- Returns null when no recipients are configured.

Error handling:
- Logs errors and returns structured failure objects.
- Handles network failures and invalid responses gracefully.

Rate limiting considerations:
- Implement server-side throttling at the Next.js API route to prevent abuse.
- Consider exponential backoff on retries if needed.

Debugging strategies:
- Inspect console logs for recipient resolution and API response status.
- Validate the existence and content of the settings record.

```mermaid
flowchart TD
Start(["sendEmailNotification"]) --> CheckRecipients["Resolve recipients"]
CheckRecipients --> HasRecipients{"Recipients found?"}
HasRecipients --> |No| FailNoRecipients["Return failure: no recipients"]
HasRecipients --> |Yes| BuildPayload["Build JSON payload"]
BuildPayload --> CallAPI["POST /api/send-email"]
CallAPI --> ResponseOK{"response.ok?"}
ResponseOK --> |Yes| Success["Return {success:true, messageId}"]
ResponseOK --> |No| ErrorResp["Return {success:false, error, details}"]
FailNoRecipients --> End(["Exit"])
Success --> End
ErrorResp --> End
```

**Diagram sources**
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

**Section sources**
- [emailNotificationService.js:24-127](file://src/api/emailNotificationService.js#L24-L127)

### Audit Logging
Purpose:
- Track administrative and teacher actions for compliance and security monitoring.
- Avoid blocking UI paths by using fire-and-forget inserts.

Behavior:
- Excludes developer accounts from logging.
- Inserts records into audit logs with actor email, role, action, target table, record ID, and details.
- Catches and warns on errors without propagating them to callers.

Compliance and security:
- Provides an immutable trail of significant actions.
- Can be extended to include IP addresses or device info at the API layer.

```mermaid
flowchart TD
Entry(["logAction"]) --> Validate["Validate email and role"]
Validate --> ExcludeDev{"Developer or unknown?"}
ExcludeDev --> |Yes| ExitSilent["Exit silently"]
ExcludeDev --> |No| Insert["Insert audit row"]
Insert --> HandleError{"Write error?"}
HandleError --> |Yes| Warn["Warn and continue"]
HandleError --> |No| Done(["Done"])
ExitSilent --> Done
```

**Diagram sources**
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

**Section sources**
- [auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)

### Chat API Utilities
Scope:
- Shared data layer for parent-school messaging across student, staff, and admin portals.
- Persists conversations and messages in Supabase tables.

Key functions:
- openConversation: creates or retrieves a conversation thread keyed by student and school side.
- listConversations: fetches recent conversations with filters.
- getMessages: loads message history for a conversation.
- sendMessage: persists a new message and updates conversation timestamp.
- editMessage and deleteMessage: soft-delete and edit support.
- uploadAttachment: uploads files to Supabase storage with size limits and public URL retrieval.
- findClassTeachers: discovers responsible teachers by class assignment.

Connection management:
- Uses Supabase client for all operations; real-time subscriptions can be added to listen for new messages.

Message persistence:
- Messages include sender metadata, body, reply references, and attachment information.

Error handling:
- Throws errors for failed reads/writes; concurrent conversation creation is handled defensively.

```mermaid
classDiagram
class ChatAPI {
+openConversation(c)
+listConversations(filter)
+getMessages(conversationId)
+sendMessage(params)
+editMessage(id, body)
+deleteMessage(id)
+uploadAttachment(conversationId, file)
+findClassTeachers(className)
}
class SupabaseClient {
+from(table)
+select()
+insert()
+update()
+storage.from(bucket).upload()
+storage.from(bucket).getPublicUrl()
}
ChatAPI --> SupabaseClient : "uses"
```

**Diagram sources**
- [chatApi.js:29-152](file://src/utils/chatApi.js#L29-L152)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)

### Authentication Integration and Real-Time Features
Authentication:
- The shell checks for an active session and subscribes to auth state changes.
- On sign-in, it resolves staff scope and installs write guards.
- On sign-out, it redirects to the login page.

Role helpers:
- Fetch roles from multiple auth tables and provide utility functions for permission checks.
- Includes developer email fallbacks for testing.

Real-time features:
- Supabase realtime is available through the client; chat components can subscribe to message events.
- Ensure RLS policies allow appropriate read/write access based on roles.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Shell as "StaffShell.jsx"
participant SupaAuth as "Supabase Auth"
participant Scope as "fetchStaffScope"
Browser->>Shell : mount
Shell->>SupaAuth : getSession()
SupaAuth-->>Shell : session or null
alt No session
Shell->>Browser : redirect to /login
else Session exists
Shell->>Scope : resolve staff scope
Scope-->>Shell : scope object
Shell->>SupaAuth : onAuthStateChange(subscribe)
Shell->>Browser : render shell
end
```

**Diagram sources**
- [StaffShell.jsx:64-113](file://src/components/StaffShell.jsx#L64-L113)

**Section sources**
- [StaffShell.jsx:64-120](file://src/components/StaffShell.jsx#L64-L120)
- [authUtils.js:15-57](file://src/utils/authUtils.js#L15-L57)

## Dependency Analysis
External dependencies relevant to integrations:
- @supabase/supabase-js: database, auth, storage, and realtime.
- @emailjs/browser: included but not directly used by the current email service implementation; emails are sent via Next.js API route.

```mermaid
graph LR
App["App Code"] --> Supa["@supabase/supabase-js"]
App --> EmailJS["@emailjs/browser"]
EmailSvc["emailNotificationService.js"] --> NextAPI["/api/send-email"]
NextAPI --> EmailProvider["Email Provider"]
```

**Diagram sources**
- [package.json:11-24](file://package.json#L11-L24)
- [emailNotificationService.js:92-102](file://src/api/emailNotificationService.js#L92-L102)

**Section sources**
- [package.json:11-24](file://package.json#L11-L24)

## Performance Considerations
- Supabase queries:
  - Use specific selects and filters to minimize payload sizes.
  - Limit result sets where possible (e.g., recent messages, limited conversations).
- Email sending:
  - Batch notifications if multiple recipients are involved.
  - Implement server-side rate limiting and retry logic with backoff.
- Audit logging:
  - Keep inserts lightweight; avoid awaiting in UI paths.
- Chat attachments:
  - Enforce size limits before upload to reduce bandwidth and storage costs.
  - Consider CDN caching for public URLs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Supabase client initialization fails:
  - Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
  - Check Next.js env mapping in next.config.mjs.
- Email notifications fail:
  - Confirm recipients exist in settings.
  - Validate /api/send-email endpoint availability and provider credentials.
  - Inspect console logs for status codes and error details.
- Audit logs missing:
  - Ensure actor email is not excluded as a developer account.
  - Check Supabase insert permissions and RLS policies.
- Chat messages not appearing:
  - Verify conversation creation and message insertion.
  - Ensure storage bucket permissions for attachments.
  - Add realtime subscriptions to reflect live updates.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [next.config.mjs:1-11](file://next.config.mjs#L1-L11)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

## Conclusion
The integration layer centralizes interactions with Supabase and external email services. It provides robust error handling, non-blocking audit logging, and a scalable chat data model. By following the configuration, error handling, and performance recommendations outlined here, teams can maintain reliable and secure operations across authentication, notifications, auditing, and messaging.