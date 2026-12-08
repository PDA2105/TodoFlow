# HANDOFF.md — Session State (Keep <= 30 Lines)

## Completed
- [x] Stage 1–3: MV3 Vite/React/TS/Tailwind v4, Pure Domain (`TodoItem`, `treeUtils`, `filterUtils`, `calendarUtils`, `todoSchemas`), Dexie `v1` + `LocalDexieRepository` (soft/hard delete, orphan purge, WebP attachments), 3-column UI + Tree/Kanban/Calendar + `DetailPanel` (`datetime-local`, image upload/paste + lightbox, AI custom prompt + 503 retry), `DeletedTasksModal` (tree + restore/empty all), Theme Presets + 6 Accents + Background Cropper (`16:9`), Service Worker (`chrome.alarms` + Anti-Notification Storm).
- [x] Edge Startup Auto-Open Fix (`v1.0.2`): `startupTabManager.ts` + `serviceWorker.ts` (`runtime.getContexts` TAB detection + `openWindowIds` session tracking across `onStartup`/`windows.onCreated`/`onFocusChanged`/`tabs.onCreated`/`windows.onRemoved`) opens strictly 1 TodoFlow tab every time Edge opens from 0 windows without overriding `Ctrl+T` new tabs.
- [x] Security Audit & Stage 4: `npm audit` = 0 vulnerabilities, `sourcemap: false`, icons (`public/icons/icon16,48,128.png`), privacy docs, `release/todoflow-v1.0.2.zip`.

## Current DB & Manifest State
- **TodoFlowDatabase:** `v1` (`todos`, `attachments`), `on('populate')` seeds 1 parent + 2 child tasks.
- **manifest.json:** `v1.0.2` (Manifest V3, permissions strictly `["storage", "alarms", "notifications"]`, no `newtab` override).

## In Progress / Known Issues
- None. All stages complete (`npm test` 29/29 passed, `npm run build` + `npm run package` passed; `v1.0.0` currently In Review on Store).

## Next Immediate Step
- Verify `v1.0.2` loaded from `dist/` in `edge://extensions`; once `v1.0.0` finishes Store review, upload `release/todoflow-v1.0.2.zip` as an update on Microsoft Partner Center.
