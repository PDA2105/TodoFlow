# Đặc Tả Tính Năng, Schema Dexie, Zod & i18n (`features.md`)

Tài liệu này là **Nguồn Sự Thật Duy Nhất (Single Source of Truth)** về hành vi nghiệp vụ, tiêu chí chấp nhận (Acceptance Criteria), cấu trúc cơ sở dữ liệu IndexedDB, định dạng Export/Import, từ điển giao diện tiếng Việt và xử lý trạng thái lỗi cho **TodoFlow v1.0.0**.

---

## 1. Đặc Tả 3 Chế Độ Xem & Quy Tắc Nghiệp Vụ Cốt Lõi

### 1.1. Danh Sách Cây (Tree View) & Quy Tắc Tính Tiến Độ (`calcProgress`)
* **Cấu trúc hiển thị:** Dựng cây phân cấp từ mảng phẳng `TodoItem[]` dựa trên `parentId` (`null` là task gốc), sắp xếp anh em cùng cấp theo `order` tăng dần.
* **Quy tắc tính tiến độ (`calcProgress(taskId, allActiveTodos)`):**
  * Chỉ tính trên các bản ghi đang hoạt động (`!item.isDeleted`). Các bản ghi đã xóa mềm (`isDeleted: true`) **bị loại bỏ hoàn toàn** khỏi cả tử số và mẫu số.
  * **Task lá (0 việc con hoạt động):** Không hiển thị thanh tiến độ `%`; trạng thái hoàn thành phụ thuộc trực tiếp vào `task.status === 'done'`.
  * **Task cha (>= 1 việc con hoạt động):** Tính đệ quy trên **toàn bộ cây con cháu (all active descendants)**: `Math.round((doneDescendants / totalActiveDescendants) * 100)`.
  * **Đồng bộ trạng thái cha - con:** Khi tất cả việc con chuyển sang `'done'`, tự động cập nhật `status = 'done'` cho task cha. Khi bỏ tích một việc con của task cha đang `'done'`, tự động chuyển task cha về `'in_progress'`.

### 1.2. Xóa Cascade & Dọn Dẹp Blob Mồ Côi (`softDeleteCascade`)
* **Khi người dùng bấm Xóa một Task:**
  1. Tìm toàn bộ danh sách ID con cháu đệ quy của task đó (`collectDescendantIds`).
  2. Trong **1 transaction IndexedDB duy nhất**, cập nhật `isDeleted = true` và `updatedAt = Date.now()` cho task cha cùng toàn bộ con cháu.
  3. **Dọn dẹp vĩnh viễn (`purgeOrphanAttachments`):** Khi dọn thùng rác / lưu trữ cũ (>30 ngày), quét `attachments` không còn tham chiếu trong bất kỳ `TodoItem.attachmentIds` nào và gọi `db.attachments.delete(id)`.

### 1.3. Bảng Kanban (Kanban Board)
* **3 Cột cố định:** `Cần làm` (`'todo'`), `Đang làm` (`'in_progress'`), `Hoàn thành` (`'done'`).
* Nếu thẻ là việc con (`parentId !== null`), hiển thị nhãn phụ nhỏ tên task cha (`↳ Tên task cha`).
* Kéo thả giữa các cột cập nhật `status`, `updatedAt` và `order = (prevOrder + nextOrder) / 2`.

### 1.4. Lịch Trong Tuần (Weekly Calendar)
* Lưới 7 cột từ **Thứ 2** đến **Chủ Nhật** theo múi giờ địa phương, kèm điều hướng `< Tuần trước | Tuần này | Tuần sau >`.
* Khu vực **"Chưa có hạn chót"** (`deadline === null`, `status !== 'done'`) cho phép kéo thả task vào ô ngày bất kỳ để gán nhanh `deadline` vào **`18:00` giờ địa phương** của ngày đó.

### 1.5. Định Nghĩa 5 Bộ Lọc Thông Minh (`!item.isDeleted`)
| Mã bộ lọc | Nhãn hiển thị | Điều kiện lọc chính xác (Predicate) | Bao gồm task đã xong? |
| :--- | :--- | :--- | :--- |
| `all` | Tất cả công việc | `!item.isDeleted` | Có |
| `today` | Hôm nay | `item.deadline !== null && isSameLocalDay(item.deadline, now)` | Có |
| `due_soon` | Sắp hết hạn (<24h) | `item.status !== 'done' && item.deadline !== null && item.deadline > now && (item.deadline - now) <= 86_400_000` | **Không** |
| `overdue` | Quá hạn | `item.status !== 'done' && item.deadline !== null && item.deadline <= now` | **Không** |
| `has_attachments` | Có tệp đính kèm | `item.attachmentIds.length > 0` | Có |

---

## 2. Schema Cơ Sở Dữ Liệu IndexedDB (`Dexie.js`)

```typescript
import Dexie, { type Table } from 'dexie';
import type { TodoItem } from '../../domain/entities/TodoItem';

export interface AttachmentRecord {
  id: string;          // crypto.randomUUID()
  todoId: string;
  mimeType: 'image/webp';
  sizeBytes: number;
  blob: Blob;
  createdAt: number;
}

export class TodoFlowDatabase extends Dexie {
  todos!: Table<TodoItem, string>;
  attachments!: Table<AttachmentRecord, string>;

  constructor() {
    super('TodoFlowDB');
    this.version(1).stores({
      todos: 'id, parentId, status, deadline, tag, order, updatedAt, isDeleted, syncStatus',
      attachments: 'id, todoId, createdAt',
    });
  }
}

export const db = new TodoFlowDatabase();
```

