# Project memory

## Product intent & audience

- Project runs on Next.js 16 (App ecosystem); primary goal this turn was making dev server preview and deployment work on this platform.

## Brand personality & voice

- Not yet established.

## Visual design & UX direction

- Not yet established.

## Decisions, constraints & rationale

- Platform constraint: runtime only provides WASM compiler bindings; Turbopack (Next.js 16 default for `next dev`) is unsupported and crashes the dev server.
- Fix: explicitly fall back to Webpack — `dev` script is `next dev --webpack`, `build` script is `next build --webpack` (package.json). Both verified working.
- Verified: dev server reaches Ready, homepage returns HTTP 200 with normal rendered content; test leftover processes and lock files cleaned up.
- Known caveat: Webpack vs Turbopack may differ in some CSS behaviors; per-page style fixes may be needed if anomalies appear.

## Open questions & assumptions

- Assume Webpack fallback remains necessary until the platform supports Turbopack bindings.
- Actual product purpose, audience, and design direction are still unknown.