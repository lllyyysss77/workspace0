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

## Deployed site & asset policy (R9, 2026-12-06)

- Live site domain: **https://ttss-sjrc.zai-ai.site** (user-changed on ZCode site `2129503394818326528`; the old `qinghuabu-workbench-5i6m.zai-ai.site` is obsolete — always deploy/verify/document against the NEW domain).
- **HARD RULE (user mandate, non-negotiable)**: every page asset must be a LOCAL file under `public/` referenced by root path (e.g. `/canvas.png`). NEVER reference external image hosts/CDNs (`i.ibb.co` etc.). Enforced by `scripts/check-external-assets.py` — run `npm run check:assets`; it is also step 0 of `scripts/build-zcode-stage.sh`, which aborts the deploy on any violation.
- `public/row-player.html` loads stage assets via `STAGE_ASSET_SRC` root paths (`/canvas.png` + 4 sticker PNGs) with embedded base64 fallback for `file://` offline use. Do not revert these to CDN URLs.