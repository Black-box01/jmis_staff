# Announcements System

<cite>
**Referenced Files in This Document**
- [app/(staff)/announcements/page.jsx](file://app/(staff)/announcements/page.jsx)
- [src/pages_components/AnnouncementsPage.jsx](file://src/pages_components/AnnouncementsPage.jsx)
- [src/pages_components/StaffHome.jsx](file://src/pages_components/StaffHome.jsx)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/utils/scope.js](file://src/utils/scope.js)
- [src/utils/writeGuard.js](file://src/utils/writeGuard.js)
- [src/api/auditLog.js](file://src/api/auditLog.js)
- [src/supabaseClient.js](file://src/supabaseClient.js)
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
This document explains the announcements system used by the staff portal. It covers how announcements are created, who can target them, how they are stored and retrieved via Supabase, how pinned items are prioritized, and how permissions control creation and deletion. It also documents the UI for composing announcements, audience targeting, and where announcements appear (the dedicated page and the dashboard).

Key capabilities:
- Create announcements with a title, message, audience, and pin flag.
- Target either all staff or specific classes assigned to the current user.
- View announcements sorted with pinned items first.
- Delete only your own announcements.
- Audit logging for create/delete actions.
- Client-side permission enforcement through a write guard.

## Project Structure
The announcements feature is implemented as a Next.js client route that renders a reusable React component. The dashboard also shows recent announcements.

```mermaid
graph TB
Route["Next.js Route<br/>app/(staff)/announcements/page.jsx"] --> Page["Announcements Page Component<br/>src/pages_components/AnnouncementsPage.jsx"]
Dashboard["Staff Dashboard<br/>src/pages_components/StaffHome.jsx"] --> DB["Supabase Table<br/>jmis_announcements"]
Page --> DB
Page --> Scope["Scope & Permissions<br/>src/utils/scope.js"]
Page --> Guard["Write Guard<br/>src/utils/writeGuard.js"]
Page --> Audit["Audit Logger<br/>src/api/auditLog.js"]
Shell["Staff Shell / Context<br/>src/components/StaffShell.jsx"] --> Page
Shell --> Scope
Client["Supabase Client<br/>src/supabaseClient.js"] --> DB
```

**Diagram sources**
- [app/(staff)/announcements/page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [src/pages_components/AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [src/api/auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [app/(staff)/announcements/page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [src/pages_components/AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)

## Core Components
- Announcement list and composer: Renders the full CRUD experience for announcements, including audience selection and pinning.
- Dashboard snippet: Shows recent announcements relevant to the current user’s scope.
- Staff context and shell: Provides authenticated user identity and role-based scope.
- Permission utilities: Enforce class/subject boundaries on writes.
- Audit logger: Records create/delete actions without blocking UI flows.
- Supabase client: Centralizes configuration for database access.

**Section sources**
- [src/pages_components/AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [src/api/auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Architecture Overview
The announcements system follows a client-driven architecture:
- The Next.js route renders the AnnouncementsPage component.
- The component reads the current staff scope from context.
- It queries Supabase for announcements filtered by audience and sorts pinned items first.
- Creating an announcement inserts into jmis_announcements; deleting removes it.
- A write guard enforces scope rules before any insert/update/upsert reaches the server.
- Audit logs record key actions asynchronously.

```mermaid
sequenceDiagram
participant User as "Staff User"
participant Route as "Route Handler"
participant Page as "AnnouncementsPage"
participant Scope as "StaffContext + Scope"
participant Guard as "Write Guard"
participant DB as "Supabase (jmis_announcements)"
participant Audit as "Audit Logger"
User->>Route : Navigate to /announcements
Route->>Page : Render component
Page->>Scope : Read staff scope
Page->>DB : Load announcements (audience filter, pinned first)
User->>Page : Open new announcement modal
User->>Page : Submit form (title, body, audience, pinned)
Page->>Guard : Insert payload (enforced by scope)
Guard-->>Page : Allow or block
alt Allowed
Page->>DB : Insert announcement
DB-->>Page : New record
Page->>Audit : Log action (fire-and-forget)
Page-->>User : Show success toast and refresh list
else Blocked
Page-->>User : Show error toast
end
```

**Diagram sources**
- [app/(staff)/announcements/page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [src/pages_components/AnnouncementsPage.jsx:25-73](file://src/pages_components/AnnouncementsPage.jsx#L25-L73)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [src/api/auditLog.js:21-42](file://src/api/auditLog.js#L21-L42)

## Detailed Component Analysis

### Announcements Page (List, Composer, Deletion)
Responsibilities:
- Fetch announcements for “all_staff” and classes assigned to the user.
- Sort results with pinned items first, then newest.
- Provide a modal to compose announcements with audience and pin options.
- Validate required fields and enforce ownership for deletion.
- Log create/delete actions.

Data model usage:
- Reads id, title, body, audience, pinned, created_by, created_at.
- Audience values include “all_staff” and “class:<className>”.

Permissions:
- Only users whose email matches created_by may delete their own announcements.
- Write guard prevents creating announcements for unassigned classes.

UI features:
- Title and message inputs.
- Audience selector: “All staff” plus each assigned class.
- Pin checkbox to prioritize the announcement at the top.
- Toast notifications for success/warning/error.

```mermaid
flowchart TD
Start(["Open Announcements Page"]) --> Load["Load scope and fetch announcements"]
Load --> Filter["Filter by 'all_staff' and assigned classes"]
Filter --> Sort["Sort by pinned desc, created_at desc"]
Sort --> Render["Render list with metadata"]
Render --> Compose{"Compose new?"}
Compose --> |Yes| Modal["Open modal with title/body/audience/pin"]
Modal --> Validate["Validate title and body"]
Validate --> Save["Insert via Supabase (write guard enforced)"]
Save --> Log["Log action to audit table"]
Log --> UpdateUI["Close modal, show toast, prepend row"]
Compose --> |No| End(["Idle"])
Render --> DeleteCheck{"Delete requested?"}
DeleteCheck --> |Yes| Ownership{"Is creator?"}
Ownership --> |Yes| Confirm["Confirm deletion"]
Confirm --> Remove["Delete from Supabase"]
Remove --> LogDel["Log delete action"]
LogDel --> UpdateList["Remove row from UI"]
Ownership --> |No| Warn["Warn: cannot delete others' posts"]
UpdateList --> End
Warn --> End
```

**Diagram sources**
- [src/pages_components/AnnouncementsPage.jsx:25-73](file://src/pages_components/AnnouncementsPage.jsx#L25-L73)
- [src/utils/scope.js:105-113](file://src/utils/scope.js#L105-L113)

**Section sources**
- [src/pages_components/AnnouncementsPage.jsx:15-73](file://src/pages_components/AnnouncementsPage.jsx#L15-L73)
- [src/pages_components/AnnouncementsPage.jsx:99-117](file://src/pages_components/AnnouncementsPage.jsx#L99-L117)
- [src/pages_components/AnnouncementsPage.jsx:119-153](file://src/pages_components/AnnouncementsPage.jsx#L119-L153)

### Dashboard Announcements Snippet
Responsibilities:
- Display a count and preview of recent announcements relevant to the user.
- Query announcements using an OR condition across “all_staff” and assigned classes.
- Sort by pinned and created_at.

Behavior:
- Uses the same audience conventions (“all_staff”, “class:<className>”).
- Limits to a small number of recent items for quick visibility.

**Section sources**
- [src/pages_components/StaffHome.jsx:28-49](file://src/pages_components/StaffHome.jsx#L28-L49)
- [src/pages_components/StaffHome.jsx:131-151](file://src/pages_components/StaffHome.jsx#L131-L151)

### Staff Context and Shell
Responsibilities:
- Resolve the signed-in staff member and compute their scope (classes, assignments, flags).
- Expose scope via React context for pages like AnnouncementsPage and StaffHome.
- Install the write guard once per session to protect writes.

Relevance to announcements:
- Provides the current user’s email and assigned classes used to filter and target announcements.
- Ensures the write guard is active so unauthorized audience targeting is blocked.

**Section sources**
- [src/components/StaffShell.jsx:64-100](file://src/components/StaffShell.jsx#L64-L100)
- [src/components/StaffShell.jsx:179-183](file://src/components/StaffShell.jsx#L179-L183)

### Permission Controls and Write Guard
Responsibilities:
- Compute staff scope from staff records and assignments.
- Enforce write boundaries for various tables, including announcements.

Announcement-specific rules:
- Audience must be “all_staff” or one of the user’s assigned classes.
- created_by must match the current user’s email.

Implementation highlights:
- The guard patches Supabase builder methods to intercept writes.
- If blocked, it returns a PostgREST-shaped error so existing code paths handle it gracefully.

```mermaid
flowchart TD
Enter(["Write Guard Intercept"]) --> CheckScope{"Active scope available?"}
CheckScope --> |No| PassThrough["Pass through to original method"]
CheckScope --> |Yes| Evaluate["Evaluate guardWrite(scope, table, rows)"]
Evaluate --> Allowed{"Allowed?"}
Allowed --> |Yes| PassThrough
Allowed --> |No| Block["Return patched promise with error"]
Block --> UI["Existing .then/.catch handles error"]
```

**Diagram sources**
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)
- [src/utils/scope.js:81-133](file://src/utils/scope.js#L81-L133)

**Section sources**
- [src/utils/scope.js:13-67](file://src/utils/scope.js#L13-L67)
- [src/utils/scope.js:81-133](file://src/utils/scope.js#L81-L133)
- [src/utils/writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)

### Audit Logging
Responsibilities:
- Record staff actions such as adding or deleting announcements.
- Fire-and-forget behavior ensures failures do not break UI flows.
- Excludes developer accounts intentionally.

Usage in announcements:
- Logs add and delete operations with details like audience and title.

**Section sources**
- [src/api/auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [src/pages_components/AnnouncementsPage.jsx:51-72](file://src/pages_components/AnnouncementsPage.jsx#L51-L72)

### Supabase Integration
Responsibilities:
- Configure the Supabase client with environment variables.
- Provide a shared client instance used by pages and utilities.

Announcements data access:
- Selects announcements with filtering by audience and sorting by pinned and timestamp.
- Inserts new announcements and deletes existing ones.

Note on real-time updates:
- The current implementation uses explicit refresh and initial load; there is no active Supabase realtime subscription for announcements in this repository.

**Section sources**
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [src/pages_components/AnnouncementsPage.jsx:25-40](file://src/pages_components/AnnouncementsPage.jsx#L25-L40)
- [src/pages_components/AnnouncementsPage.jsx:51-73](file://src/pages_components/AnnouncementsPage.jsx#L51-L73)

## Dependency Analysis
The following diagram maps the runtime dependencies between components and utilities involved in the announcements workflow.

```mermaid
graph LR
Route["Route: app/(staff)/announcements/page.jsx"] --> Page["Component: src/pages_components/AnnouncementsPage.jsx"]
Page --> Scope["Utils: src/utils/scope.js"]
Page --> Guard["Utils: src/utils/writeGuard.js"]
Page --> Audit["API: src/api/auditLog.js"]
Page --> Client["Client: src/supabaseClient.js"]
Shell["Shell: src/components/StaffShell.jsx"] --> Scope
Shell --> Guard
Dashboard["Dashboard: src/pages_components/StaffHome.jsx"] --> Client
```

**Diagram sources**
- [app/(staff)/announcements/page.jsx:1-7](file://app/(staff)/announcements/page.jsx#L1-L7)
- [src/pages_components/AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [src/api/auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

**Section sources**
- [src/pages_components/AnnouncementsPage.jsx:1-157](file://src/pages_components/AnnouncementsPage.jsx#L1-L157)
- [src/components/StaffShell.jsx:1-241](file://src/components/StaffShell.jsx#L1-L241)
- [src/utils/scope.js:1-139](file://src/utils/scope.js#L1-L139)
- [src/utils/writeGuard.js:1-49](file://src/utils/writeGuard.js#L1-L49)
- [src/api/auditLog.js:1-43](file://src/api/auditLog.js#L1-L43)
- [src/pages_components/StaffHome.jsx:1-156](file://src/pages_components/StaffHome.jsx#L1-L156)
- [src/supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)

## Performance Considerations
- List loading uses a limit to cap the number of returned rows.
- Sorting is performed server-side via Supabase ordering.
- Audit logging is fire-and-forget to avoid blocking UI interactions.
- No realtime subscriptions are currently used for announcements; consider implementing a channel subscription if live updates become necessary.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Cannot post to a class: Ensure the class is in your assigned classes; otherwise, target “All staff”.
- Deletion denied: You can only delete announcements you created.
- Write blocked: The write guard rejects payloads outside your scope; verify audience and created_by.
- Empty list: Verify your scope includes classes or that announcements exist for “all_staff”.
- Toast errors: Inspect Supabase errors and ensure environment variables are configured correctly.

**Section sources**
- [src/pages_components/AnnouncementsPage.jsx:51-73](file://src/pages_components/AnnouncementsPage.jsx#L51-L73)
- [src/utils/scope.js:105-113](file://src/utils/scope.js#L105-L113)
- [src/utils/writeGuard.js:19-49](file://src/utils/writeGuard.js#L19-L49)

## Conclusion
The announcements system provides a secure, scoped way for staff to share notices with all staff or their assigned classes. It integrates tightly with Supabase for persistence, leverages a write guard for permission enforcement, and records actions for auditability. The UI supports composition, audience targeting, pinning, and simple deletion controls. While real-time broadcasting is not implemented, the design allows for future enhancements such as live channels and richer notification delivery mechanisms.

[No sources needed since this section summarizes without analyzing specific files]