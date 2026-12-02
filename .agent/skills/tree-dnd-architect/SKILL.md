---
name: tree-dnd-architect
description: Implement pure domain tree algorithms (calcProgress, detectCycle, buildTodoTree), smart filters, weekly calendar logic, Vietnamese NFC normalization, and @dnd-kit interactions.
---

# Domain Tree, Filters, Calendar & DnD Rules

- **Pure Domain (`src/domain/`):** Zero imports from `react`, `dexie`, `@dnd-kit`, `fetch`, or `chrome.*`. Use `crypto.randomUUID()` for all new IDs.
- **Cycle Detection:** Before reparenting task `A` under `B`, walk `parentId` upward from `B` to root; abort and show `UI_TEXT.errors.cycleDetected` if `A` is encountered.
- **Progress Calculation (`calcProgress`):** Exclude `isDeleted` items. Leaf tasks have no `%` bar (`status === 'done'`). Parent tasks compute `Math.round((doneDescendants / totalActiveDescendants) * 100)` across all recursive descendants. Auto-mark parent `'done'` when all children are `'done'`, and revert parent to `'in_progress'` if a child is unchecked.
- **Ordering:** Use fractional indexing `(prevOrder + nextOrder) / 2` when reordering in Tree View or Kanban columns.
- **5 Smart Filters (`!isDeleted`):** `all`, `today` (local day match, includes `done`), `due_soon` (`status !== 'done'`, `0 < deadline - now <= 86_400_000`), `overdue` (`status !== 'done'`, `deadline <= now`), `has_attachments` (`attachmentIds.length > 0`).
- **Weekly Calendar:** Render Mon–Sun in local timezone plus an `"Chưa có hạn chót"` (`deadline === null`, `status !== 'done'`) tray; dragging an unscheduled task onto a day column sets `deadline` to `18:00` local time.
- **Vietnamese & Global Ticker:** Normalize strings with `.normalize('NFC').trim()`; sort with `localeCompare(..., 'vi')`. Use ONE app-level `setInterval` (`useGlobalTicker`)—never per-row timers.
