# Communication Platform

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [page.jsx](file://app/(staff)/chat/page.jsx)
- [StaffChat.jsx](file://src/components/StaffChat.jsx)
- [Chat.jsx](file://src/components/Chat.jsx)
- [chatApi.js](file://src/utils/chatApi.js)
- [supabaseClient.js](file://src/supabaseClient.js)
- [Chat.css](file://src/styles/Chat.css)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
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
This document describes the real-time communication platform used by the staff portal to message parents and students through a shared chat system. The implementation is built on React, Next.js, and Supabase for data persistence and storage. It provides:
- A reusable chat UI with conversation lists, threaded messages, replies, edits, deletions, and file attachments.
- A staff-specific entry that scopes contacts to students in assigned classes.
- API utilities for conversation lifecycle, message persistence, attachment uploads, and contact discovery.
- Polling-based “real-time” updates using periodic HTTP requests rather than WebSockets.

The project’s README is minimal and does not add additional context beyond the codebase itself.

**Section sources**
- [README.md:1-2](file://README.md#L1-L2)

## Project Structure
The chat feature spans routing, components, utilities, styles, and environment configuration:
- Route entry point under the staff app routes.
- Staff-specific wrapper component that prepares identity and contact scoping.
- Reusable chat UI component handling all user interactions.
- Shared API utilities for conversations, messages, attachments, and contact discovery.
- CSS for responsive chat layout and dark mode support.
- Supabase client initialization from environment variables.

```mermaid
graph TB
subgraph "Next.js App"
route["app/(staff)/chat/page.jsx"]
shell["src/components/StaffShell.jsx"]
end
subgraph "Chat UI"
staff_chat["src/components/StaffChat.jsx"]
chat_ui["src/components/Chat.jsx"]
chat_css["src/styles/Chat.css"]
end
subgraph "Data Layer"
api["src/utils/chatApi.js"]
sb["src/supabaseClient.js"]
end
route --> staff_chat
staff_chat --> chat_ui
chat_ui --> api
api --> sb
chat_ui --> chat_css
shell --> staff_chat
```

**Diagram sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

**Section sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Core Components
- StaffChat: Prepares the current staff identity, filters contacts to students in assigned classes, and renders the shared Chat UI.
- Chat: Reusable parent-school chat surface with conversation list, thread view, composer, reply quoting, edit/delete, and file attachments.
- chatApi: Data layer for conversations, messages, attachments, and contact discovery against Supabase tables.
- supabaseClient: Initializes the Supabase client using environment variables.
- Chat.css: Styles for chat layout, bubbles, modals, and responsive behavior.
- StaffShell: Provides authenticated staff context and navigation; includes the Messages link.

Key responsibilities:
- Identity and scoping: StaffChat derives the teacher identity and class-scoped contact list.
- Conversation management: Open, list, and update conversation metadata.
- Message lifecycle: Send, edit, delete, and display messages with timestamps and day separators.
- Attachments: Upload files to storage and render images or downloadable links.
- Real-time simulation: Poll conversations and messages at intervals.

**Section sources**
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Architecture Overview
The chat architecture uses a polling-based model rather than WebSockets. The UI periodically fetches updated conversations and messages to simulate real-time updates.

```mermaid
sequenceDiagram
participant User as "User"
participant StaffChat as "StaffChat.jsx"
participant ChatUI as "Chat.jsx"
participant API as "chatApi.js"
participant SB as "Supabase Client"
User->>StaffChat : Open Messages page
StaffChat->>ChatUI : Render with me, listFilter, loadContacts, getPeer
ChatUI->>API : listConversations(filter)
API->>SB : Query jmis_chat_conversations
SB-->>API : Conversations
API-->>ChatUI : Conversations
ChatUI->>ChatUI : Poll every 10s
User->>ChatUI : Select conversation
ChatUI->>API : getMessages(conversationId)
API->>SB : Query jmis_chat_messages
SB-->>API : Messages
API-->>ChatUI : Messages
ChatUI->>ChatUI : Poll every 5s
User->>ChatUI : Send message + optional attachment
ChatUI->>API : uploadAttachment(conversationId, file)
API->>SB : Storage upload
SB-->>API : Public URL
ChatUI->>API : sendMessage({conversationId, me, body, attachment})
API->>SB : Insert jmis_chat_messages
SB-->>API : Persisted message
API->>SB : Update conversation updated_at
ChatUI->>ChatUI : Refresh messages and conversations
```

**Diagram sources**
- [StaffChat.jsx:11-39](file://src/components/StaffChat.jsx#L11-L39)
- [Chat.jsx:50-78](file://src/components/Chat.jsx#L50-L78)
- [Chat.jsx:108-128](file://src/components/Chat.jsx#L108-L128)
- [chatApi.js:29-97](file://src/utils/chatApi.js#L29-L97)
- [chatApi.js:116-127](file://src/utils/chatApi.js#L116-L127)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Detailed Component Analysis

### StaffChat Component Interface
Purpose:
- Provide the teacher’s identity and class-scoped contact list to the shared Chat UI.
- Load students from the database filtered by the teacher’s assigned classes.
- Map conversation records to peer display info.

Interface details:
- Props passed to Chat:
  - me: { side: "school", key: `staff:${id}`, name }
  - listFilter: { teacherStaffId }
  - loadContacts: async function returning student contacts with required fields
  - getPeer: maps conversation to title/subtitle
  - placeholder: "Message the parent…"

Behavior:
- Derives identity from the staff context.
- Queries students by class and returns structured contacts.
- Renders Chat with prepared props.

```mermaid
flowchart TD
Start(["StaffChat render"]) --> GetScope["Read staff context"]
GetScope --> BuildMe["Build 'me' object"]
BuildMe --> FilterClasses["Prepare listFilter by teacherStaffId"]
FilterClasses --> LoadStudents["loadContacts(): query students by class"]
LoadStudents --> MapContacts["Map to contact objects"]
MapContacts --> RenderChat["Render <Chat> with props"]
```

**Diagram sources**
- [StaffChat.jsx:11-39](file://src/components/StaffChat.jsx#L11-L39)

**Section sources**
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)

### Chat UI Component
Responsibilities:
- Manage state for conversations, active thread, messages, search filter, composer text, reply-to, editing, pending attachments, and sending status.
- Load and poll conversations and messages.
- Handle opening threads, picking contacts, composing and sending messages, attaching files, editing/deleting messages, copying text, and replying.
- Render conversation list, thread header, message bubbles with quotes and attachments, and a modal for new chats.

Real-time strategy:
- Poll conversations every 10 seconds.
- Poll messages every 5 seconds when a thread is active.
- Auto-scroll to bottom on new messages.

Message formatting:
- Day separators (“Today”, “Yesterday”, formatted date).
- Sender name for non-own messages.
- Reply quoting showing quoted sender and content.
- Edit timestamp indicator.
- Attachment rendering: inline image preview or file link with size.

File attachments:
- Enforce 2 MB limit.
- Upload to storage bucket and return public URL.
- Show upload progress chip and allow cancel before send.

Error handling:
- Toast notifications for failures (open thread, load contacts, send, edit, delete, copy).
- Graceful fallbacks for missing data.

```mermaid
classDiagram
class Chat {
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
+onCopy(body)
+renderAttachment(m)
}
class ChatAPI {
+listConversations(filter)
+getMessages(conversationId)
+sendMessage(params)
+editMessage(id, body)
+deleteMessage(id)
+uploadAttachment(conversationId, file)
+openConversation(c)
+fmtSize(bytes)
}
Chat --> ChatAPI : "uses"
```

**Diagram sources**
- [Chat.jsx:33-158](file://src/components/Chat.jsx#L33-L158)
- [Chat.jsx:160-327](file://src/components/Chat.jsx#L160-L327)
- [chatApi.js:29-127](file://src/utils/chatApi.js#L29-L127)

**Section sources**
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)

### Chat API Utilities
Functions:
- openConversation: Create or retrieve a conversation by pair_key; handles concurrent creation.
- listConversations: Fetch recent conversations with optional filters for student, teacher, or admin scope.
- getMessages: Retrieve ordered messages for a conversation with a limit.
- sendMessage: Persist a message and update conversation timestamp.
- editMessage: Update message body and mark edited time.
- deleteMessage: Soft-delete by clearing content and attachment fields.
- uploadAttachment: Validate size, upload to storage, and return public URL metadata.
- findClassTeachers: Discover teachers for a class via assignments or fallback column.
- fmtSize: Format byte sizes for display.
- pairKey: Generate unique conversation key.

Data model references:
- jmis_chat_conversations: stores pair_key, student_id/name/class, school_type, teacher_staff_id, school_label, updated_at.
- jmis_chat_messages: stores conversation_id, sender_side/key/name, body, reply_to_id, attachment fields, deleted flag, timestamps.

```mermaid
flowchart TD
Start(["Open Conversation"]) --> CheckExisting["Check existing by pair_key"]
CheckExisting --> |Exists| ReturnExisting["Return existing conversation"]
CheckExisting --> |Not Exists| InsertConv["Insert conversation record"]
InsertConv --> HandleError{"Insert error?"}
HandleError --> |Yes| Refetch["Refetch to handle race condition"]
Refetch --> |Found| ReturnAgain["Return found conversation"]
Refetch --> |Not Found| ThrowError["Throw error"]
HandleError --> |No| ReturnInserted["Return inserted conversation"]
```

**Diagram sources**
- [chatApi.js:29-54](file://src/utils/chatApi.js#L29-L54)

**Section sources**
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)

### Supabase Client
Initialization:
- Creates a Supabase client using NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
- Used across chat utilities and shell for authentication and data operations.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

### Styles
- Responsive two-pane layout with sidebar and main thread area.
- Dark mode support via html[data-theme="dark"].
- Modal overlay for new chat contact selection.
- Bubbles, meta lines, action buttons, and attachment chips styled consistently.

**Section sources**
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

### Staff Shell Integration
- Provides authenticated staff context and navigation including the Messages link.
- Manages session state, role gating, and sign-out flow.
- Ensures write guards are installed for protected operations.

**Section sources**
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Dependency Analysis
High-level dependencies:
- Route page depends on StaffChat component.
- StaffChat depends on StaffShell context and Supabase client.
- Chat UI depends on chatApi utilities and react-toastify.
- chatApi depends on Supabase client for RDB and storage.
- Chat.css styles the Chat UI.

```mermaid
graph LR
route["app/(staff)/chat/page.jsx"] --> staff_chat["src/components/StaffChat.jsx"]
staff_chat --> chat_ui["src/components/Chat.jsx"]
chat_ui --> api["src/utils/chatApi.js"]
api --> sb["src/supabaseClient.js"]
chat_ui --> css["src/styles/Chat.css"]
staff_shell["src/components/StaffShell.jsx"] -.-> staff_chat
```

**Diagram sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

**Section sources**
- [page.jsx:1-8](file://app/(staff)/chat/page.jsx#L1-L8)
- [StaffChat.jsx:1-40](file://src/components/StaffChat.jsx#L1-L40)
- [Chat.jsx:1-328](file://src/components/Chat.jsx#L1-L328)
- [chatApi.js:1-153](file://src/utils/chatApi.js#L1-L153)
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)

## Performance Considerations
Current implementation characteristics:
- Polling-based updates:
  - Conversations list polled every 10 seconds.
  - Active thread messages polled every 5 seconds.
- Limits:
  - Messages limited to 500 per conversation load.
  - Conversations limited to 200 recent entries.
  - File attachments capped at 2 MB.

Optimization recommendations:
- Replace polling with Supabase Realtime subscriptions for true real-time updates.
- Implement virtualized message lists for large conversations to reduce DOM overhead.
- Paginate messages with cursor-based loading to avoid fetching 500 rows repeatedly.
- Debounce or throttle polling if retaining polling approach.
- Use memoization for expensive computations and stable references for callbacks.
- Precompute derived data like byId map and visible conversations.
- Optimize image rendering with lazy loading and appropriate sizing.
- Cache frequently accessed data locally where appropriate.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Could not open chat:
  - Occurs when openConversation fails; check network connectivity and permissions.
- Failed to send:
  - Verify sendMessage succeeded; ensure conversation exists and user has proper access.
- Upload failed:
  - Confirm file size under 2 MB and storage bucket permissions.
- Copy failed:
  - Clipboard API may be restricted; ensure secure context and browser permissions.
- No matching contacts:
  - Ensure loadContacts returns valid contacts; verify class assignments and student records.

Operational notes:
- Toast notifications provide immediate feedback for errors and successes.
- Soft-deleted messages show a placeholder and hide attachments.
- Editing requires the message to be owned by the current user.

**Section sources**
- [Chat.jsx:85-144](file://src/components/Chat.jsx#L85-L144)
- [chatApi.js:29-127](file://src/utils/chatApi.js#L29-L127)

## Conclusion
The communication platform provides a robust, reusable chat experience tailored for staff-parent/student interactions. It leverages Supabase for persistence and storage, implements a simple polling mechanism for near-real-time updates, and offers comprehensive UI features including replies, edits, deletions, and file attachments. For production-scale performance and security, consider adopting real-time subscriptions, pagination, encryption strategies, and offline handling patterns.

[No sources needed since this section summarizes without analyzing specific files]