---
name: dexie-sync-migration
description: Enforce Dexie.js IndexedDB schema versioning, Soft Delete Cascade, Blob WebP attachment storage, QuotaExceededError handling, and Zod-validated JSON/Markdown export-import.
---

# Dexie IndexedDB & Persistence Rules

- **Schema & Versioning:** Implement `TaskFlowDatabase` (`TaskFlowDB`) in `src/infrastructure/persistence/TaskFlowDatabase.ts` with `this.version(1).stores({ todos: 'id, parentId, status, deadline, tag, order, updatedAt, isDeleted, syncStatus', attachments: 'id, todoId, createdAt' })`. Never mutate `version(1)` after release; add `this.version(n).upgrade(...)`.
- **Onboarding Seed:** Use `db.on('populate')` to insert 1 welcome parent task and 2 child tasks on first install.
- **Binary Attachments:** Compress pasted images (`Ctrl+V`) via `<canvas>` to `image/webp` and store as `Blob` in `attachments` (never Base64 in `todos`).
- **Soft Delete Cascade & Purge:** `softDeleteCascade` must mark `isDeleted = true` and `updatedAt = Date.now()` for a parent and all recursive descendants in a single Dexie transaction. Provide `purgeOrphanAttachments()` to delete unreferenced `Blob` records during permanent cleanup.
- **Storage Limits & Backup:** Never store large lists or images in `chrome.storage.sync` (100KB/8KB limit). Catch `QuotaExceededError` on all DB writes and surface `UI_TEXT.errors.storageFull`.
- **Export / Import:** Export JSON with `{ app: "TaskFlow", schemaVersion: 1, exportedAt, todos }` and Markdown indented by 2 spaces. Validate all imported files via `ExportBackupSchema.safeParse()` (`Zod`) before writing to IndexedDB.
