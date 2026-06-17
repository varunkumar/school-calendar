# Version Display & iOS Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a build timestamp in the footer, display a "new version" banner when the service worker updates, and fix iOS push notifications which silently fail because `setTimeout` is killed by iOS when the PWA is backgrounded.

**Architecture:** Build timestamp is injected at compile time via Vite's `define` config and rendered in the existing footer. The update banner is a fixed component in `App.js` driven by the SW `controllerchange` event. The iOS notification fix removes all `setTimeout`-based scheduling in the service worker, routing every future notification through IndexedDB + `firePending`, then calling `firePending` on every fetch so it fires as soon as the user opens the app.

**Tech Stack:** Vite 5 (`define`), React 18, native Service Worker API, IndexedDB

## Global Constraints

- No new npm packages
- Do not commit per-task — one commit covers all changes at the end
- Keep `public/sw.js` as plain JS (not bundled)
- Tailwind utility classes for all UI styling

---

### Task 1: Inject build timestamp and show it in the footer

**Files:**
- Modify: `vite.config.js`
- Modify: `src/App.js` (footer section, lines 444–450)

**Interfaces:**
- Produces: global `__BUILD_TIME__` string constant (ISO 8601), readable anywhere in the React app

- [ ] **Step 1: Add `define` to `vite.config.js`**

Open `vite.config.js`. Add a `define` key so Vite replaces `__BUILD_TIME__` with the build timestamp at compile time. The full file should be:

```js
import { defineConfig, transformWithEsbuild } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null
        return transformWithEsbuild(code, id.replace(/\.js$/, '.jsx'), { loader: 'jsx', jsx: 'automatic' })
      },
    },
    react(),
  ],
  build: { sourcemap: false },
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  optimizeDeps: {
    esbuildOptions: { loader: { '.js': 'jsx' } },
  },
})
```

- [ ] **Step 2: Verify the define works**

```bash
npm run build 2>&1 | grep "built in"
```

Expected: `✓ built in` — build succeeds with no errors.

- [ ] **Step 3: Update the footer in `src/App.js`**

Find the footer block (around line 444). Replace it with:

```jsx
      {/* Footer */}
      <footer className="mt-12 border-t border-gray-200 dark:border-gray-700 py-4 text-center text-xs text-gray-400 dark:text-gray-500">
        Built with ♥ by{' '}
        <a href="https://twitter.com/varunkumar" target="_blank" rel="noopener noreferrer" className="hover:text-gray-600 transition-colors">@varunkumar</a>
        {' · '}
        <a href="https://instagram.com/varunkumar" target="_blank" rel="noopener noreferrer" className="hover:text-gray-600 transition-colors">Instagram</a>
        {' · '}
        <span title={new Date(__BUILD_TIME__).toLocaleString('en-IN')}>
          Updated {new Date(__BUILD_TIME__).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </footer>
```

- [ ] **Step 4: Suppress TypeScript/ESLint noise about `__BUILD_TIME__`**

At the top of `src/App.js`, after the last import, add a declaration comment so the linter doesn't flag the global:

```js
/* global __BUILD_TIME__ */
```

- [ ] **Step 5: Verify in dev**

```bash
npm start
```

Open http://localhost:3000. The footer should show "Updated 17 Jun 2026" (or today's date). Hovering should show the full datetime as a tooltip.

---

### Task 2: "App updated" banner on service worker update

**Files:**
- Create: `src/components/UpdateBanner.js`
- Modify: `src/App.js` (add state + useEffect + render banner)

**Interfaces:**
- Consumes: nothing from other tasks
- Produces: `<UpdateBanner onRefresh={fn} />` — fixed bottom banner, rendered when SW updates

- [ ] **Step 1: Create `src/components/UpdateBanner.js`**

```js
const UpdateBanner = ({ onRefresh }) => (
  <div className="fixed bottom-0 left-0 right-0 z-50 bg-primary-600 text-white text-sm py-3 px-4 flex items-center justify-between shadow-lg">
    <span>App updated — tap to get the latest version</span>
    <button
      onClick={onRefresh}
      className="ml-4 font-semibold underline underline-offset-2 whitespace-nowrap"
    >
      Refresh
    </button>
  </div>
);

export default UpdateBanner;
```

- [ ] **Step 2: Wire it into `src/App.js`**

Add the import near the top of `App.js` with the other component imports:

```js
import UpdateBanner from './components/UpdateBanner';
```

Inside the `App` function, add state and the SW listener. Place this after the existing `useState` declarations (around line 66):

```js
const [showUpdateBanner, setShowUpdateBanner] = useState(false);

useEffect(() => {
  if (!('serviceWorker' in navigator)) return;
  const handleControllerChange = () => setShowUpdateBanner(true);
  navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
  return () => navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
}, []);
```

- [ ] **Step 3: Render the banner**

Inside the App's `return`, just before the closing `</div>` of the root element (after the `</footer>` tag):

```jsx
      {showUpdateBanner && (
        <UpdateBanner onRefresh={() => window.location.reload()} />
      )}
```

