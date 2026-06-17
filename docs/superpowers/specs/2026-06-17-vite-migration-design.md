# Vite Migration Design

**Date:** 2026-06-17
**Status:** Approved

## Goal

Migrate from Create React App (`react-scripts`) to Vite. CRA is unmaintained; Vite is the standard modern replacement. No functional changes to the app.

## Scope

- Replace `react-scripts` with `vite` + `@vitejs/plugin-react`
- Move and update `index.html`
- Decommission all `REACT_APP_*` env vars except GA (hardcode the rest)
- Update service worker cache name and asset path pattern
- Update Netlify build config

**Out of scope:** Jest → Vitest migration (test runner stays as-is for now).

## Changes

### 1. Dependencies

Remove `react-scripts`. Add as devDependencies:
- `vite`
- `@vitejs/plugin-react`

### 2. `vite.config.js` (new)

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: false },
})
```

Tailwind/PostCSS are already configured via `tailwind.config.js` and `postcss.config.js` — Vite picks these up automatically.

### 3. `index.html` (move to root)

Move `public/index.html` → `index.html` (project root). Vite serves `public/` assets at `/` automatically, so `%PUBLIC_URL%` prefixes are removed. Add entry point script before `</body>`:

```html
<script type="module" src="/src/index.js"></script>
```

### 4. `package.json` scripts

| Script | Before | After |
|---|---|---|
| `start` | `react-scripts start` | `vite` |
| `build` | `react-scripts build` | `vite build` |
| `build:netlify` | `CI=false npm run build` | `npm run build` |
| `test` | `react-scripts test` | `react-scripts test` (unchanged) |
| `preview` | — | `vite preview` (new) |

### 5. Env vars — decommission all except GA

All `REACT_APP_*` vars are removed. Values previously read from env are hardcoded directly in `appConfig.js`:

| Var | Action |
|---|---|
| `REACT_APP_SCHOOL_NAME` | Hardcode `'Greenfield Chennai International'` |
| `REACT_APP_ACADEMIC_YEAR` | Hardcode `'2026-2027'` |
| `REACT_APP_CONTACT_EMAIL` | Hardcode `'info@greenfieldchennai.com'` |
| `REACT_APP_ENABLE_EXPORT` | Hardcode `true` |
| `REACT_APP_ENABLE_SEARCH` | Hardcode `true` |
| `REACT_APP_PRIMARY_COLOR` | Remove (already in `tailwind.config.js`) |
| `REACT_APP_SECONDARY_COLOR` | Remove (already in `tailwind.config.js`) |
| `REACT_APP_GA_MEASUREMENT_ID` | Rename to `VITE_GA_MEASUREMENT_ID` |

`appConfig.js` reads GA via `import.meta.env.VITE_GA_MEASUREMENT_ID`.
`analytics.js` same change.

`.env` and `.env.example` updated to contain only `VITE_GA_MEASUREMENT_ID`.

**Post-deploy manual step:** Rename the Netlify dashboard env var from `REACT_APP_GA_MEASUREMENT_ID` to `VITE_GA_MEASUREMENT_ID`.

### 6. `netlify.toml`

- `publish = "build"` → `publish = "dist"`
- Remove `GENERATE_SOURCEMAP = "false"` (handled by `vite.config.js`)

### 7. `public/sw.js` — two changes

1. Bump cache name: `'school-cal-v1'` → `'school-cal-v2'`  
   Reason: forces existing users' browsers to evict old CRA-built assets (different filenames/paths).

2. Update asset path pattern in fetch handler:  
   `e.request.url.includes('/static/')` → `e.request.url.includes('/assets/')`  
   Reason: Vite outputs JS/CSS to `/assets/` instead of CRA's `/static/`.

## What Stays the Same

- All React source code (`src/`) — no changes
- Tailwind config
- PostCSS config
- Service worker logic (only cache name and one path string change)
- All Netlify redirects
- All public assets

## Verification

After migration, confirm:
1. `npm start` launches dev server and app loads
2. `npm run build` produces `dist/` with JS/CSS in `dist/assets/`
3. GA tracking fires (check Network tab for `gtag` requests)
4. Service worker registers successfully in DevTools > Application
