# Hướng Dẫn Kiểm Thử & Nộp Duyệt Store (TodoFlow v1.0.0)

## 1. Thông tin niêm yết Store (Store Listing)
- **Tên tiện ích:** `TodoFlow - Quản lý công việc thông minh` *(không chứa từ khóa thương hiệu bị cấm)*.
- **Phiên bản:** `1.0.0`
- **Mô tả ngắn:** Quản lý công việc Local-First với Danh sách cây đa cấp, Bảng Kanban 3 cột và Lịch tuần 7 ngày ngay trên trình duyệt.
- **Privacy Policy URL (GitHub Pages):** Bật GitHub Pages từ thư mục `/docs` của repo và trỏ tới `https://<username>.github.io/<repo>/privacy.html`.

---

## 2. Hướng dẫn kiểm thử cho Đội ngũ Kiểm duyệt (Testing Instructions)
1. **Mở ứng dụng:** Bấm biểu tượng **TodoFlow** trên thanh công cụ trình duyệt (hoặc khởi động trình duyệt — tiện ích tự mở 1 lần khi khởi động).
2. **Tạo & quản lý công việc:**
   - Bấm **+ Thêm công việc mới** để mở bảng Chi tiết công việc bên phải, nhập tiêu đề, chọn danh mục, đặt hạn chót (`datetime-local`) và bấm **Lưu thay đổi**.
   - Chuyển đổi giữa 3 chế độ xem ở thanh bên trái: **Danh sách cây**, **Bảng Kanban**, **Lịch trong tuần**.
   - Kéo thả sắp xếp công việc trong Danh sách cây / Kanban, hoặc kéo task từ khay **Chưa có hạn chót** vào một ngày trên **Lịch trong tuần** để gán hạn chót `18:00`.
3. **Đính kèm ảnh & Thùng rác:**
   - Trong Chi tiết công việc, dùng nút **Chọn ảnh từ máy** hoặc `Ctrl + V` để dán ảnh (nén WebP cục bộ); bấm vào ảnh để xem phóng to.
   - Xóa công việc để kiểm tra Undo Toast (5 giây) và mở **Cài đặt & Sao lưu** → **Công việc đã xóa** để thử **Hoàn tác** hoặc **Xóa vĩnh viễn**.
4. **Sao lưu & Tùy biến giao diện:**
   - Thử **Xuất dữ liệu (JSON / Markdown)** và **Nhập dữ liệu (JSON)**.
   - Đổi Theme Preset (`Tối mặc định`, `Đen sâu`, `Sáng`), Màu nhấn (bao gồm `Hồng`) và cắt ảnh nền qua khung `16:9`.
5. **AI (Tùy chọn BYOK):**
   - Mặc định tính năng AI **TẮT** và không kết nối mạng. Khi bật trong Cài đặt với API Key hợp lệ, bấm **Chia nhỏ bằng AI** để nhận đề xuất việc con trước khi áp dụng.

---

## 3. Checklist trước khi Upload `.zip` lên Partner Center / Chrome Web Store
- [x] `npm audit` = `0 vulnerabilities`
- [x] `npm test` = `23/23 passed`
- [x] `npm run build` (`sourcemap: false`, đầy đủ `icons/icon16.png`, `icon48.png`, `icon128.png`)
- [x] File đóng gói sẵn sàng: `release/todoflow-v1.0.0.zip`
- [ ] Chụp bộ ảnh màn hình (Screenshots) từ giao diện thực tế (đã che thanh địa chỉ trình duyệt) và đẩy `docs/privacy.html` lên GitHub Pages.
