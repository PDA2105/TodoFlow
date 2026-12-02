# Phong Cách TypeScript/React & Quy Tắc Viết Code (`coding_style.md`)

- **Strict TypeScript:** Bật `strict: true`, cấm `any` (dùng `unknown` + `Zod`). Dùng `crypto.randomUUID()` cho mọi ID.
- **Domain Interfaces (`src/domain/`):**
  - `TodoItem`: `id`, `parentId`, `title`, `note`, `status`, `order`, `tag`, `deadline`, `attachmentIds`, `source`, `createdAt`, `updatedAt`, `isDeleted`, `syncStatus`.
  - `ITodoRepository`: `getAllActive()`, `upsert()`, `bulkUpsert()`, `softDeleteCascade()`, `restoreCascade()`, `syncWithRemote?()`.
  - `IAiAssistantService`: `breakdownTask()`, `extractTasksFromImage?()`.
- **Hiệu năng React:** Component `< 200` dòng; bọc row bằng `React.memo`; dùng 1 `setInterval` duy nhất (`useGlobalTicker`); dùng `AbortController` cho request LLM.
- **Kế hoạch kiểm thử:**
  1. **Vitest Unit Test:** `calcProgress`, `detectCycle`, `softDeleteCascade`, `filterTodos`, `Zod` schemas & Unicode NFC.
  2. **Interaction Test:** Chuyển 3 chế độ xem, Human-in-the-Loop AI Preview, thông báo lỗi Import sai schema.
  3. **Edge & Chrome Side-Loading:** Tốc độ mở New Tab (<100ms), kéo thả 3 chế độ, dán ảnh `Ctrl+V` qua reload `F5`, `chrome.alarms` background notification, và `optional_host_permissions`.
