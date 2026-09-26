---
kind: error_handling
name: Error Handling in JMI School Staff Portal
category: error_handling
scope:
    - '**'
source_files:
    - src/utils/chatApi.js
    - src/components/Chat.jsx
    - src/components/StaffLogin.jsx
    - src/api/auditLog.js
    - src/utils/scope.js
    - src/utils/lessonPlanApi.js
---

## Approach

The JMI School Staff Portal is a Next.js App Router / React client application with no dedicated error-handling framework. Errors are handled inline using JavaScript `try/catch` blocks and `.catch()` handlers, with user-facing feedback delivered through `react-toastify` (`toast.error`, `toast.success`) and developer diagnostics via `console.error` / `console.warn`. There is no centralized error type system, no custom error classes, no global error boundary, and no middleware-level error interceptor.

## Key Files and Patterns

### Data-layer: `src/utils/chatApi.js`
- Supabase calls return `{ data, error }`; the convention is to `throw error` when an error is present (see `listConversations`, `getMessages`, `sendMessage`, `editMessage`, `deleteMessage`, `uploadAttachment`).
- Validation errors are thrown as plain `new Error(...)` — e.g. file size exceeding `MAX_ATTACHMENT_BYTES` (2 MB) at line 118.
- Non-fatal fallbacks swallow errors silently: `findClassTeachers` tries two tables and catches both branches with `catch (_) {/* ignore */}` so that missing/empty tables do not break contact discovery.
- A race-condition workaround re-fetches on insert conflict before throwing (lines 46–52).

### UI layer: `src/components/Chat.jsx`
- Every async user action wraps its call in `try/catch` and surfaces the message via `toast.error(e.message || "...fallback")`, providing a human-readable fallback for every operation (open chat, load contacts, send, edit, delete, copy, upload).
- Background polling uses `.catch(() => alive && setLoadingMsgs(false))` and empty `catch (_)` blocks to keep the UI responsive even when messages fail to load.
- Loading states are reset in `finally` or after catch to avoid stuck spinners.

### Authentication: `src/components/StaffLogin.jsx`
- `supabase.auth.signInWithPassword` and `resetPasswordForEmail` errors are checked explicitly (`if (error) throw error;`) then caught and shown via `toast.error(err.message || "Invalid email or password")` / `"Could not send reset link"`.
- A `busy` state is toggled in `finally` blocks to disable buttons during network requests.

### Audit logging: `src/api/auditLog.js`
- The file header documents the invariant: **"NEVER throws into user flows: audit failures must not break the app."**
- `logAction` is fire-and-forget: it returns immediately, attaches `.then/.catch` chains that log via `console.warn('[audit] ...')`, and wraps everything in `try/catch` plus a top-level `catch` — audit failures are intentionally swallowed.

### Other utilities
- `src/utils/scope.js`: optional feature flags read from Supabase; all DB reads are wrapped in `try/catch (_) {/* optional */}` so missing tables default to general mode.
- `src/utils/lessonPlanApi.js`: JSON parsing falls back to `[]` on parse failure (`catch (_) { steps = []; }`).
- `src/api/emailNotificationService.js`: contains commented-out try/catch blocks alongside active code, indicating an earlier attempt at structured error handling that was not retained.

## Architecture and Conventions

1. **Layered responsibility**: API/utility functions propagate raw Supabase errors upward by throwing them; components decide how to present them (toast vs. console). This keeps data layers pure and presentation concerns local.
2. **Toast-first user feedback**: User-visible errors go through `react-toastify`'s `toast.error(...)`, never `alert()` or page reloads.
3. **Console for non-user paths**: Background operations (polling, audit logs, optional features) use `console.error` / `console.warn` rather than surfacing to the user.
4. **Graceful degradation**: Optional/auxiliary features (contact discovery, scope resolution, audit logging, email notifications) swallow errors so core functionality remains available even when those services fail.
5. **No custom error types**: All thrown values are either the raw Supabase error objects or plain `new Error(message)` strings.
6. **No global error boundary or middleware**: Error handling is localized per component/action; there is no repository-wide error boundary, error context provider, or route-level error handler.
7. **Supabase error shape**: Consumers consistently destructure `{ data, error }` and treat `error !== null` as a failure path, propagating it up the stack.