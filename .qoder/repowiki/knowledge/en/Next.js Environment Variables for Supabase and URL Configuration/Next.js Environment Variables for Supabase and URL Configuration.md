---
kind: configuration_system
name: Next.js Environment Variables for Supabase and URL Configuration
category: configuration_system
scope:
    - '**'
source_files:
    - next.config.mjs
    - src/supabaseClient.js
    - src/components/StaffShell.jsx
---

## Approach

The application uses Next.js's built-in environment variable system exclusively — there is no custom config loader, no `.env` file committed to the repo, no YAML/TOML/JSON config files, and no feature-flag framework. All runtime configuration flows through `process.env` variables that are re-exported into the client bundle via `next.config.mjs`.

## Key Files

- `next.config.mjs` — central declaration of which env vars are exposed to the browser.
- `src/supabaseClient.js` — consumes Supabase credentials from env at module load time.
- `src/components/StaffShell.jsx` — conditionally renders a link using `NEXT_PUBLIC_WEBSITE_URL`.

## How It Works

1. **Env var exposure**: `next.config.mjs` maps four environment variables into the Next.js build-time `env` object:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ADMIN_URL`
   - `NEXT_PUBLIC_WEBSITE_URL`

   Only variables prefixed with `NEXT_PUBLIC_` become available in client-side code; server-only secrets (e.g. non-prefixed `SUPABASE_*`) are not re-exported here and therefore remain server-side only.

2. **Consumption pattern**:
   - `src/supabaseClient.js` reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` directly from `process.env` and passes them to `createClient()` when initializing the Supabase SDK.
   - `src/components/StaffShell.jsx` checks `process.env.NEXT_PUBLIC_WEBSITE_URL` truthiness before rendering an external link, so the link simply does not appear if the variable is unset.

3. **No local defaults or validation**: There is no `.env.example`, no schema validation, and no fallback values in code. If any of these variables is missing, Supabase initialization will fail at runtime and the website link will be omitted.

4. **No layered configuration**: The app has no concept of per-environment configs (dev/staging/prod), no secret rotation, no remote config service, and no feature flags. Deployment environments supply the variables externally (Vercel, Docker, etc.).

## Conventions Observed

- Client-facing URLs and keys use the `NEXT_PUBLIC_` prefix so they can be read in React components.
- Supabase credentials (`*_URL`, `*_ANON_KEY`) are treated as public client-side config rather than server-only secrets, following Supabase's client SDK model.
- Optional UI features gate themselves on the presence of a URL env var (see `StaffShell.jsx` line 229–230).
- No `.env*` files exist in the repository; environment setup is expected to be provided by the deployment platform.