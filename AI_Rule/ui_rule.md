# Chuẩn Thiết Kế Giao Diện & Trải Nghiệm Người Dùng (`ui_rule.md`)

1. **Bố cục 3 cột:** Sidebar trái (`240-260px`), Main Workspace giữa (Header 3 cụm: Tìm kiếm `Ctrl+K` | `HH:mm • Ngày • Tiến độ` | `+ Thêm công việc mới`), Panel chi tiết phải (`340-380px`). Không đặt popup nổi đè lên góc trên Panel chi tiết.
2. **Giải phẫu dòng công việc:** Chiều cao đồng đều; đưa `📎 số lượng` và `Tag` lên bên phải dòng tiêu đề; không nhúng ảnh preview lớn vào danh sách chính.
3. **Bảng màu ngữ nghĩa (Dark Theme `slate-900/950`):**
   - **Đỏ (`red-500`):** Quá hạn (chỉ 1 nhãn `Trễ X ngày`).
   - **Cam (`amber-500`):** Sắp đến hạn `< 24h` (đếm tới phút trong danh sách, đếm tới giây ở Panel chi tiết).
   - **Xanh dương (`blue-500/600`):** Hành động chính & item đang chọn.
   - **Tím nhạt (`indigo-400/500`):** Tính năng AI LLM & khung xem trước kết quả AI.
   - **Xám (`text-slate-300/400`):** Metadata phụ đạt chuẩn tương phản WCAG AA.
4. **Nhất quán & Tốc độ:** 100% tiếng Việt qua `UI_TEXT`, định dạng giờ 24h, bắt buộc Drag Handle `⋮⋮`, render khung giao diện tức thì (0ms), che thanh địa chỉ khi chụp ảnh Store Listing.
