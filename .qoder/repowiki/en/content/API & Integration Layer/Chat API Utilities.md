# Chat API Utilities

<cite>
**Referenced Files in This Document**
- [chatApi.js](file://src/utils/chatApi.js)
- [Chat.jsx](file://src/components/Chat.jsx)
- [StaffChat.jsx](file://src/components/StaffChat.jsx)
- [page.jsx](file://app/(staff)/chat/page.jsx)
- [supabaseClient.js](file://src/supabaseClient.js)
- [Chat.css](file://src/styles/Chat.css)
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
This document explains the chat utilities used by the staff portal to enable secure messaging between school staff and parents/students. The system is built on Supabase for data persistence and storage, with a React-based UI that polls for updates. It covers:
- Data layer for conversations and messages
- UI components for composing, sending, editing, deleting, and replying to messages
- Attachment handling via Supabase Storage
- Contact discovery for teachers and students
- Error handling and user feedback
- Security considerations around authentication and access control

Note: Real-time features such as WebSocket connections, typing indicators, read receipts, and online status are not implemented in this codebase. The current approach uses periodic polling to refresh message lists and conversation lists.

## Project Structure
The chat feature spans a small set of focused files:
- Data layer: [chatApi.js](file://src/utils/chatApi.js)
- Shared UI component: [Chat.jsx](file://src/components/Chat.jsx)
- Staff-specific wrapper: [StaffChat.jsx](file://src/components/StaffChat.jsx)
- Route entry point: [page.jsx](file://app/(staff)/chat/page.jsx)
- Supabase client: [supabaseClient.js](file://src/supabaseClient.js)
- Styles: [Chat.css](file://src/styles/Chat.css)
- Dependencies: [package.json](file://package.json)

```mermaid
graph TB
subgraph "Frontend"
Route["Route Entry<br/>app/(staff)/chat/page.jsx"]
StaffWrapper["Staff Wrapper<br/>src/components/StaffChat.jsx"]
ChatUI["Shared Chat UI<br/>src/components/Chat.jsx"]
Styles["Styles<br/>src/styles/Chat.css"]
end
subgraph "Data Layer"
ChatAPI["Chat API Utils<br/>src/utils/chatApi.js"]
SupabaseClient["Supabase Client<br/>src/supabaseClient.js"]
end
subgraph "Backend Services"
DB["Supabase Database<br/>jmis_chat_conversations,<br/>jmis_chat_messages"]
Storage["Supabase Storage<br/>bucket 'passport'"]
end
Route --> StaffWrapper --> ChatUI --> ChatAPI --> SupabaseClient
ChatAPI --> DB
ChatAPI --> Storage
ChatUI --- Styles
```

**Diagram sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

**Section sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [package.json:1-36](file://package.json#L1-L36)

## Core Components
- Chat API utilities: Functions to open/list conversations, send/edit/delete messages, upload attachments, and discover class teachers.
- Shared Chat UI: A reusable React component that renders conversation lists, threads, composer, reply quoting, edit/delete actions, and attachment previews.
- Staff wrapper: Configures the shared Chat UI for the staff context (teacher side), loads contacts (students in assigned classes), and defines peer labels.
- Supabase client: Initializes the Supabase client using environment variables.
- Styles: CSS for layout, bubbles, modal, and responsive behavior.

Key responsibilities:
- Conversation lifecycle: create if missing, list with filters, update timestamps on new messages.
- Message operations: insert with optional attachment metadata, soft delete, edit with timestamp.
- Attachments: validate size, upload to storage, return public URL and metadata.
- Contacts: find class teachers or students based on role/class assignments.

**Section sources**
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

## Architecture Overview
The architecture follows a layered pattern:
- UI layer: React components render the chat interface and handle user interactions.
- Data layer: chatApi.js encapsulates all database and storage operations through Supabase.
- Backend services: Supabase provides relational tables for conversations/messages and object storage for attachments.

Real-time behavior:
- Polling-based updates: The UI periodically refreshes conversation lists and active thread messages.
- No WebSocket subscriptions: There are no real-time event listeners or presence channels in the current implementation.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "Chat.jsx"
participant API as "chatApi.js"
participant DB as "Supabase DB"
participant Store as "Supabase Storage"
User->>UI : Open conversation / select thread
UI->>API : getMessages(conversationId)
API->>DB : SELECT messages WHERE conversation_id
DB-->>API : Messages[]
API-->>UI : Messages[]
UI->>UI : Render messages
User->>UI : Send message + optional file
UI->>API : sendMessage({conversationId, me, body, attachment})
alt Has attachment
UI->>API : uploadAttachment(conversationId, file)
API->>Store : PUT file
Store-->>API : {url, name, mime, size}
API-->>UI : attachment metadata
end
API->>DB : INSERT message
API->>DB : UPDATE conversation updated_at
DB-->>API : Created message
API-->>UI : Acknowledgement
UI->>UI : Refresh messages & conversation list
```

**Diagram sources**
- [Chat.jsx:108-118](file://src/components/Chat.jsx#L108-L118)
- [chatApi.js:78-97](file://src/utils/chatApi.js#L78-L97)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

## Detailed Component Analysis

### Chat API Utilities
Responsibilities:
- Conversation management: openConversation ensures a conversation exists for a student-school pair; listConversations supports filtering by student, teacher, or admin scope.
- Message operations: getMessages retrieves recent messages; sendMessage inserts a message and updates conversation timestamp; editMessage updates text and marks edited; deleteMessage performs soft deletion.
- Attachments: uploadAttachment enforces size limits, uploads to storage, and returns public URL plus metadata.
- Contact discovery: findClassTeachers resolves teachers responsible for a class via assignments or fallback column.

Complexity highlights:
- Most operations are O(1) per call with respect to local state; DB queries depend on table sizes and indexes.
- Attachment upload is I/O bound and limited to 2 MB.

Error handling:
- Throws errors from Supabase calls; UI surfaces them via toast notifications.
- Concurrent conversation creation is handled by refetching before throwing.

```mermaid
flowchart TD
Start([Function Entry]) --> ValidateInput["Validate Input Parameters"]
ValidateInput --> Operation{"Operation Type?"}
Operation --> |Open Conversation| CheckExisting["Check existing conversation by pair_key"]
CheckExisting --> Exists{"Exists?"}
Exists --> |Yes| ReturnConv["Return existing conversation"]
Exists --> |No| InsertConv["Insert new conversation"]
InsertConv --> HandleError{"Error?"}
HandleError --> |Yes| Refetch["Refetch to resolve concurrency"]
Refetch --> ReturnConv
HandleError --> |No| ReturnInserted["Return inserted conversation"]
Operation --> |Send Message| InsertMsg["Insert message row"]
InsertMsg --> UpdateConv["Update conversation updated_at"]
UpdateConv --> ReturnMsg["Return created message"]
Operation --> |Upload Attachment| SizeCheck["Check file size <= 2MB"]
SizeCheck --> Upload["Upload to storage bucket"]
Upload --> PublicURL["Get public URL"]
PublicURL --> ReturnMeta["Return {url,name,mime,size}"]
Operation --> |Edit/Delete| ModifyRow["UPDATE message row"]
ModifyRow --> Done([Function Exit])
ReturnConv --> Done
ReturnInserted --> Done
ReturnMsg --> Done
ReturnMeta --> Done
```

**Diagram sources**
- [chatApi.js:29-54](file://src/utils/chatApi.js#L29-L54)
- [chatApi.js:78-97](file://src/utils/chatApi.js#L78-L97)
- [chatApi.js:99-114](file://src/utils/chatApi.js#L99-L114)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

**Section sources**
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)

### Shared Chat UI (React Component)
Responsibilities:
- State management for conversations, active thread, messages, composer input, pending attachments, and contact picker.
- Polling: refreshes conversation list every 10 seconds and messages every 5 seconds while a thread is active.
- Actions: open thread, pick contact, send message, attach file, reply quoting, edit message, delete message, copy text.
- Rendering: conversation sidebar, thread view with day separators, bubble rendering, attachment preview, and modal for contact selection.

Real-time behavior:
- Uses setInterval to poll for updates rather than subscribing to real-time events.

```mermaid
classDiagram
class ChatComponent {
+state convs
+state active
+state msgs
+state loadingMsgs
+state filter
+state text
+state replyTo
+state editId
+state editText
+state pending
+state sending
+state picker
+loadConvs()
+loadMsgs(convId)
+openThread(c)
+pickContact()
+onSend()
+onPickFile(e)
+onEditSave(id)
+onDelete(id)
+render()
}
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
ChatComponent --> ChatAPI : "uses"
```

**Diagram sources**
- [Chat.jsx:33-118](file://src/components/Chat.jsx#L33-L118)
- [chatApi.js:29-127](file://src/utils/chatApi.js#L29-L127)

**Section sources**
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

### Staff Wrapper Component
Responsibilities:
- Provides the “school” side identity and filters for listing conversations scoped to the logged-in teacher.
- Loads contacts (students in assigned classes) and maps them into the format expected by the shared Chat UI.
- Defines how peers are labeled in the UI.

Integration points:
- Uses Supabase to query students by class.
- Passes configuration props to Chat.jsx.

**Section sources**
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)

### Route Entry Point
Responsibilities:
- Renders the StaffChat component as the chat page for the staff portal.

**Section sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)

### Supabase Client
Responsibilities:
- Creates and exports a Supabase client instance using environment variables.

Security note:
- Anonymously authenticated client is used here; access control should be enforced at the database level (RLS policies).

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Styles
Responsibilities:
- Defines layout, bubbles, modal, and responsive behavior for the chat UI.
- Supports dark mode via CSS variables.

**Section sources**
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

## Dependency Analysis
External dependencies relevant to chat:
- @supabase/supabase-js: Database and storage client.
- react-toastify: User feedback for success/error states.
- react-icons: Icons used in the UI.

```mermaid
graph LR
ChatJSX["Chat.jsx"] --> ChatAPI["chatApi.js"]
StaffChatJSX["StaffChat.jsx"] --> ChatJSX
PageJSX["page.jsx"] --> StaffChatJSX
ChatAPI --> SupabaseClient["supabaseClient.js"]
ChatJSX --> Toast["react-toastify"]
ChatJSX --> Icons["react-icons"]
```

**Diagram sources**
- [Chat.jsx:1-13](file://src/components/Chat.jsx#L1-L13)
- [StaffChat.jsx:1-7](file://src/components/StaffChat.jsx#L1-L7)
- [page.jsx:1-4](file://app/(staff)/chat/page.jsx#L1-L4)
- [chatApi.js:11-11](file://src/utils/chatApi.js#L11-L11)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [package.json:11-24](file://package.json#L11-L24)

**Section sources**
- [package.json:11-24](file://package.json#L11-L24)
- [Chat.jsx:1-13](file://src/components/Chat.jsx#L1-L13)
- [StaffChat.jsx:1-7](file://src/components/StaffChat.jsx#L1-L7)
- [page.jsx:1-4](file://app/(staff)/chat/page.jsx#L1-L4)
- [chatApi.js:11-11](file://src/utils/chatApi.js#L11-L11)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Performance Considerations
- Polling intervals:
  - Conversation list refreshes every 10 seconds.
  - Active thread messages refresh every 5 seconds.
  - These intervals can be tuned based on expected traffic and latency requirements.
- Message pagination:
  - getMessages currently fetches up to 500 messages; consider implementing cursor-based pagination for large histories.
- Attachment handling:
  - Enforced 2 MB limit prevents large uploads; ensure client-side validation aligns with server/storage policies.
- UI rendering:
  - Memoization is used for computed values like visible conversations and filtered contacts to reduce re-renders.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Network errors when fetching conversations or messages:
  - The UI logs errors and continues; verify Supabase connectivity and RLS policies.
- Failed to send message:
  - Check network connectivity and payload validity; confirm conversation exists and permissions allow inserts.
- Attachment upload failures:
  - Ensure file size is within 2 MB and MIME type is supported; check storage bucket permissions.
- Concurrent conversation creation:
  - The API refetches before throwing; ensure unique pair_key generation and consistent naming.
- Editing/deleting messages:
  - Soft delete clears content but retains record; ensure UI reflects deleted state correctly.

Operational tips:
- Use browser dev tools to inspect Supabase requests and responses.
- Confirm environment variables for Supabase URL and anon key are set correctly.

**Section sources**
- [Chat.jsx:50-78](file://src/components/Chat.jsx#L50-L78)
- [Chat.jsx:108-139](file://src/components/Chat.jsx#L108-L139)
- [chatApi.js:46-53](file://src/utils/chatApi.js#L46-L53)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)

## Conclusion
The chat utilities provide a robust foundation for parent-school messaging with clear separation between UI and data layers. The system relies on Supabase for persistence and storage, with a React UI that polls for updates. While real-time features like WebSockets, typing indicators, read receipts, and presence are not implemented, the design allows for future extension. Security should be reinforced with database-level access controls and, where appropriate, application-level authentication checks.

[No sources needed since this section summarizes without analyzing specific files]