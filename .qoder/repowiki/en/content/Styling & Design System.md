# Styling & Design System

<cite>
**Referenced Files in This Document**
- [layout.jsx](file://app/layout.jsx)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
- [AdminPages.css](file://src/styles/AdminPages.css)
- [Attendance.css](file://src/styles/Attendance.css)
- [CbtQuestions.css](file://src/styles/CbtQuestions.css)
- [Chat.css](file://src/styles/Chat.css)
- [LessonPlanDoc.css](file://src/styles/LessonPlanDoc.css)
- [Result.css](file://src/styles/Result.css)
- [StaffShell.css](file://src/styles/StaffShell.css)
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
10. [Appendices](#appendices)

## Introduction
This document describes the styling and design system architecture for the staff portal. It explains how CSS is organized into component-specific stylesheets, how global styles and Bootstrap are integrated, and how responsive and theme-aware patterns are applied consistently across pages. It also outlines design principles (color schemes, typography, spacing, states), guidance for adding new styles, maintaining consistency, optimizing performance, ensuring cross-browser compatibility, accessibility considerations, and mobile-first patterns used throughout the application.

## Project Structure
The styling strategy follows a modular approach:
- Global layout and shell styles live in StaffShell.css and are imported at the root layout.
- A shared design system for admin-like pages lives in AdminPages.css and is reused by multiple features.
- Feature-specific styles are isolated per page or feature (Attendance, CBT Questions, Chat, Results, Lesson Plan Doc).
- Bootstrap is included globally to provide base form controls and utilities; custom styles layer on top with scoped class names and dark mode overrides.

```mermaid
graph TB
Root["Root Layout<br/>app/layout.jsx"] --> Bootstrap["Bootstrap CSS"]
Root --> ShellCSS["StaffShell.css"]
ShellJSX["StaffShell.jsx"] --> AP["AdminPages.css"]
ShellJSX --> ShellCSS
Pages["Feature Pages"] --> AP
Pages --> Attendance["Attendance.css"]
Pages --> CBTQ["CbtQuestions.css"]
Pages --> Chat["Chat.css"]
Pages --> Result["Result.css"]
Pages --> LP["LessonPlanDoc.css"]
```

**Diagram sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

**Section sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

## Core Components
- Shared design tokens and components via AdminPages.css:
  - Page shells, headers, pills, buttons, cards, forms, toolbars, tables, badges, stat boxes, empty/loading states, modals, and helpers.
  - Uses CSS variables for text and card colors/borders to support theming.
  - Provides consistent gradients and color variants (green, blue, amber, red).
- Staff portal chrome via StaffShell.css:
  - Login screen, boot/guard screens, sidebar navigation, topbar, content area.
  - Collapsible sidebar and responsive behavior.
- Feature modules:
  - Attendance.css: attendance dashboard, tabs, stats, tables, QR reader viewport, icon buttons.
  - CbtQuestions.css: question templates, filters, card grid, modal editor, choice entry UI.
  - Chat.css: conversation list, thread view, composer, attachments, contact picker modal, responsive single-pane chat.
  - Result.css: results dashboard, session toolbar, segmented control, progress chart area, score table, remarks, evaluation, preview.
  - LessonPlanDoc.css: professional A4 print template with editor helpers and print overlay.

Design principles observed:
- Color scheme: green gradient identity with accent variants (blue, amber, red).
- Typography: consistent heading weights, uppercase labels for metadata, readable body sizes.
- Spacing: consistent padding/margins using small increments; cards and sections use uniform gaps.
- States: hover lift/shadow, focus rings, disabled opacity, active tab/button states.
- Theme: light/dark parity via html[data-theme="dark"] overrides and CSS variables.

**Section sources**
- [AdminPages.css:10-190](file://src/styles/AdminPages.css#L10-L190)
- [StaffShell.css:10-138](file://src/styles/StaffShell.css#L10-L138)
- [Attendance.css:1-177](file://src/styles/Attendance.css#L1-L177)
- [CbtQuestions.css:1-190](file://src/styles/CbtQuestions.css#L1-L190)
- [Chat.css:1-136](file://src/styles/Chat.css#L1-L136)
- [Result.css:1-256](file://src/styles/Result.css#L1-L256)
- [LessonPlanDoc.css:1-128](file://src/styles/LessonPlanDoc.css#L1-L128)

## Architecture Overview
Global integration points:
- Bootstrap CSS is loaded once at the root layout to standardize form controls and utilities.
- StaffShell.css is loaded at the root layout to style the login and shell chrome.
- StaffShell.jsx imports AdminPages.css and StaffShell.css to ensure shared components and shell styles are available within the authenticated portal.

Theme switching:
- Dark mode is applied via an attribute selector on the html element (html[data-theme="dark"]).
- Each stylesheet includes targeted overrides to ensure contrast and readability in dark mode.

Responsive behavior:
- Mobile-first grids and flex layouts adapt via media queries.
- Chat switches to a single-pane view on narrow screens; sidebar collapses on smaller widths.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant RootLayout as "Root Layout"
participant Bootstrap as "Bootstrap CSS"
participant ShellCSS as "StaffShell.css"
participant ShellJSX as "StaffShell.jsx"
participant AP as "AdminPages.css"
Browser->>RootLayout : Load app/layout.jsx
RootLayout->>Bootstrap : Import bootstrap.min.css
RootLayout->>ShellCSS : Import StaffShell.css
RootLayout-->>Browser : Render HTML
Browser->>ShellJSX : Mount StaffShell
ShellJSX->>AP : Import AdminPages.css
ShellJSX-->>Browser : Render portal shell + children
```

**Diagram sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

**Section sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

## Detailed Component Analysis

### AdminPages.css — Shared Design System
- Purpose: Provides reusable UI primitives for admin-like pages (forms, tables, cards, modals, badges, pills, buttons).
- Key patterns:
  - Page shell and header with title icons and subtitle.
  - Pill badges for status/context.
  - Button variants (primary, soft, ghost) with consistent sizing and transitions.
  - Card containers with gradient heads and subtle shadows.
  - Form grids and fields with focus states and accessible placeholders.
  - Toolbar with search and filters.
  - Tables with gradient headers and hover rows.
  - Stat boxes for metrics.
  - Modals with themed heads and footers.
  - Dark mode overrides for backgrounds, borders, and text.

```mermaid
flowchart TD
Start(["Page Render"]) --> Header["ap-head / ap-title"]
Header --> Actions["ap-actions / ap-btn variants"]
Actions --> Cards["ap-card / ap-card-head / ap-card-body"]
Cards --> Forms["ap-form-grid / ap-field / ap-input"]
Forms --> Toolbar["ap-toolbar / ap-search"]
Toolbar --> Tables["ap-tablewrap / ap-table"]
Tables --> Badges["ap-badge variants"]
Badges --> Stats["ap-stats / ap-stat"]
Stats --> Modals["ap-modal-content / head/body/foot"]
Modals --> End(["Consistent UI"])
```

**Diagram sources**
- [AdminPages.css:10-190](file://src/styles/AdminPages.css#L10-L190)
- [AdminPages.css:251-373](file://src/styles/AdminPages.css#L251-L373)
- [AdminPages.css:374-464](file://src/styles/AdminPages.css#L374-L464)
- [AdminPages.css:466-556](file://src/styles/AdminPages.css#L466-L556)
- [AdminPages.css:589-703](file://src/styles/AdminPages.css#L589-L703)

**Section sources**
- [AdminPages.css:10-190](file://src/styles/AdminPages.css#L10-L190)
- [AdminPages.css:251-373](file://src/styles/AdminPages.css#L251-L373)
- [AdminPages.css:374-464](file://src/styles/AdminPages.css#L374-L464)
- [AdminPages.css:466-556](file://src/styles/AdminPages.css#L466-L556)
- [AdminPages.css:589-703](file://src/styles/AdminPages.css#L589-L703)

### StaffShell.css — Portal Chrome and Navigation
- Purpose: Styles the login screen, boot/guard screens, sidebar navigation, topbar, and main content area.
- Key patterns:
  - Gradient background for login card and brand area.
  - Collapsible sidebar with active state highlighting.
  - Sticky topbar with user info and actions.
  - Responsive collapse on small screens.
  - Dark mode parity for shell surfaces.

```mermaid
classDiagram
class StaffShellStyles {
+LoginCard
+BootScreen
+Sidebar
+Topbar
+ContentArea
+DarkModeOverrides
}
```

**Diagram sources**
- [StaffShell.css:24-138](file://src/styles/StaffShell.css#L24-L138)
- [StaffShell.css:134-252](file://src/styles/StaffShell.css#L134-L252)
- [StaffShell.css:254-269](file://src/styles/StaffShell.css#L254-L269)

**Section sources**
- [StaffShell.css:24-138](file://src/styles/StaffShell.css#L24-L138)
- [StaffShell.css:134-252](file://src/styles/StaffShell.css#L134-L252)
- [StaffShell.css:254-269](file://src/styles/StaffShell.css#L254-L269)

### Attendance.css — Attendance Dashboard
- Purpose: Styles the attendance page with header pills, tabs, stat chips, two-column grid, tables, and QR reader viewport.
- Key patterns:
  - Pill-style tab switcher with active state.
  - Stat chips with tone helpers for visual distinction.
  - Theme-aware form controls scoped to .attnd-page.
  - Responsive grid and table behaviors.
  - Dark mode overrides for tones and badges.

```mermaid
flowchart TD
A["attnd-head / attnd-pills"] --> B["attnd-tabs / attnd-tab.active"]
B --> C["attnd-stats / attnd-stat"]
C --> D["attnd-grid2"]
D --> E["attnd-tablewrap / attnd-table"]
E --> F["attnd-empty / attnd-badge"]
```

**Diagram sources**
- [Attendance.css:9-105](file://src/styles/Attendance.css#L9-L105)
- [Attendance.css:107-157](file://src/styles/Attendance.css#L107-L157)
- [Attendance.css:159-259](file://src/styles/Attendance.css#L159-L259)
- [Attendance.css:295-377](file://src/styles/Attendance.css#L295-L377)

**Section sources**
- [Attendance.css:9-105](file://src/styles/Attendance.css#L9-L105)
- [Attendance.css:107-157](file://src/styles/Attendance.css#L107-L157)
- [Attendance.css:159-259](file://src/styles/Attendance.css#L159-L259)
- [Attendance.css:295-377](file://src/styles/Attendance.css#L295-L377)

### CbtQuestions.css — CBT Questions Management
- Purpose: Styles the CBT questions page including templates, filters, card grid, modal editor, and choice entry UI.
- Key patterns:
  - Template selection row with styled selects.
  - Filters toolbar with search input and scoped form controls.
  - Card grid with cover images, type chips, archive badges.
  - Modal with gradient head, form labels, and focus states.
  - Choice entry UI with distinct manual/upload options.
  - Dark mode overrides to beat Bootstrap defaults.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "CBT Questions Page"
participant Modal as "Modal Editor"
User->>Page : Select template
Page->>Modal : Open add/edit modal
Modal->>Modal : Configure questions/options
Modal-->>Page : Save changes
Page-->>User : Updated card grid
```

**Diagram sources**
- [CbtQuestions.css:75-117](file://src/styles/CbtQuestions.css#L75-L117)
- [CbtQuestions.css:204-249](file://src/styles/CbtQuestions.css#L204-L249)
- [CbtQuestions.css:275-415](file://src/styles/CbtQuestions.css#L275-L415)
- [CbtQuestions.css:448-582](file://src/styles/CbtQuestions.css#L448-L582)
- [CbtQuestions.css:602-638](file://src/styles/CbtQuestions.css#L602-L638)

**Section sources**
- [CbtQuestions.css:75-117](file://src/styles/CbtQuestions.css#L75-L117)
- [CbtQuestions.css:204-249](file://src/styles/CbtQuestions.css#L204-L249)
- [CbtQuestions.css:275-415](file://src/styles/CbtQuestions.css#L275-L415)
- [CbtQuestions.css:448-582](file://src/styles/CbtQuestions.css#L448-L582)
- [CbtQuestions.css:602-638](file://src/styles/CbtQuestions.css#L602-L638)

### Chat.css — Messaging Interface
- Purpose: Styles the parent-school messaging interface with conversation list, thread view, composer, attachments, and contact picker modal.
- Key patterns:
  - Two-pane layout with sidebar and main thread.
  - Message bubbles with own/received states and action overlays.
  - Composer with reply bar, attachment chip, and send button.
  - Contact picker modal with list items.
  - Responsive single-pane behavior on narrow screens.
  - Dark mode overrides for surfaces and text.

```mermaid
flowchart TD
S["chat-shell"] --> L["chat-sidebar / chat-convlist"]
S --> M["chat-main / chat-thread-head"]
M --> T["chat-scroll / chat-row / chat-bubble"]
T --> A["chat-actions / chat-attach"]
S --> C["chat-composer / chat-replybar / chat-send"]
S --> P["chat-modal-overlay / chat-modal"]
```

**Diagram sources**
- [Chat.css:7-136](file://src/styles/Chat.css#L7-L136)
- [Chat.css:138-153](file://src/styles/Chat.css#L138-L153)
- [Chat.css:155-176](file://src/styles/Chat.css#L155-L176)

**Section sources**
- [Chat.css:7-136](file://src/styles/Chat.css#L7-L136)
- [Chat.css:138-153](file://src/styles/Chat.css#L138-L153)
- [Chat.css:155-176](file://src/styles/Chat.css#L155-L176)

### Result.css — Results Dashboard
- Purpose: Styles the results page with session toolbar, segmented control, progress area, score table, remarks, evaluation, and preview.
- Key patterns:
  - Session toolbar with responsive grid and form inputs.
  - Segmented purpose control with active state.
  - Progress grid combining chart box and student list.
  - Score table with gradient header and inline controls.
  - Remarks and evaluation sections with hints and lists.
  - Preview component for report rendering.
  - Dark mode overrides for surfaces, inputs, badges, and highlights.

```mermaid
flowchart TD
R["res-page / res-head"] --> ST["res-session / res-field / res-input"]
ST --> SEG["res-seg / res-seg-btn.active"]
SEG --> PR["res-progress / res-chartbox / res-stulist"]
PR --> TAB["res-tablecard / res-table"]
TAB --> RM["res-remark / res-auto-remark"]
RM --> EV["res-eval / res-rate-grid"]
EV --> PV["res-pv preview"]
```

**Diagram sources**
- [Result.css:7-103](file://src/styles/Result.css#L7-L103)
- [Result.css:105-185](file://src/styles/Result.css#L105-L185)
- [Result.css:256-344](file://src/styles/Result.css#L256-L344)
- [Result.css:419-492](file://src/styles/Result.css#L419-L492)
- [Result.css:494-680](file://src/styles/Result.css#L494-L680)
- [Result.css:682-762](file://src/styles/Result.css#L682-L762)
- [Result.css:764-800](file://src/styles/Result.css#L764-L800)

**Section sources**
- [Result.css:7-103](file://src/styles/Result.css#L7-L103)
- [Result.css:105-185](file://src/styles/Result.css#L105-L185)
- [Result.css:256-344](file://src/styles/Result.css#L256-L344)
- [Result.css:419-492](file://src/styles/Result.css#L419-L492)
- [Result.css:494-680](file://src/styles/Result.css#L494-L680)
- [Result.css:682-762](file://src/styles/Result.css#L682-L762)
- [Result.css:764-800](file://src/styles/Result.css#L764-L800)

### LessonPlanDoc.css — Print Template and Editor
- Purpose: Provides a professional A4 print template for lesson plans with editor helpers and a full-screen preview/print overlay.
- Key patterns:
  - Fixed A4 dimensions and print-safe typography/colors.
  - Structured sections for school info, lesson steps, and sign-off.
  - Editor grid for step rows with labeled columns.
  - Overlay for preview and print with visibility toggles.
  - Print media rules to isolate the sheet and repeat headers across pages.

```mermaid
flowchart TD
D["lp-doc (A4)"] --> H["lp-head / lp-logo / lp-school"]
H --> G["lp-grid / lp-k / lp-v"]
G --> S["lp-section-title"]
S --> T["lp-steps / lp-step-name / lp-step-time"]
T --> Sig["lp-sign / lp-sign-label / lp-sign-line"]
D --> O["lp-overlay / lp-overlay-bar / lp-overlay-scroll"]
O --> P["@media print rules"]
```

**Diagram sources**
- [LessonPlanDoc.css:7-128](file://src/styles/LessonPlanDoc.css#L7-L128)
- [LessonPlanDoc.css:129-180](file://src/styles/LessonPlanDoc.css#L129-L180)
- [LessonPlanDoc.css:182-213](file://src/styles/LessonPlanDoc.css#L182-L213)

**Section sources**
- [LessonPlanDoc.css:7-128](file://src/styles/LessonPlanDoc.css#L7-L128)
- [LessonPlanDoc.css:129-180](file://src/styles/LessonPlanDoc.css#L129-L180)
- [LessonPlanDoc.css:182-213](file://src/styles/LessonPlanDoc.css#L182-L213)

## Dependency Analysis
- Global dependencies:
  - Bootstrap CSS is loaded once at the root layout to provide base form controls and utilities.
  - React Toastify CSS is included globally for notifications.
- Local dependencies:
  - StaffShell.jsx imports AdminPages.css and StaffShell.css to ensure shared components and shell styles are available within the authenticated portal.
  - Feature pages rely on their respective CSS files for specialized UI.

```mermaid
graph LR
Bootstrap["bootstrap.min.css"] --> Root["app/layout.jsx"]
Toastify["ReactToastify.css"] --> Root
Root --> ShellCSS["src/styles/StaffShell.css"]
ShellJSX["src/components/StaffShell.jsx"] --> AP["src/styles/AdminPages.css"]
ShellJSX --> ShellCSS
Features["Feature Pages"] --> AP
Features --> Attendance["Attendance.css"]
Features --> CBTQ["CbtQuestions.css"]
Features --> Chat["Chat.css"]
Features --> Result["Result.css"]
Features --> LP["LessonPlanDoc.css"]
```

**Diagram sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

**Section sources**
- [layout.jsx:1-4](file://app/layout.jsx#L1-L4)
- [StaffShell.jsx:31-32](file://src/components/StaffShell.jsx#L31-L32)

## Performance Considerations
- Minimize CSS duplication by reusing AdminPages.css primitives instead of reinventing components per page.
- Scope feature styles to avoid global leakage; keep selectors specific to page classes (e.g., .attnd-page, .cbtq-page).
- Prefer CSS variables for repeated values (colors, borders, backgrounds) to reduce redundancy and simplify theme overrides.
- Use media queries efficiently to adjust layouts without duplicating entire blocks.
- Avoid excessive !important usage; only apply when necessary to override third-party styles (e.g., dark mode overrides for Bootstrap).
- Keep print styles minimal and scoped to the print template to reduce payload during normal browsing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Dark mode not applying:
  - Ensure the html element has data-theme="dark" set by your theme controller.
  - Verify that dark mode overrides are present in each stylesheet targeting the affected elements.
- Bootstrap overriding custom styles:
  - Increase specificity by scoping selectors under page classes or use targeted overrides with !important only where required.
- Form controls look incorrect in dark mode:
  - Check scoped overrides for form-control/form-select inside feature containers (e.g., .attnd-page, .cbtq-modal-body).
- Print output missing content:
  - Confirm #lp-print container exists and print media rules are active; ensure no overlay interferes with visibility.

**Section sources**
- [AdminPages.css:725-812](file://src/styles/AdminPages.css#L725-L812)
- [Attendance.css:311-377](file://src/styles/Attendance.css#L311-L377)
- [CbtQuestions.css:646-705](file://src/styles/CbtQuestions.css#L646-L705)
- [Chat.css:155-176](file://src/styles/Chat.css#L155-L176)
- [Result.css:822-903](file://src/styles/Result.css#L822-L903)
- [LessonPlanDoc.css:182-213](file://src/styles/LessonPlanDoc.css#L182-L213)

## Conclusion
The styling system combines a shared design system (AdminPages.css) with feature-specific stylesheets and a robust shell (StaffShell.css), all layered over Bootstrap. Consistent use of CSS variables, scoped selectors, and dark mode overrides ensures a cohesive, accessible, and responsive experience across devices. The modular organization supports maintainability and scalability while enabling rapid feature development with predictable UI patterns.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Adding New Styles — Best Practices
- Create a new file under src/styles/ if the feature is large enough; otherwise extend existing relevant sheets.
- Use descriptive class names prefixed by feature (e.g., .attnd-, .cbtq-, .res-) to avoid collisions.
- Reuse AdminPages.css primitives for common UI (buttons, cards, forms, tables, modals).
- Apply CSS variables for colors and borders to support theming.
- Add dark mode overrides at the bottom of the file using html[data-theme="dark"].
- Keep responsive adjustments in media queries near related blocks.

**Section sources**
- [AdminPages.css:10-190](file://src/styles/AdminPages.css#L10-L190)
- [AdminPages.css:251-373](file://src/styles/AdminPages.css#L251-L373)
- [AdminPages.css:589-703](file://src/styles/AdminPages.css#L589-L703)

### Cross-Browser Compatibility
- Use standard CSS properties and avoid vendor prefixes unless necessary.
- Test select dropdowns and custom arrows across browsers; ensure fallbacks exist.
- Validate print styles in major browsers; confirm @page and visibility rules work as expected.

[No sources needed since this section provides general guidance]

### Accessibility Considerations
- Maintain sufficient color contrast in both light and dark modes.
- Provide visible focus indicators for interactive elements (inputs, buttons).
- Use semantic HTML and associate labels with inputs.
- Ensure keyboard navigation works for modals, tabs, and menus.

[No sources needed since this section provides general guidance]

### Mobile-First Patterns Used
- Flexbox and Grid with auto-fit/minmax for responsive layouts.
- Media queries to stack columns and hide non-essential elements on small screens.
- Single-pane chat view on narrow widths with back navigation.
- Collapsible sidebar to maximize content area on mobile.

**Section sources**
- [Attendance.css:208-214](file://src/styles/Attendance.css#L208-L214)
- [Chat.css:168-176](file://src/styles/Chat.css#L168-L176)
- [StaffShell.css:246-252](file://src/styles/StaffShell.css#L246-L252)