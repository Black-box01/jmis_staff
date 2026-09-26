---
kind: frontend_style
name: Staff Portal CSS Design System (Bootstrap + Custom Green-Gradient Theme)
category: frontend_style
scope:
    - '**'
source_files:
    - src/styles/AdminPages.css
    - src/styles/StaffShell.css
    - src/components/StaffShell.jsx
    - src/components/StaffLogin.jsx
    - app/layout.jsx
    - src/styles/Attendance.css
    - src/styles/CbtQuestions.css
    - src/styles/Chat.css
    - src/styles/LessonPlanDoc.css
    - src/styles/Result.css
---

## Approach
The portal is a Next.js App Router application that combines **Bootstrap 5** (imported globally in `app/layout.jsx`) with a substantial set of **custom CSS files** under `src/styles/`. There is no Tailwind, CSS-in-JS, or component library styling system — styling is done via plain CSS classes imported directly into components. The visual identity is built around a green gradient palette (`#1e5128` → `#4e9f38`) and a shared design vocabulary defined in `AdminPages.css`, which is reused across both admin-facing and staff-facing pages.

## Key Files
- `src/styles/AdminPages.css` — the central design-system stylesheet defining page shells (`.ap-page`, `.ap-title`, `.ap-card`, `.ap-btn`, `.ap-input`, `.ap-table`, `.ap-badge`, `.ap-modal-*`), form grids, toolbars, stat boxes, empty/loading states, and full dark-mode overrides via `html[data-theme="dark"]` selectors.
- `src/styles/StaffShell.css` — defines the staff portal chrome: login card (`.staff-login-*`), collapsible sidebar shell (`.staff-shell`, `.staff-side`, `.staff-navitem`, `.staff-topbar`, `.staff-content`), boot screen, password toggle, and small shared utilities (`.pad`, `.stat-big`, `.class-card`).
- `src/components/StaffShell.jsx` — imports both `AdminPages.css` and `StaffShell.css`; renders the authenticated layout, navigation, and auth guard screens using the class names above.
- `src/components/StaffLogin.jsx` — imports `AdminPages.css` and `StaffShell.css` to style the login card.
- Per-feature CSS modules (flat files): `Attendance.css`, `CbtQuestions.css`, `Chat.css`, `LessonPlanDoc.css`, `Result.css` — each scoped to a single feature/component.
- `app/layout.jsx` — global entry point that boots Bootstrap (`bootstrap/dist/css/bootstrap.min.css`) and React Toastify styles alongside the shell CSS.

## Architecture & Conventions
- **Global base layer**: Bootstrap provides grid, forms, modals, and utility classes; custom CSS layers on top by overriding or composing with `.ap-*` and `.staff-*` prefixes.
- **Design tokens**: Colors are expressed as CSS custom properties (`--text-primary`, `--text-secondary`, `--card-bg`, `--card-border`, `--muted`) and as local variables (`--staff-green`, `--staff-green-light`). All surfaces use these tokens so dark mode can be toggled by setting `data-theme="dark"` on `<html>`.
- **Naming conventions**:
  - `.ap-*` prefix for shared admin/page primitives (buttons, cards, tables, badges, pills, modals, forms).
  - `.staff-*` prefix for portal chrome (shell, sidebar, login, nav items).
  - Feature-specific CSS uses a flat file per feature (e.g. `CbtQuestions.css`, `Chat.css`) rather than CSS Modules or BEM.
- **Dark mode**: Achieved entirely through `html[data-theme="dark"]` descendant selectors that override colors, backgrounds, and borders for every major component family. No JS theme library is used.
- **Responsive strategy**: Handled via CSS `@media (max-width: ...)` blocks inside the same files (e.g., sidebar collapses at 800px in `StaffShell.css`, form grids collapse to single column at 900px in `AdminPages.css`). No responsive framework beyond Bootstrap's grid is relied upon.
- **Icons**: Visual icons come from `react-icons/ri` and are rendered inline in JSX; they are styled via the surrounding `.ap-title-ic`, `.ap-card-head .ic`, etc. containers rather than icon-specific CSS.
- **Toast notifications**: Styled via `react-toastify`'s own CSS, imported wherever toasts are used.

## Conventions & Constraints
- Every page component that needs the shared UI primitives must explicitly import `../styles/AdminPages.css` (observed in `StaffShell.jsx`, `StaffLogin.jsx`, and all `pages_components/*` files). This is an enforced convention — without the import, `.ap-*` classes have no styles.
- The staff shell always imports both `AdminPages.css` and `StaffShell.css` together, ensuring consistent chrome across all authenticated routes.
- Color usage is constrained to the defined green gradient (`#1e5128` / `#4e9f38`) plus semantic variants (blue, amber, red) provided as modifier classes (e.g., `.ap-btn.blue`, `.ap-pill.red`, `.ap-title-ic.amber`). New primary colors should follow this modifier pattern rather than introducing ad-hoc hex values.
- Dark mode must be implemented by adding rules under `html[data-theme="dark"]` targeting existing component selectors, not by creating separate dark-class variants.
- Responsive breakpoints are kept minimal and localized within the relevant stylesheet rather than centralized in a config file.