- [ ] **Step 4: Verify**

Run the dev server (`npm start`). The banner won't appear during normal development (SW doesn't update on hot reload). To manually test, open DevTools → Application → Service Workers → click "Skip waiting" while a new SW is waiting. The banner should appear.

---

### Task 3: Fix iOS notifications — replace setTimeout with IndexedDB

**Files:**
- Modify: `public/sw.js`
- Modify: `src/components/NotificationSettings.js` (add iOS caveat note)

**Background — why iOS notifications fail silently:**

The SW currently uses `setTimeout` for notifications scheduled less than 24 hours away. On iOS, when the PWA screen is locked or backgrounded, the OS suspends the service worker process and `setTimeout` callbacks never fire. Notifications appear to be scheduled but never arrive.

The `firePending` function (already in `sw.js`) is the correct approach: it reads from IndexedDB and fires any overdue notifications. Currently it only runs on SW `activate`. The fix: store ALL future notifications in IndexedDB (removing the `setTimeout` path entirely), and call `firePending` on every `fetch` so it checks whenever the user opens the app.

**Interfaces:**
- Consumes: existing `saveNotif`, `getAllNotifs`, `deleteNotif`, `firePending` helpers already in `sw.js`
- Produces: no API changes — the `SCHEDULE` message format is unchanged

- [ ] **Step 1: Update the `message` handler in `public/sw.js`**

Find the `self.addEventListener('message', ...)` handler. Replace the entire handler body with:

```js
self.addEventListener('message', async (e) => {
  if (e.data?.type === 'SCHEDULE') {
    const { title, body, fireAt, tag } = e.data;
    const delay = fireAt - Date.now();
    if (delay <= 0) {
      await self.registration.showNotification(title, {
        body, icon: '/logo-school.png', tag, data: { url: '/' },
      });
    } else {
      // Store in IndexedDB for all future notifications.
      // Previously used setTimeout for delays < 24h, which iOS kills when backgrounded.
      await saveNotif({ tag, title, body, fireAt });
    }
  }

  if (e.data?.type === 'CLEAR_ALL') {
    const all = await getAllNotifs();
    for (const n of all) await deleteNotif(n.tag);
  }
});
```

- [ ] **Step 2: Call `firePending` on every fetch in `public/sw.js`**

Find the `self.addEventListener('fetch', ...)` handler. Add a `firePending` call at the very start of the handler, before the `if (e.request.method !== 'GET') return;` guard:

```js
self.addEventListener('fetch', (e) => {
  // Check for overdue notifications whenever the app makes any request.
  // This is the reliable trigger on iOS, where SW setTimeout is killed in the background.
  firePending().catch(() => {});

  // Only handle GET requests for same-origin or CDN assets
  if (e.request.method !== 'GET') return;

  // ... rest of the fetch handler unchanged
```

- [ ] **Step 3: Add an iOS caveat note in `src/components/NotificationSettings.js`**

Find the JSX `return` in `NotificationSettings`. Add a note after the permission/enable controls — just before the categories section. Locate the closing tag of the enable/permission block and add after it:

```jsx
        <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 leading-relaxed">
          On iPhone: notifications fire the next time you open the app after the scheduled time. For real-time alerts, keep the app in your home screen and open it daily.
        </p>
```

- [ ] **Step 4: Verify the SW change works on desktop**

```bash
npm run build && npm run preview
```

Open http://localhost:4173. Open DevTools → Application → Service Workers — confirm the new SW (with `school-cal-v2`) is active.

Open DevTools console and run:

```js
// Simulate scheduling a notification 3 seconds from now
navigator.serviceWorker.ready.then(reg => {
  reg.active.postMessage({
    type: 'SCHEDULE',
    tag: 'test-notif',
    title: 'Test notification',
    body: 'This should fire on next fetch',
    fireAt: Date.now() + 3000,
  });
  console.log('Scheduled for', new Date(Date.now() + 3000).toLocaleTimeString());
});
```

Wait 4 seconds, then trigger a fetch (navigate to any route or reload). A notification should appear. Confirm it fires without `setTimeout` by checking there's no SW `setTimeout` in the Sources panel.

---

### Task 4: Single commit for all changes

- [ ] **Step 1: Verify the full build is clean**

```bash
npm run build 2>&1 | tail -5
```

Expected: `✓ built in` with no errors.

- [ ] **Step 2: Check changed files**

```bash
git diff --stat
```

Expected files: `vite.config.js`, `src/App.js`, `src/components/UpdateBanner.js` (new), `src/components/NotificationSettings.js`, `public/sw.js`

- [ ] **Step 3: Commit**

```bash
git add vite.config.js src/App.js src/components/UpdateBanner.js src/components/NotificationSettings.js public/sw.js
git commit -m "Add build timestamp, update banner, and fix iOS notifications

- Inject __BUILD_TIME__ via Vite define; show date in footer tooltip
- UpdateBanner component fires on SW controllerchange event
- Fix iOS notifications: remove setTimeout scheduling, route all
  future notifications through IndexedDB + firePending on every fetch"
```