---

## 3. Schema Kiểm Duyệt Đầu Vào (`Zod`)

```typescript
import { z } from 'zod';

export const TodoItemSchema = z.object({
  id: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  title: z.string().min(1).max(500).transform((s) => s.normalize('NFC').trim()),
  note: z.string().max(10000).default('').transform((s) => s.normalize('NFC')),
  status: z.enum(['todo', 'in_progress', 'done']),
  order: z.number().finite(),
  tag: z.string().max(50).nullable().transform((s) => (s ? s.normalize('NFC').trim() : null)),
  deadline: z.number().int().nullable(),
  attachmentIds: z.array(z.string().uuid()).default([]),
  source: z.enum(['manual', 'ai_breakdown', 'ai_ocr']).default('manual'),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  isDeleted: z.boolean().default(false),
  syncStatus: z.enum(['local_only', 'pending', 'synced', 'conflict']).default('local_only'),
});

export const ExportBackupSchema = z.object({
  app: z.literal('TodoFlow'),
  schemaVersion: z.literal(1),
  exportedAt: z.number().int(),
  todos: z.array(TodoItemSchema),
});

export const AiBreakdownResponseSchema = z.object({
  subtasks: z.array(
    z.object({
      title: z.string().min(1).max(300).transform((s) => s.normalize('NFC').trim()),
      estimatedMinutes: z.number().int().positive().optional(),
      suggestedTag: z.string().max(50).optional(),
    })
  ).min(1).max(15),
});
```

---

## 4. Từ Điển Chuỗi Giao Diện Chuẩn (`src/constants/i18n.ts`)

```typescript
export const UI_TEXT = {
  appName: 'TodoFlow',
  appSubtitle: 'Tiện ích Tab mới',
  views: {
    groupTitle: 'CHẾ ĐỘ XEM',
    tree: 'Danh sách cây',
    kanban: 'Bảng Kanban',
    calendar: 'Lịch trong tuần',
  },
  filters: {
    groupTitle: 'BỘ LỌC THÔNG MINH',
    all: 'Tất cả công việc',
    today: 'Hôm nay',
    dueSoon: 'Sắp hết hạn (<24h)',
    overdue: 'Quá hạn',
    hasAttachments: 'Có tệp đính kèm',
  },
  categories: {
    groupTitle: 'DANH MỤC',
    work: 'Công việc',
    study: 'Học tập',
    personal: 'Cá nhân',
  },
  actions: {
    addTask: 'Thêm công việc mới',
    addSubtask: 'Thêm việc con mới',
    searchPlaceholder: 'Tìm kiếm công việc, nhãn, hạn chót... (Ctrl + K)',
    exportData: 'Xuất dữ liệu',
    importData: 'Nhập dữ liệu',
    settings: 'Cài đặt',
    deleteTask: 'Xóa công việc',
    undo: 'Hoàn tác',
    cancel: 'Hủy',
    save: 'Lưu thay đổi',
  },
  status: {
    todo: 'Cần làm',
    in_progress: 'Đang làm',
    done: 'Hoàn thành',
  },
  deadline: {
    label: 'Hạn chót',
    quick2Hours: '+2 giờ',
    quickEndOfDay: 'Cuối ngày',
    quickTomorrow: 'Ngày mai',
    quickWeekend: 'Cuối tuần',
    clearDeadline: 'Xóa hạn chót',
    overduePrefix: 'Trễ',
    remainingPrefix: 'Còn',
    unscheduledTitle: 'Chưa có hạn chót',
  },
  detailPanel: {
    title: 'Chi tiết công việc',
    subtasksTitle: 'Việc con',
    attachmentsTitle: 'Tệp đính kèm',
    pasteHint: 'Nhấn Ctrl + V để dán ảnh chụp màn hình',
    notesTitle: 'Ghi chú',
    notesPlaceholder: 'Nhập ghi chú chi tiết cho công việc...',
  },
  ai: {
    breakdownBtn: 'Chia nhỏ bằng AI',
    extractFromImageBtn: 'Tạo việc từ ảnh',
    previewTitle: 'Đề xuất từ Trợ lý AI (Chọn mục muốn thêm)',
    applyBtn: 'Áp dụng vào danh sách',
    generating: 'AI đang phân tích công việc...',
    privacyWarning: 'Nội dung công việc này sẽ được gửi tới nhà cung cấp AI bạn đã cấu hình. Không sử dụng với dữ liệu chứa mật khẩu hoặc mã OTP.',
  },
  emptyStates: {
    noTasksTitle: 'Chưa có công việc nào',
    noTasksDesc: 'Bấm "Thêm công việc mới" để bắt đầu sắp xếp ngày làm việc của bạn.',
    noFilterMatchTitle: 'Không tìm thấy công việc phù hợp',
    noFilterMatchDesc: 'Thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc khác.',
  },
  errors: {
    storageFull: 'Bộ nhớ trình duyệt đã đầy. Hãy xuất bản sao lưu JSON và dọn dẹp các tệp đính kèm cũ.',
    dbSaveFailed: 'Không thể lưu thay đổi vào cơ sở dữ liệu cục bộ. Vui lòng thử lại.',
    invalidImportFile: 'Tệp nhập vào không đúng định dạng TodoFlow JSON (phiên bản 1) hoặc bị hỏng.',
    cycleDetected: 'Không thể di chuyển công việc cha vào bên trong chính việc con của nó.',
    aiRequestFailed: 'Không thể kết nối tới dịch vụ AI. Kiểm tra lại API Key hoặc kết nối mạng.',
  },
} as const;
```
