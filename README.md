# TodoFlow (v1.0.0)

**TodoFlow** là tiện ích mở rộng trình duyệt (Manifest V3) quản lý công việc theo mô hình **Local-First**, hợp nhất 3 chế độ xem (**Danh sách cây đa cấp**, **Bảng Kanban**, **Lịch trong tuần**) trên một nguồn dữ liệu IndexedDB duy nhất.

---

## Tính năng chính

- **3 chế độ xem dùng chung một nguồn dữ liệu:**
  - **Danh sách cây (Tree View):** Phân cấp cha–con không giới hạn độ sâu, tự động tính `%` tiến độ đệ quy và đồng bộ trạng thái cha–con, kéo thả sắp xếp kèm thuật toán chống vòng lặp.
  - **Bảng Kanban:** 3 cột cố định (`Cần làm`, `Đang làm`, `Hoàn thành`), kéo thả đổi trạng thái và vị trí, hiển thị nhãn task cha trên thẻ con.
  - **Lịch trong tuần:** Lưới 7 ngày (Thứ 2 – Chủ Nhật) theo giờ địa phương, kèm khay **Chưa có hạn chót** cho phép kéo thả vào ngày để gán nhanh `18:00`.
- **Quản lý chi tiết & Tệp đính kèm WebP:**
  - Chọn ngày/giờ hạn chót (`datetime-local`), tự động chuyển task `Cần làm` → `Đang làm` khi còn dưới 24 giờ.
  - Đính kèm ảnh bằng **Chọn ảnh từ máy** hoặc **`Ctrl + V`**, tự động nén sang `image/webp` (`Blob`) lưu trong IndexedDB và xem phóng to (Lightbox).
- **Bộ lọc thông minh & Thùng rác:**
  - 5 bộ lọc (`Tất cả`, `Hôm nay`, `Sắp hết hạn <24h`, `Quá hạn`, `Có tệp đính kèm`), tìm kiếm chuẩn Unicode `NFC` (`Ctrl + K`).
  - Xóa mềm dây chuyền kèm Undo Toast (5 giây) và hộp thoại **Công việc đã xóa** giữ nguyên cây cha–con (hỗ trợ **Hoàn tác**, **Hoàn tác tất cả**, **Xóa vĩnh viễn** / **Xóa vĩnh viễn tất cả** và dọn tệp đính kèm mồ côi).
- **Thông báo ngầm & Sao lưu:**
  - Service Worker dùng `chrome.alarms` nhắc việc quá hạn (gộp thông báo chống Notification Storm).
  - Xuất dữ liệu `.json` (`schemaVersion: 1`), báo cáo `.md` (Markdown) và nhập dữ liệu `.json` kiểm duyệt bằng **Zod**.
- **Tùy biến giao diện & Trợ lý AI (BYOK):**
  - 3 Theme Preset (`Tối mặc định`, `Đen sâu OLED`, `Sáng`), 6 màu nhấn (`Xanh dương`, `Xanh ngọc`, `Tím`, `Đỏ hồng`, `Hồng`, `Cam`) và khung cắt ảnh nền `16:9`.
  - Tích hợp tùy chọn **Trợ lý AI BYOK** (Google Gemini, OpenAI, DeepSeek) hỗ trợ prompt tùy chỉnh, kiểm duyệt Zod và duyệt trước khi áp dụng (Human-in-the-Loop).

---

## Tech Stack & Kiến trúc

- **Core:** React 19, TypeScript (`strict`), Vite 6, Tailwind CSS v4, `@crxjs/vite-plugin` (Manifest V3)
- **Lưu trữ & Xác thực:** Dexie.js (IndexedDB), `chrome.storage.local`, Zod v4
- **Kéo thả & Kiểm thử:** `@dnd-kit/core`, `@dnd-kit/sortable`, Vitest

```text
src/
├── features/        # Presentation: Sidebar, Header, Tree, Kanban, Calendar, Detail, Settings
├── components/      # Presentation: UI components dùng chung (DeadlineBadge, UndoToast)
├── hooks/           # Application: useTodos, useGlobalTicker
├── services/        # Application: backupService (Export/Import JSON & Markdown)
├── domain/          # Domain Core (Pure TS): entities, repositories, schemas, services, tree/
├── types/           # Kiểu dữ liệu dùng chung
├── constants/       # Từ điển tiếng Việt tập trung (i18n.ts)
└── infrastructure/  # persistence (Dexie), storage (WebP, settings), ai (BYOK), background (SW)
```

---

## Cài đặt & Phát triển

### Yêu cầu
- Node.js `>= 20` và npm

### Các lệnh chính
```bash
# Cài đặt thư viện
npm install

# Chạy toàn bộ unit test (Vitest)
npm test

# Kiểm tra TypeScript & build bản production ra dist/
npm run build

# Đóng gói dist/ thành file ZIP để nộp Store (release/todoflow-v1.0.0.zip)
npm run package
```

### Chạy thử trên trình duyệt (Side-loading)
1. Chạy `npm run build` để tạo thư mục `dist/`.
2. Mở `edge://extensions/` (Microsoft Edge) hoặc `chrome://extensions/` (Google Chrome).
3. Bật **Developer mode** → bấm **Load unpacked** → chọn thư mục `dist/`.
4. Bấm icon **TodoFlow** trên thanh công cụ trình duyệt (hoặc mở lại trình duyệt để tự mở 1 lần khi khởi động).

---

## Bảo mật & Tài liệu phát hành

- **Quyền hạn tối thiểu:** Chỉ sử dụng `storage`, `alarms`, `notifications` (`optional_host_permissions` chỉ xin khi người dùng tự bật AI).
- **Chính sách bảo mật:** Xem [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) hoặc [docs/privacy.html](docs/privacy.html).
- **Hướng dẫn nộp Store:** Xem [docs/STORE_SUBMISSION.md](docs/STORE_SUBMISSION.md).
