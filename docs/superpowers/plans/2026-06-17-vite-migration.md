# Vite Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Create React App (`react-scripts`) with Vite, decommission all env vars except GA, and update the service worker for Vite's asset paths.

**Architecture:** Swap the build tooling only — all React source code is untouched. `index.html` moves to the project root (Vite's convention). Env vars are reduced to a single `VITE_GA_MEASUREMENT_ID`; all other config values are hardcoded directly in `appConfig.js`.

**Tech Stack:** Vite 5, @vitejs/plugin-react, React 18, Tailwind CSS, PostCSS

---

### Task 1: Install Vite and remove react-scripts

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install Vite and the React plugin**

```bash
npm install --save-dev vite @vitejs/plugin-react
```

Expected: both packages appear in `devDependencies` in `package.json`.

- [ ] **Step 2: Remove react-scripts**

```bash
npm uninstall react-scripts
```

Expected: `react-scripts` is gone from `package.json` and `node_modules/.bin/react-scripts` no longer exists.

- [ ] **Step 3: Update scripts in `package.json`**

Open `package.json` and replace the `scripts` block with:

```json
"scripts": {
  "start": "vite",
  "build": "vite build",
  "build:netlify": "npm run build",
  "preview": "vite preview",
  "test": "react-scripts test"
},
```

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: replace react-scripts with vite"
```

---

### Task 2: Create `vite.config.js`

**Files:**
- Create: `vite.config.js`

- [ ] **Step 1: Create the config file**

Create `vite.config.js` at the project root with this content:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: false },
})
```

Tailwind and PostCSS are already wired via `tailwind.config.js` and `postcss.config.js` — Vite picks them up automatically, no extra config needed.

- [ ] **Step 2: Commit**

```bash
git add vite.config.js
git commit -m "chore: add vite.config.js"
```

---

### Task 3: Move `index.html` to the project root

**Files:**
- Modify: `public/index.html` → move to `index.html` (root)

Vite expects `index.html` at the project root, not in `public/`. Vite serves everything in `public/` at `/` automatically, so `%PUBLIC_URL%` prefixes are no longer needed.

- [ ] **Step 1: Move the file**

```bash
mv public/index.html index.html
```

- [ ] **Step 2: Update the HTML**

Open `index.html` and make these two changes:

Replace:
```html
<link rel="icon" href="%PUBLIC_URL%/favicon.svg" type="image/svg+xml" />
```
With:
```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
```

Replace:
```html
<link rel="manifest" href="%PUBLIC_URL%/manifest.json" />
```
With:
```html
<link rel="manifest" href="/manifest.json" />
```

- [ ] **Step 3: Add the entry point script**

Add this line immediately before `</body>`:

```html
    <script type="module" src="/src/index.js"></script>
  </body>
```

The full final `index.html` should look like:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#2563eb" />
    <meta
      name="description"
      content="School Academic Calendar Portal - View academic events, holidays, and special assemblies for Greenfield Chennai International School"
    />
    <link rel="manifest" href="/manifest.json" />
    <title>Greenfield Chennai International School - Academic Calendar</title>
  </head>
  <body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
    <script type="module" src="/src/index.js"></script>
  </body>
</html>
```

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "chore: move index.html to root for vite"
```

---

### Task 4: Hardcode config values and remove env vars

**Files:**
- Modify: `src/config/appConfig.js`
- Modify: `src/utils/analytics.js`
- Modify: `.env`
- Modify: `.env.example`

- [ ] **Step 1: Rewrite `src/config/appConfig.js`**

Replace the entire file with:

```js
export const config = {
  school: {
    name: 'Greenfield Chennai International',
    academicYear: '2026-2027',
    contactEmail: 'info@greenfieldchennai.com',
  },

  features: {
    enableExport: true,
    enableSearch: true,
    enableAnalytics: !!import.meta.env.VITE_GA_MEASUREMENT_ID,
  },

  theme: {
    primaryColor: '#3b82f6',
    secondaryColor: '#10b981',
    colors: {
      academic: '#3b82f6',
      exam:     '#8b5cf6',
      activity: '#06b6d4',
      holiday:  '#ef4444',
      vacation: '#f59e0b',
      fee:      '#dc2626',
      ptm:      '#7c3aed',
    },
  },

  calendar: {
    defaultView: 'month',
    firstDayOfWeek: 1,
    timeFormat: '24h',
    dateFormat: 'DD/MM/YYYY',
  },

  analytics: {
    measurementId: import.meta.env.VITE_GA_MEASUREMENT_ID,
    trackPageViews: true,
    trackEvents: true,
    trackUserJourney: true,
  },

  export: {
    formats: ['ics', 'csv', 'pdf'],
    defaultFormat: 'ics',
    includeDescription: true,
    includeLocation: true,
  },
};

export default config;
```

- [ ] **Step 2: Update `src/utils/analytics.js`**

Find the line:
```js
process.env.REACT_APP_GA_MEASUREMENT_ID || 'G-XXXXXXXXXX';
```

Replace with:
```js
import.meta.env.VITE_GA_MEASUREMENT_ID || 'G-XXXXXXXXXX';
```

- [ ] **Step 3: Replace `.env`**

Replace the entire contents of `.env` with:

```
VITE_GA_MEASUREMENT_ID=G-3RQHP4LKF7
```

- [ ] **Step 4: Replace `.env.example`**

Replace the entire contents of `.env.example` with:

```
# Google Analytics — get your GA4 Measurement ID from https://analytics.google.com/
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

- [ ] **Step 5: Commit**

```bash
git add src/config/appConfig.js src/utils/analytics.js .env .env.example
git commit -m "chore: hardcode config values, reduce env vars to VITE_GA_MEASUREMENT_ID"
```

---

### Task 5: Update the service worker

**Files:**
- Modify: `public/sw.js`

- [ ] **Step 1: Bump the cache name**

Find:
```js
const CACHE_NAME = 'school-cal-v1';
```

Replace with:
```js
const CACHE_NAME = 'school-cal-v2';
```

This forces existing users' browsers to evict old CRA-built assets (which had different filenames under `/static/`).

- [ ] **Step 2: Update the asset path pattern**

Find in the `fetch` event handler:
```js
e.request.url.includes('/static/') ||
```

Replace with:
```js
e.request.url.includes('/assets/') ||
```

- [ ] **Step 3: Commit**

```bash
git add public/sw.js
git commit -m "chore: update service worker cache name and asset path for vite"
```

---

### Task 6: Update Netlify config

**Files:**
- Modify: `netlify.toml`

- [ ] **Step 1: Update `netlify.toml`**

Make two changes:

Change `publish = "build"` to `publish = "dist"` (Vite's default output directory).

Remove the `GENERATE_SOURCEMAP = "false"` line from `[build.environment]` (sourcemaps are now controlled by `vite.config.js`).

The updated `[build]` section should look like:

```toml
[build]
  publish = "dist"
  command = "CI=false npm run build"

[build.environment]
  NODE_VERSION = "20"
  NPM_VERSION = "10"
  CI = "false"
```

- [ ] **Step 2: Commit**

```bash
git add netlify.toml
git commit -m "chore: update netlify publish dir to dist for vite"
```

---

### Task 7: Verify the migration locally

- [ ] **Step 1: Start the dev server**

```bash
npm start
```

Expected: Vite prints something like:
```
  VITE v5.x.x  ready in Xms

  ➜  Local:   http://localhost:5173/
```
Open `http://localhost:5173` and confirm the app loads, events display, and the calendar renders.

- [ ] **Step 2: Verify GA env var is picked up**

Open browser DevTools > Console. Run:
```js
import.meta.env.VITE_GA_MEASUREMENT_ID
```
Expected: `'G-3RQHP4LKF7'`

- [ ] **Step 3: Run production build**

```bash
npm run build
```

Expected: `dist/` directory is created. Check that `dist/assets/` contains JS and CSS files.

- [ ] **Step 4: Verify service worker asset path**

Check `dist/assets/` exists and contains hashed JS/CSS files. Confirm the SW will match these with the updated `/assets/` pattern.

- [ ] **Step 5: Smoke-test the production build**

```bash
npm run preview
```

Open the printed URL (e.g. `http://localhost:4173`). Confirm the app loads correctly in production mode.

---

### Task 8: Post-deploy manual step (Netlify dashboard)

This task must be done **after the first successful Netlify deploy**.

- [ ] **Step 1: Rename the Netlify env var**

In the Netlify dashboard:
- Go to **Site Settings → Environment Variables**
- Delete `REACT_APP_GA_MEASUREMENT_ID`
- Add `VITE_GA_MEASUREMENT_ID` with the same value (`G-3RQHP4LKF7`)

- [ ] **Step 2: Trigger a redeploy**

In the Netlify dashboard, trigger a manual redeploy so the new env var name takes effect.

- [ ] **Step 3: Verify GA fires in production**

Open `https://calendar.adhiyan.in` in a browser, open DevTools > Network, filter by `gtag` or `google-analytics`. Confirm GA requests are sent.
