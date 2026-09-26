---
kind: logging_system
name: Logging System — Ad-hoc console.log Usage
category: logging_system
scope:
    - '**'
source_files:
    - src/api/emailNotificationService.js
    - src/api/auditLog.js
    - src/components/Chat.jsx
    - src/components/StaffShell.jsx
    - src/pages_components/CbtQuestions.jsx
---

## What system/approach is used

The repository has **no dedicated logging framework or centralized logger**. All output goes through the browser/Node `console` API (`console.log`, `console.warn`, `console.error`). There is no logger initialization file, no log-level configuration, no structured log object, and no sink/router. No third-party logging library (winston, pino, bunyan, loglevel, etc.) appears in `package.json`.

## Key files and packages

- `src/api/emailNotificationService.js` — contains the bulk of application logging: informational `console.log` lines prefixed with emoji markers (`📧`, `✅`, `📨`) for email send flow, plus `console.error` for failures and a `console.warn` when no recipients are configured.
- `src/api/auditLog.js` — uses `console.warn` with a `[audit]` prefix to surface audit-log write failures.
- `src/components/Chat.jsx` — bare `console.error(e)` in catch blocks.
- `src/components/StaffShell.jsx` — `console.error("Scope resolution failed:", err)`.
- `src/pages_components/CbtQuestions.jsx` — `console.warn` and several `console.error` calls around CBT question fetching.

## Architecture and conventions

Observed patterns (descriptive):

- **No central logger**: each module logs directly via `console.*` at the call site.
- **Human-readable prefixes**: messages use ad-hoc string prefixes such as `[audit]` and emoji markers (`📧`, `✅`, `📨`, `❌`, `⚠️`) to make console output visually distinguishable by feature area.
- **Error paths use `console.error`**, warnings use `console.warn`, and informational traces use `console.log`. This is an informal convention rather than an enforced rule.
- **Audit-related failures** are funneled through `src/api/auditLog.js`, which wraps Supabase writes and emits `console.warn` on failure; this is the closest thing to a single logging entry point, but it only handles audit-write errors, not general application logging.
- **No log levels, filtering, or sinks**: there is no environment-based level switching, no production/dev toggle, and no transport (file, HTTP, remote collector).

## Conventions and constraints

- **Convention observed**: error handling branches consistently use `console.error`; non-fatal issues use `console.warn`; diagnostic traces use `console.log`. This is purely stylistic and not enforced by lint rules or types.
- **No enforced constraint**: there is no ESLint rule, TypeScript config, or build step that mandates structured logging fields, log levels, or a specific logger API. The codebase freely mixes raw `console` calls throughout components, pages, and API utilities.
- **Audit logging is the only semi-centralized concern**: `src/api/auditLog.js` is the sole place where audit events are attempted to be persisted to Supabase, and its failure paths emit `console.warn('[audit] ...')`. Other modules do not import a shared logger.

In short, the project relies entirely on ad-hoc `console.*` calls with hand-written string prefixes; there is no logging framework, no structured schema, and no routing of log output.