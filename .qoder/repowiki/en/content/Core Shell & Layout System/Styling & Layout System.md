# Styling & Layout System

<cite>
**Referenced Files in This Document**
- [app/layout.jsx](file://app/layout.jsx)
- [app/(staff)/layout.js](file://app/(staff)/layout.js)
- [src/components/StaffShell.jsx](file://src/components/StaffShell.jsx)
- [src/components/StaffLogin.jsx](file://src/components/StaffLogin.jsx)
- [app/login/page.jsx](file://app/login/page.jsx)
- [src/styles/AdminPages.css](file://src/styles/AdminPages.css)
- [src/styles/StaffShell.css](file://src/styles/StaffShell.css)
- [src/styles/Attendance.css](file://src/styles/Attendance.css)
- [src/styles/CbtQuestions.css](file://src/styles/CbtQuestions.css)
- [src/styles/Chat.css](file://src/styles/Chat.css)
- [src/styles/Result.css](file://src/styles/Result.css)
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
This document explains the styling and layout system used by the staff portal. It covers:
- CSS organization strategy
- Bootstrap integration patterns
- Custom design system conventions
- Responsive design approach
- Theme customization, including dark mode
- Cross-component consistency between StaffShell and AdminPages
- Practical guidance for adding styles, building responsive layouts, implementing dark mode, and optimizing performance

The system is built around a small set of shared design tokens, consistent component classes, and page-scoped styles. Bootstrap is included as a base layer, while most UI components use custom class names to maintain control over appearance and behavior.

## Project Structure
The styling system is organized into:
- Root layout entry points that import global styles and third-party CSS
- A shared admin design system file with reusable components
- A staff shell stylesheet defining the portal chrome and login screens
- Page-specific stylesheets for Attendance, CBT Questions, Chat, and Results

```mermaid
graph TB
RootLayout["Root Layout<br/>app/layout.jsx"] --> BootstrapCSS["Bootstrap CSS"]
RootLayout --> StaffShellCSS["StaffShell.css"]
StaffGroupLayout["Staff Group Layout<br/>app/(staff)/layout.js"] --> StaffShellComponent["StaffShell.jsx"]
StaffShellComponent --> AdminPagesCSS["AdminPages.css"]
StaffShellComponent --> StaffShellCSS
LoginPage["Login Page<br/>app/login/page.jsx"] --> StaffLoginComponent["StaffLogin.jsx"]
StaffLoginComponent --> AdminPagesCSS
StaffLoginComponent --> StaffShellCSS
AttendanceStyles["Attendance.css"] -. "used by attendance pages" .-> App
CbtStyles["CbtQuestions.css"] -. "used by CBT pages" .-> App
ChatStyles["Chat.css"] -. "shared chat UI" .-> App
ResultStyles["Result.css"] -. "used by results pages" .-> App
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)
- [src/components/StaffLogin.jsx:8-9](file://src/components/StaffLogin.jsx#L8-L9)
- [app/login/page.jsx:1-6](file://app/login/page.jsx#L1-L6)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)

## Core Components
The styling system centers on two major style files:
- AdminPages.css: Shared design system for forms, tables, cards, buttons, badges, modals, and utilities
- StaffShell.css: Portal shell, sidebar, topbar, login screen, and small shared utilities

Page-specific styles follow a consistent pattern:
- Attendance.css: Attendance workflow UI
- CbtQuestions.css: Question management UI
- Chat.css: Shared parent-school messaging UI
- Result.css: Results and evaluation UI

Key responsibilities:
- Global layout and chrome are handled by StaffShell.css
- Reusable UI primitives live in AdminPages.css
- Feature modules own their specific presentation logic in dedicated CSS files
- Bootstrap provides foundational grid and form utilities but is not the primary visual system

**Section sources**
- [src/styles/AdminPages.css:1-800](file://src/styles/AdminPages.css#L1-L800)
- [src/styles/StaffShell.css:1-269](file://src/styles/StaffShell.css#L1-L269)
- [src/styles/Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)
- [src/styles/CbtQuestions.css:1-706](file://src/styles/CbtQuestions.css#L1-L706)
- [src/styles/Chat.css:1-177](file://src/styles/Chat.css#L1-L177)
- [src/styles/Result.css:1-904](file://src/styles/Result.css#L1-L904)

## Architecture Overview
The application uses Next.js app router layouts to compose the shell and routes. The root layout imports Bootstrap and the staff shell stylesheet. The staff group layout wraps authenticated routes with StaffShell, which injects the sidebar, navigation, and scope context. Login flows render through StaffLogin and reuse the same design system.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant RootLayout as "Root Layout<br/>app/layout.jsx"
participant StaffGroupLayout as "Staff Group Layout<br/>app/(staff)/layout.js"
participant StaffShell as "StaffShell.jsx"
participant Styles as "AdminPages.css + StaffShell.css"
Browser->>RootLayout : Load app
RootLayout->>RootLayout : Import Bootstrap CSS
RootLayout->>RootLayout : Import StaffShell.css
Browser->>StaffGroupLayout : Navigate to /home or other staff route
StaffGroupLayout->>StaffShell : Render children inside shell
StaffShell->>Styles : Apply ap-* and staff-* classes
StaffShell-->>Browser : Portal UI with sidebar, topbar, content
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [app/(staff)/layout.js:1-8](file://app/(staff)/layout.js#L1-L8)
- [src/components/StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

## Detailed Component Analysis

### Staff Shell and Login Chrome
StaffShell.jsx renders the authenticated portal shell, including:
- Sidebar navigation with active state and collapse behavior
- Top bar showing staff identity and session metadata
- Context provider for staff profile and scope
- Boot and guard screens for checking, blocked, suspended, and signed-out states

StaffShell.css defines:
- CSS variables for brand colors
- Boot and login card styles
- Shell layout with sticky sidebar and topbar
- Collapsed sidebar behavior
- Dark mode overrides for shell surfaces
- Small shared utilities like stat text and card helpers

StaffLogin.jsx implements email/password sign-in and password recovery, using:
- ap-label and ap-input from AdminPages.css
- staff-login-wrap, staff-login-card, staff-login-submit, and staff-pw-toggle from StaffShell.css

```mermaid
classDiagram
class StaffShell {
+state phase
+scope
+collapsed
+resolve()
+signOut()
+renderBootScreens()
+renderShell()
}
class StaffLogin {
+email
+password
+showPassword
+busy
+signIn()
+sendRecovery()
}
class AdminPagesCSS {
+ap-page
+ap-title
+ap-btn
+ap-card
+ap-form-grid
+ap-table
+ap-modal-content
}
class StaffShellCSS {
+staff-shell
+staff-side
+staff-topbar
+staff-login-wrap
+staff-login-card
+staff-boot
}
StaffShell --> AdminPagesCSS : "uses ap-* classes"
StaffShell --> StaffShellCSS : "uses staff-* classes"
StaffLogin --> AdminPagesCSS : "uses ap-* classes"
StaffLogin --> StaffShellCSS : "uses staff-* classes"
```

**Diagram sources**
- [src/components/StaffShell.jsx:57-241](file://src/components/StaffShell.jsx#L57-L241)
- [src/components/StaffLogin.jsx:13-131](file://src/components/StaffLogin.jsx#L13-L131)
- [src/styles/AdminPages.css:11-800](file://src/styles/AdminPages.css#L11-L800)
- [src/styles/StaffShell.css:1-269](file://src/styles/StaffShell.css#L1-L269)

**Section sources**
- [src/components/StaffShell.jsx:57-241](file://src/components/StaffShell.jsx#L57-L241)
- [src/styles/StaffShell.css:1-269](file://src/styles/StaffShell.css#L1-L269)
- [src/components/StaffLogin.jsx:13-131](file://src/components/StaffLogin.jsx#L13-L131)

### AdminPages Design System
AdminPages.css provides a comprehensive design system:
- Page shells and headers
- Buttons with semantic variants (primary, green, blue, amber, red, soft, ghost)
- Cards with gradient heads and body sections
- Forms with labels, inputs, selects, and grids
- Toolbars and search fields
- Tables with themed headers and hover states
- Badges and stat boxes
- Modals with colored heads and footers
- Utilities for hints, dividers, and money formatting
- Full dark mode overrides

Responsive behavior includes:
- Form grids collapsing to single column below 900px
- Consistent spacing and typography across breakpoints

Dark mode is implemented via html[data-theme="dark"] selectors that override backgrounds, borders, text colors, and badge tones.

```mermaid
flowchart TD
Start(["Add New Admin Page"]) --> UseAPShell["Wrap page with ap-page"]
UseAPShell --> AddHead["Use ap-head, ap-title, ap-sub"]
AddHead --> BuildToolbar["Use ap-toolbar and ap-search"]
BuildToolbar --> CreateCards["Use ap-card, ap-card-head, ap-card-body"]
CreateCards --> AddForms["Use ap-form-grid, ap-field, ap-label, ap-input"]
AddForms --> AddTables["Use ap-tablewrap and ap-table"]
AddTables --> AddBadges["Use ap-badge variants"]
AddBadges --> AddModals["Use ap-modal-content and ap-modal-head"]
AddModals --> EnsureDarkMode["Add html[data-theme='dark'] overrides if needed"]
EnsureDarkMode --> End(["Consistent Admin UI"])
```

**Diagram sources**
- [src/styles/AdminPages.css:11-800](file://src/styles/AdminPages.css#L11-L800)

**Section sources**
- [src/styles/AdminPages.css:11-800](file://src/styles/AdminPages.css#L11-L800)

### Attendance Styles
Attendance.css defines a theme-aware attendance interface:
- Header with title and pill filters
- Tab switcher for attendance modes
- Stat chips with tone helpers
- Card containers for grouped content
- Two-column responsive grid
- Custom table styles replacing Bootstrap striped tables
- Badge variants for status indicators
- Inline add form with responsive grid
- Theme-aware form controls scoped under attnd-page
- QR reader viewport styling
- Icon button variants for destructive and revive actions

Responsive behavior:
- Grid collapses to two columns at smaller widths
- Form grid adapts to mobile layouts

Dark mode:
- Tone helpers and badges adapt to dark backgrounds
- Form controls and option elements receive dark overrides

```mermaid
flowchart TD
AttStart(["Attendance Page"]) --> AttHead["attnd-head with pills"]
AttHead --> Tabs["attnd-tabs with active state"]
Tabs --> Stats["attnd-stats grid"]
Stats --> Cards["attnd-card with head/body"]
Cards --> Table["attnd-tablewrap + attnd-table"]
Table --> Badges["attnd-badge variants"]
Badges --> Form["attnd-dirform grid"]
Form --> Controls["attnd-page scoped form controls"]
Controls --> Dark["html[data-theme='dark'] overrides"]
```

**Diagram sources**
- [src/styles/Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

**Section sources**
- [src/styles/Attendance.css:1-377](file://src/styles/Attendance.css#L1-L377)

### CBT Questions Styles
CbtQuestions.css provides a full question management UI:
- Page header with icon and subtitle
- Template selector and filters toolbar
- Add-new dropzone with hover effects
- Card grid for question sets with cover images and fallbacks
- Session-type chips and archive badges
- Modal for creating/editing questions with structured question boxes
- Entry-method chooser with manual and upload options
- Dark mode overrides for inputs, modals, and meta elements

Responsive behavior:
- Grid uses auto-fill minmax for flexible card layouts
- Filters and controls wrap gracefully

Dark mode:
- Inputs and selects get dark backgrounds and borders
- Meta chips and cancel buttons adapt to dark themes

```mermaid
flowchart TD
CBTStart(["CBT Questions Page"]) --> CBTHdr["cbtq-head with title and pills"]
CBTHdr --> Filters["cbtq-filters toolbar"]
Filters --> Dropzone["cbtq-addnew dropzone"]
Dropzone --> Grid["cbtq-grid of cbtq-card items"]
Grid --> Modal["cbtq-modal-content for add/edit"]
Modal --> QBox["cbtq-qbox with question rows"]
QBox --> Choice["cbtq-choice entry method"]
Choice --> Dark["html[data-theme='dark'] overrides"]
```

**Diagram sources**
- [src/styles/CbtQuestions.css:1-706](file://src/styles/CbtQuestions.css#L1-L706)

**Section sources**
- [src/styles/CbtQuestions.css:1-706](file://src/styles/CbtQuestions.css#L1-L706)

### Chat Styles
Chat.css defines a shared parent-school messaging UI:
- Shell container with sidebar and main thread area
- Conversation list with active state and unread badges
- Thread header with back button for mobile
- Message bubbles with own/sender variants
- Reply quote and attachment previews
- Composer with reply bar, attach chip, and send button
- Contacts picker modal
- Dark mode overrides for shell, scroll area, bubbles, and modals
- Responsive single-pane mode on narrow screens

Responsive behavior:
- On small screens, sidebar becomes full width and thread view toggles visibility
- Back button appears only in mobile thread view

Dark mode:
- Shell and scroll areas adopt dark backgrounds
- Bubbles and borders adjust for contrast

```mermaid
flowchart TD
ChatStart(["Chat UI"]) --> Shell["chat-shell"]
Shell --> Sidebar["chat-sidebar with conversation list"]
Shell --> Main["chat-main thread"]
Sidebar --> Conv["chat-conv items"]
Main --> Bubble["chat-bubble own/sender"]
Main --> Composer["chat-composer with replybar and send"]
Composer --> Modal["chat-modal-overlay contacts picker"]
Modal --> Dark["html[data-theme='dark'] overrides"]
```

**Diagram sources**
- [src/styles/Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

**Section sources**
- [src/styles/Chat.css:1-177](file://src/styles/Chat.css#L1-L177)

### Result Styles
Result.css defines a results and evaluation interface:
- Page header with icon and subtitle
- Session toolbar with responsive grid
- Segmented purpose control
- Action bar with semantic button variants
- Cards and panels for progress and charts
- Student list with badges and progress bars
- Score table with inline controls
- Overall summary and remarks
- Additional evaluation section
- Modals for editing workflows
- Preview component for report output
- Dark mode overrides for inputs, tables, badges, and modal footers

Responsive behavior:
- Session toolbar collapses from four columns to two, then one
- Progress grid stacks vertically on smaller screens
- Evaluation grids adapt to mobile

Dark mode:
- Inputs, selects, and tables receive dark backgrounds and borders
- Badges and stat values adapt to dark themes

```mermaid
flowchart TD
ResStart(["Results Page"]) --> ResHead["res-head with title and pills"]
ResHead --> Session["res-session grid"]
Session --> Actions["res-actions bar"]
Actions --> Cards["res-card with progress and chart"]
Cards --> List["res-stulist with badges and bars"]
List --> Table["res-tablewrap + res-table"]
Table --> Summary["res-overall and remarks"]
Summary --> Eval["res-eval additional evaluation"]
Eval --> Modal["res-modal-content"]
Modal --> Dark["html[data-theme='dark'] overrides"]
```

**Diagram sources**
- [src/styles/Result.css:1-904](file://src/styles/Result.css#L1-L904)

**Section sources**
- [src/styles/Result.css:1-904](file://src/styles/Result.css#L1-L904)

## Dependency Analysis
The styling dependencies flow from global layout to component-level styles:

```mermaid
graph LR
Bootstrap["Bootstrap CSS"] --> RootLayout["app/layout.jsx"]
StaffShellCSS["StaffShell.css"] --> RootLayout
AdminPagesCSS["AdminPages.css"] --> StaffShell["src/components/StaffShell.jsx"]
StaffShellCSS --> StaffShell
AdminPagesCSS --> StaffLogin["src/components/StaffLogin.jsx"]
StaffShellCSS --> StaffLogin
AttendanceCSS["Attendance.css"] --> AttendancePages["Attendance pages"]
CbtCSS["CbtQuestions.css"] --> CbtPages["CBT pages"]
ChatCSS["Chat.css"] --> ChatPages["Chat pages"]
ResultCSS["Result.css"] --> ResultPages["Results pages"]
```

**Diagram sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [src/components/StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)
- [src/components/StaffLogin.jsx:8-9](file://src/components/StaffLogin.jsx#L8-L9)

**Section sources**
- [app/layout.jsx:1-18](file://app/layout.jsx#L1-L18)
- [src/components/StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)
- [src/components/StaffLogin.jsx:8-9](file://src/components/StaffLogin.jsx#L8-L9)

## Performance Considerations
- Prefer scoped CSS per feature module to avoid global leakage and reduce reflows
- Keep dark mode rules grouped under html[data-theme="dark"] to minimize selector complexity
- Avoid excessive !important usage; rely on specificity and consistent class naming
- Use CSS variables for repeated tokens to reduce duplication and improve maintainability
- Minimize heavy gradients and shadows where possible, especially on large lists
- Defer non-critical styles when feasible; ensure critical shell styles load early
- Avoid animating expensive properties; prefer transform and opacity for smooth interactions
- Audit unused CSS regularly and consolidate overlapping utilities

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Dark mode not applying:
  - Verify html[data-theme="dark"] selectors exist in the relevant stylesheet
  - Ensure the attribute is set on the document element before rendering UI
- Bootstrap conflicts:
  - If Bootstrap classes interfere with custom styles, scope overrides under your component’s wrapper class
  - Prefer custom classes for complex UI elements and use Bootstrap only for layout utilities
- Sidebar collapse not working:
  - Confirm collapsed class is applied to staff-shell and corresponding CSS rules exist
- Login form input alignment:
  - Ensure staff-pw-toggle positioning and ap-input padding are consistent
- Table readability in dark mode:
  - Check dark overrides for table backgrounds, borders, and hover states

**Section sources**
- [src/styles/AdminPages.css:726-859](file://src/styles/AdminPages.css#L726-L859)
- [src/styles/StaffShell.css:246-269](file://src/styles/StaffShell.css#L246-L269)
- [src/styles/Attendance.css:305-377](file://src/styles/Attendance.css#L305-L377)
- [src/styles/CbtQuestions.css:646-706](file://src/styles/CbtQuestions.css#L646-L706)
- [src/styles/Chat.css:155-177](file://src/styles/Chat.css#L155-L177)
- [src/styles/Result.css:822-904](file://src/styles/Result.css#L822-L904)

## Conclusion
The styling and layout system combines a robust shared design system with page-specific styles. Bootstrap provides foundational utilities, while AdminPages.css and StaffShell.css establish consistent UI primitives and portal chrome. Page modules follow predictable patterns for headers, toolbars, cards, forms, tables, and modals, with comprehensive dark mode support. This architecture promotes cross-component consistency, maintainability, and scalability as the application grows.

[No sources needed since this section summarizes without analyzing specific files]