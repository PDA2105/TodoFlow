# Chính Sách Bảo Mật — TodoFlow (v1.0.0)

*Cập nhật lần cuối: 03/12/2026*

**TodoFlow** tuân thủ nguyên tắc **Local-First (Ưu tiên dữ liệu trên thiết bị người dùng)** và cam kết bảo vệ tối đa quyền riêng tư của bạn.

## 1. Dữ liệu chúng tôi lưu trữ (100% Cục bộ)
- Toàn bộ danh sách công việc, ghi chú, danh mục, hình ảnh đính kèm và ảnh nền tùy chỉnh đều được lưu trực tiếp trong **IndexedDB** và **`chrome.storage.local`** ngay trên trình duyệt của bạn.
- TodoFlow **không** vận hành máy chủ từ xa, **không** thu thập telemetry/analytics, và **không** bán hay chia sẻ dữ liệu người dùng cho bên thứ ba.

## 2. Quyền hạn trình duyệt (Permissions)
TodoFlow chỉ yêu cầu các quyền tối thiểu cần thiết:
- `storage`: Lưu cài đặt giao diện, danh mục tùy chỉnh và API Key cá nhân (nếu bạn tự bật AI).
- `alarms`: Kiểm tra hạn chót công việc chạy ngầm định kỳ.
- `notifications`: Hiển thị thông báo nhắc nhở khi có công việc quá hạn.

## 3. Tính năng Trợ lý AI tùy chọn (BYOK)
- Tính năng AI mặc định **TẮT**.
- Nếu bạn chủ động bật AI và nhập API Key cá nhân (Google Gemini, OpenAI hoặc DeepSeek), tiện ích sẽ xin quyền kết nối động (`optional_host_permissions`) tới đúng nhà cung cấp bạn chọn.
- Khi bạn bấm **"Chia nhỏ bằng AI"**, chỉ tiêu đề/ghi chú của công việc hiện tại được gửi trực tiếp từ trình duyệt tới nhà cung cấp AI đó theo chính sách bảo mật của họ. Không sử dụng tính năng này cho dữ liệu nhạy cảm như mật khẩu hay mã OTP.

## 4. Xóa dữ liệu
Bạn có thể xóa vĩnh viễn từng công việc trong mục **Công việc đã xóa** hoặc gỡ cài đặt tiện ích để trình duyệt xóa toàn bộ dữ liệu cục bộ liên quan.
