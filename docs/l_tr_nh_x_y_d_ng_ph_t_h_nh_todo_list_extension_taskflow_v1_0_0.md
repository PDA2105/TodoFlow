# LỘ TRÌNH XÂY DỰNG & PHÁT HÀNH TODO LIST EXTENSION (TodoFlow v1.0.0)

> Tài liệu chi tiết về kiến trúc kỹ thuật, lộ trình triển khai 4 giai đoạn, chiến lược bảo mật và các lưu ý lập trình thực tế cho tiện ích mở rộng **TodoFlow (New Tab Extension)**.

---

## 1. Tổng Quan Dự Án & Kiến Trúc Sản Phẩm (v1.0.0 Local-First)

- **Tên dự án đề xuất:** TodoFlow - Quản lý công việc Tab mới *(Lưu ý: Không sử dụng các từ khóa thương hiệu như "Microsoft" hay "Windows" trong tên và mô tả để tránh bị từ chối khi duyệt Store)*.
- **Kênh phát hành mục tiêu:** Microsoft Edge Add-ons (miễn phí 100% cho nhà phát triển cá nhân, tách biệt với Microsoft Store app và Chrome Web Store) và mở rộng sang Chrome Web Store sau khi ứng dụng đi vào hoạt động ổn định.
- **Định hướng phiên bản v1.0.0 & Mở rộng v2.0:**
  - Gộp trọn bộ 3 giao diện (**Danh sách cây đa cấp**, **Bảng Kanban 3 cột**, **Lịch trong tuần 7 ngày**) dùng chung một nguồn dữ liệu duy nhất trên trình duyệt.
  - Tạm lược bỏ tính năng đồng bộ đám mây (OAuth/Microsoft Account) ở bản đầu để tập trung vào tốc độ phản hồi tức thì ($0\text{ms}$), hoạt động 100% Offline và tránh phức tạp hóa việc xử lý xung đột dữ liệu.
  - Áp dụng kiến trúc **Modular Clean Architecture (Repository & Adapter Pattern)** giúp v1.0.0 vận hành mượt mà theo mô hình Local-First + BYOK AI, đồng thời sẵn sàng nâng cấp lên v2.0 (Backend ASP.NET Core Web API đồng bộ đa thiết bị và Backend AI Proxy) mà không phải sửa đổi code ở tầng Domain hay UI.
- **Tech Stack chuẩn hóa & Quy tắc dữ liệu Sync-Ready / AI-Ready:** Mọi bản ghi `TodoItem` ngay từ v1.0.0 phải khai báo đầy đủ các trường `id` (UUID v4), `updatedAt` (UTC timestamp), `isDeleted` (Soft Delete), `syncStatus` và `source` (`manual`, `ai_breakdown`, `ai_ocr`).
  - **Core Framework:** React 19 + TypeScript + Vite + Tailwind CSS.
  - **Cấu hình Extension:** Manifest V3 (`@crxjs/vite-plugin`), Background Service Worker.
  - **Lưu trữ cục bộ:** IndexedDB thông qua thư viện Dexie.js (lưu trữ cây công việc và ảnh chụp màn hình dạng `Blob` WebP) kết hợp `chrome.storage.local` (lưu cài đặt giao diện người dùng).
  - **Kéo thả & Xác thực dữ liệu:** Thư viện `@dnd-kit/core`, `@dnd-kit/sortable` và `Zod`.

---

## 2. Lộ Trình Triển Khai Chi Tiết Theo 4 Giai Đoạn

### Giai đoạn 1: Khởi Tạo Dự Án & Thiết Kế Dữ Liệu Lõi (Ngày 1 - 2)
- Khởi tạo cấu trúc dự án chuẩn với Vite + React + TypeScript + Tailwind CSS và cấu hình `manifest.json` tuân thủ chuẩn Manifest V3 (khai báo điểm ghi đè `chrome_url_overrides.newtab`).
- Thiết kế Schema Database trong Dexie.js theo cấu trúc phẳng (Adjacency List) sử dụng `parentId` để hỗ trợ hiển thị các task con lồng nhau không giới hạn độ sâu.
- Khai báo phiên bản cơ sở dữ liệu (`db.version(1)`) ngay từ đầu và viết sẵn khung hàm Migration (`db.on('ready')`) để đảm bảo quá trình cập nhật phiên bản Extension (Auto-Update) không làm mất dữ liệu cũ của người dùng.
- Sử dụng API chuẩn `crypto.randomUUID()` để sinh định danh duy nhất cho mọi task và tệp đính kèm (tuyệt đối không dùng `Date.now()` để tránh trùng lặp khi khởi tạo dữ liệu hàng loạt).

### Giai đoạn 2: Xây Dựng Giao Diện 3 Chế Độ Xem & Kéo Thả (Ngày 3 - 6)
- Xây dựng bố cục 3 cột chuẩn hóa: Sidebar điều hướng & bộ lọc thông minh bên trái, khu vực làm việc chính ở giữa, và Panel chi tiết công việc bên phải.
- Triển khai 3 chế độ xem dùng chung một Store dữ liệu tập trung:
  - **Danh sách cây (Tree View):** Hiển thị phân cấp cha - con, tự động tính phần trăm hoàn thành của task cha dựa trên trạng thái của các task con.
  - **Bảng Kanban (Kanban Board):** Kéo thả thẻ công việc qua lại giữa 3 cột trạng thái (Cần làm, Đang làm, Hoàn thành).
  - **Lịch trong tuần (Weekly Calendar):** Hiển thị lưới 7 ngày (Thứ 2 đến Chủ Nhật) dựa theo hạn chót (Deadline) của từng công việc.
- Tích hợp bộ thư viện `@dnd-kit` để thực hiện kéo thả sắp xếp thứ tự và lồng ghép task cha - con, kết hợp thuật toán **chống vòng lặp (Cycle Detection)** để ngăn chặn việc kéo task cha thả vào làm con của chính nó.
- Xây dựng tính năng dán ảnh chụp màn hình trực tiếp (`Ctrl + V`) trong Panel chi tiết: thực hiện nén ảnh sang định dạng WebP qua thẻ `<canvas>` và lưu dưới dạng `Blob` vào IndexedDB.

### Giai đoạn 3: Xử Lý Ngầm, Đếm Ngược & Sao Lưu Dữ Liệu (Ngày 7 - 8)
- Cài đặt cơ chế đếm ngược Deadline: sử dụng **một bộ đếm `setInterval` duy nhất** ở component cha để tính toán chênh lệch thời gian cho các task đang hiển thị, tránh tạo timer riêng lẻ cho từng dòng gây giật lag giao diện.
- Xây dựng Background Service Worker (Manifest V3) sử dụng `chrome.alarms` và `chrome.notifications` để nhắc nhở deadline chạy ngầm (không sử dụng `setInterval` trong Service Worker vì trình duyệt sẽ tự động đưa worker vào trạng thái ngủ đông).
- Gộp thông báo quá hạn (chống Notification Storm): Khi người dùng mở máy sau một khoảng thời gian tắt thiết bị và có nhiều công việc trễ hạn, ứng dụng chỉ kích hoạt 1 thông báo tổng hợp duy nhất thay vì phát hàng loạt thông báo liên tiếp.
- Xây dựng tính năng Export / Import dữ liệu ra file `.json` (có gắn trường `"schemaVersion": 1` và kiểm tra đầu vào bằng Zod) cùng tính năng Export báo cáo công việc ra file `.md` (Markdown).

### Giai đoạn 4: Kiểm Thử Toàn Diện & Phát Hành Lên Store (Ngày 9 - 10)
- Đóng gói bản build ứng dụng (`npm run build`), kích hoạt Developer Mode tại `edge://extensions/` và `chrome://extensions/` để kiểm thử thực tế (Side-loading) trên cả hai trình duyệt Microsoft Edge và Google Chrome.
- Thiết lập trang Chính sách bảo mật (Privacy Policy) miễn phí thông qua GitHub Pages.
- Chụp bộ ảnh màn hình (Screenshots) chuẩn xác theo giao diện thật của bản v1.0.0, soạn thảo hướng dẫn kiểm thử (Testing Instructions) cho đội ngũ kiểm duyệt và nộp file `.zip` lên Microsoft Partner Center (Edge Add-ons).

---

## 3. Bảo Mật & An Toàn Thông Tin (5 Nguyên Tắc Bắt Buộc)

| Hạng mục bảo mật | Rủi ro tiềm ẩn | Giải pháp kỹ thuật bắt buộc |
| :--- | :--- | :--- |
| **1. Phòng chống XSS (Cross-Site Scripting)** | Mã độc chèn vào tiêu đề task hoặc file Import có thể đọc toàn bộ dữ liệu IndexedDB/Storage của người dùng. | Tuyệt đối không dùng `dangerouslySetInnerHTML`. Render văn bản thuần qua JSX; nếu hỗ trợ Markdown phải lọc qua `DOMPurify`. Giữ nguyên chính sách CSP nghiêm ngặt của MV3 (cấm `eval()` và inline script). |
| **2. Kiểm soát dữ liệu Import & Tệp ảnh** | File `.json` chỉnh sửa trái phép gây lỗi ứng dụng hoặc tệp ảnh giả mạo chứa mã độc/metadata nhạy cảm. | Dùng thư viện `Zod` xác thực chặt chẽ cấu trúc và kiểu dữ liệu JSON trước khi ghi vào DB. Kiểm tra `file.type.startsWith('image/')` và vẽ lại ảnh qua `<canvas>` sang `.webp` để loại bỏ dữ liệu ẩn. |
| **3. Quyền hạn tối thiểu (Least Privilege)** | Xin thừa quyền trong `manifest.json` làm tăng bề mặt tấn công và khiến người duyệt Store từ chối. | Khai báo chính: `"storage"`, `"alarms"`, `"notifications"`. Tuyệt đối không xin `"<all_urls>"`, `"tabs"` hay `"activeTab"`. Bổ sung cấu hình `optional_host_permissions` khai báo sẵn các endpoint LLM có CORS tốt (`https://api.openai.com/*`, `https://generativelanguage.googleapis.com/*`, `https://api.deepseek.com/*`) và chỉ xin quyền động qua `chrome.permissions.request()` khi người dùng bật tính năng AI trong Cài đặt. |
| **4. Bảo vệ dữ liệu nhạy cảm trên máy** | Người dùng thường dán ảnh chụp màn hình chứa mật khẩu, mã OTP hoặc tài liệu nội bộ vào ghi chú. | Không hardcode API Key trong mã nguồn. Chế độ BYOK ở v1.0 lưu key cá nhân trong `chrome.storage.local` (tránh mã hóa giả tạo khi lưu khóa cạnh ciphertext; chỉ mã hóa AES-GCM nếu khóa được dẫn xuất từ Master PIN người dùng nhập qua PBKDF2). Ở v2.0, chuyển toàn bộ lời gọi LLM qua Backend AI Proxy. Mọi dữ liệu trả về từ LLM bắt buộc kiểm duyệt qua `Zod` và hiển thị qua bước duyệt Human-in-the-Loop Preview trước khi áp dụng. |
| **5. An toàn chuỗi cung ứng & Build** | Lỗ hổng từ thư viện bên thứ 3 hoặc lộ mã nguồn gốc khi giải nén file Extension. | Chạy `npm audit` trước khi đóng gói; đóng gói 100% tài nguyên (font, icon, CSS) vào bundle (không gọi CDN bên ngoài); tắt Source Map (`sourcemap: false` trong `vite.config.ts`). |

---

## 4. Tổng Hợp Các "Bẫy" Kỹ Thuật & Lưu Ý Sống Còn

### A. Nhóm Bẫy Kiến Trúc & Hiệu Năng Trình Duyệt
- **Bẫy giới hạn dung lượng `chrome.storage.sync`:** API này chỉ cho phép dung lượng tối đa $100\text{ KB}$ và không quá $8\text{ KB}$ cho mỗi key. Tuyệt đối không lưu ảnh hoặc danh sách dữ liệu lớn vào đây; sử dụng **IndexedDB** với kiểu dữ liệu `Blob` (nhẹ hơn chuỗi mã hóa Base64 tới $33\%$).
- **Bẫy Service Worker ngủ đông trong Manifest V3:** Service Worker không có môi trường DOM (không truy cập được `window`, `localStorage`) và tự động dừng hoạt động sau khoảng 30 giây không thao tác. Mọi tác vụ hẹn giờ nhắc deadline bắt buộc phải thông qua `chrome.alarms`.
- **Bẫy tốc độ mở Tab mới (Instant Load):** Trang New Tab được truy cập liên tục mỗi ngày, không thể chờ IndexedDB truy xuất xong mới bắt đầu tải giao diện. Cần render khung giao diện trống (Skeleton) ngay lập tức, kết hợp `React.memo` và chuyển các task đã hoàn thành trên 30 ngày vào mục Lưu trữ (Archive) để duy trì hiệu năng mượt mà.
- **Bẫy mất dữ liệu khi gỡ Extension:** Khi người dùng thực hiện gỡ cài đặt Extension, trình duyệt sẽ xóa toàn bộ cơ sở dữ liệu IndexedDB liên quan. Cần thiết lập thông báo cảnh báo người dùng thực hiện xuất bản sao lưu JSON định kỳ.

### B. Nhóm Xử Lý Dữ Liệu, Tiếng Việt & Cây Phân Cấp
- **Bẫy lệch múi giờ & So sánh chuỗi ngày tháng:** Tuyệt đối không so sánh hạn chót deadline bằng chuỗi ký tự thông thường. Luôn lưu deadline dưới dạng timestamp (UTC) hoặc ISO có kèm múi giờ; xử lý hiển thị các nhãn "Hôm nay", "Ngày mai", "Cuối ngày" theo múi giờ địa phương và tự động cập nhật lại trạng thái khi thời gian chuyển sang `00:00`.
- **Bẫy bộ gõ Tiếng Việt (Unicode NFC vs NFD):** Các bộ gõ tiếng Việt khác nhau có thể xuất ra ký tự dạng tổ hợp (NFD) hoặc dạng dựng sẵn (NFC), khiến thao tác tìm kiếm không khớp kết quả dù dữ liệu tồn tại. Bắt buộc gọi hàm `.normalize('NFC')` cho toàn bộ chuỗi trước khi lưu và trước khi thực hiện bộ lọc, đồng thời áp dụng `localeCompare(..., 'vi')` khi sắp xếp danh sách.
- **Bẫy vòng lặp vô tận trong cây phân cấp:** Khi thực hiện kéo thả task trong chế độ Tree View, phải chặn trường hợp kéo một task cha thả vào làm con của chính các nhánh con trực thuộc nó. Cần kiểm thử hiệu năng và giới hạn độ sâu hiển thị hợp lý cho cây phân cấp.

### C. Nhóm Quy Tắc UI/UX & Kiểm Duyệt Store (Store Review)
- **Chuẩn hóa hiển thị dòng công việc & Độ tương phản WCAG:**
  - Giữ chiều cao các hàng trong danh sách đồng đều bằng cách đưa Tag và biểu tượng đính kèm (`📎` số lượng) lên cùng hàng tiêu đề, không nhúng trực tiếp ảnh preview kích thước lớn vào danh sách chính.
  - Mỗi trạng thái hạn chót chỉ sử dụng một tín hiệu và quy ước màu cố định: **Đỏ** (Quá hạn), **Cam** (Sắp đến hạn dưới 24h), **Xám** (Thông tin phụ/Thời hạn dài). Đồng nhất sử dụng định dạng đồng hồ 24 giờ cho giao diện tiếng Việt.
  - Đảm bảo màu chữ phụ (metadata) trên nền tối đạt độ tương phản rõ ràng theo chuẩn WCAG (tối thiểu đạt mức `text-slate-300` trên nền tối).
- **Quy định ghi đè New Tab & Đa ngôn ngữ:** Chỉ khai báo ghi đè `newtab` một lần duy nhất trong `manifest.json` và cung cấp tài liệu hướng dẫn người dùng khôi phục trang mặc định nếu xảy ra xung đột với Extension khác. Tách toàn bộ chuỗi văn bản trên giao diện ra file hằng số (`i18n`) ngay từ giai đoạn đầu phát triển.
- **Checklist chốt hạ trước khi Submit:**
  - Cập nhật tăng chỉ số `version` trong file `manifest.json` mỗi lần tải lên bản cập nhật mới.
  - Đảm bảo bộ ảnh chụp màn hình (Screenshots) phản ánh đúng 100% tính năng thực tế của phiên bản v1.0.0 (đã che thanh địa chỉ trình duyệt và xóa bỏ các nhãn tính năng chưa phát hành như đồng bộ đám mây).
  - Kiểm tra toàn bộ hoạt động của trang New Tab trên cả hai trình duyệt Microsoft Edge và Google Chrome trước khi gửi nộp duyệt chính thức.

---

## 5. Đặc Tả Nghiệp Vụ Cốt Lõi & Kiến Trúc Mở Rộng ($\text{v1.0} \rightarrow \text{v2.0}$)

### 5.1. Quy tắc tính tiến độ (`calcProgress`) & Đồng bộ cha - con
- Chỉ tính trên các bản ghi đang hoạt động (`isDeleted = false`), loại bỏ hoàn toàn các task đã xóa mềm khỏi cả tử số và mẫu số.
- Task lá (0 việc con hoạt động) không hiện thanh `%`; task cha có từ 1 việc con trở lên tính đệ quy trên toàn bộ cây con cháu:
  $$\text{progress} = \text{Math.round}\left(\frac{\text{số con cháu hoàn thành}}{\text{tổng số con cháu hoạt động}} \times 100\right)$$
- Tự động đánh dấu task cha hoàn thành (`done`) khi toàn bộ việc con hoàn thành, và tự động chuyển task cha về `in_progress` nếu bỏ tích một việc con.

### 5.2. Xóa Cascade (`softDeleteCascade`) & Dọn dẹp Blob mồ côi
- Khi xóa task cha, đánh dấu `isDeleted = true` và cập nhật `updatedAt` cho task cha cùng toàn bộ nhánh con cháu trong 1 transaction IndexedDB duy nhất.
- Cung cấp hàm `purgeOrphanAttachments()` để xóa vĩnh viễn các bản ghi `Blob` trong bảng `attachments` không còn tham chiếu khi dọn lưu trữ cũ ($>30$ ngày).

### 5.3. Đặc tả bổ sung cho Bảng Kanban, Lịch tuần & 5 Bộ lọc thông minh
- **Kanban:** Nếu thẻ là việc con (`parentId !== null`), hiển thị nhãn phụ tên task cha (`↳ Tên task cha`); cập nhật vị trí `order` bằng trung bình cộng `(prevOrder + nextOrder) / 2`.
- **Lịch tuần:** Bổ sung khu vực thu gọn **"Chưa có hạn chót"** (`deadline === null`, `status !== 'done'`) cho phép kéo thả task thả vào ô ngày bất kỳ để gán nhanh hạn chót vào `18:00` giờ địa phương.
- **5 Bộ lọc thông minh:** Tất cả công việc, Hôm nay (bao gồm cả task đã xong để theo dõi tiến độ ngày), Sắp hết hạn ($<24\text{h}$) (loại trừ task đã xong), Quá hạn (loại trừ task đã xong), và Có tệp đính kèm.
- **Trải nghiệm lần đầu & Xử lý lỗi:** Tự động tạo 1 dự án mẫu chào mừng qua sự kiện `db.on('populate')` khi cài lần đầu; bắt lỗi đầy bộ nhớ `QuotaExceededError` kèm nút xuất JSON; hiển thị Undo Toast trong 5 giây sau khi xóa task.

---

## 6. Môi Trường Phát Triển AI-First Tiết Kiệm Token & Quy Trình Làm Việc

### 6.1. Chiến lược tối ưu Context Token (Giảm $\sim 85\%$ chi phí mỗi phiên)
- Rút gọn tệp luật gốc (`CLAUDE.md`) xuống $\sim 600$ tokens với cơ chế **Lazy-loading** (AI chỉ đọc tệp skill/đặc tả khi chạm đúng thư mục liên quan).
- Viết quy tắc kỹ thuật bằng tiếng Anh mệnh lệnh cô đọng (Agent-Dense) để tối ưu tokenizer, đồng thời cố định toàn bộ từ điển giao diện tiếng Việt trong tệp `src/constants/i18n.ts`.
- Quản lý bộ nhớ giữa các phiên bằng tệp `HANDOFF.md` (giới hạn dưới 30 dòng) và lệnh `/clear` sau khi hoàn thành mỗi tính năng nhỏ.

### 6.2. Hệ thống 6 Agent Skills nạp theo ngữ cảnh (`.claude/skills/*/SKILL.md`)

| Tên Agent Skill | Phạm vi trách nhiệm & Ngữ cảnh kích hoạt |
| :--- | :--- |
| `mv3-extension-guard` | Xử lý Manifest V3, Service Worker, `chrome.alarms`, `chrome.notifications` và CSP. |
| `dexie-sync-migration` | Quản lý Schema IndexedDB, Dexie migration, Export/Import JSON & Zod validation. |
| `tree-dnd-architect` | Thuật toán cây đa cấp, chống vòng lặp, kéo thả `@dnd-kit` & 5 bộ lọc thông minh. |
| `TodoFlow-ui-auditor` | Bố cục 3 cột, 4 màu ngữ nghĩa + Indigo AI, WCAG AA & Tailwind CSS. |
| `byok-llm-adapter` | Quản lý BYOK API Key, Zod output parser & Human-in-the-Loop Preview. |
| `session-handoff` | Tự động tổng hợp trạng thái làm việc và cập nhật `HANDOFF.md` cuối phiên. |

### 6.3. Đồng bộ tự động giữa Claude và Google Antigravity IDE trên Windows
- Sử dụng Hard Link (`mklink /H .antigravityrules CLAUDE.md`) và Directory Junction (`mklink /J .agent\skills .claude\skills`) thông qua script `setup_windows_links.bat` để sửa luật một nơi tự động đồng bộ cho cả hai công cụ.

### 6.4. Quy trình 5 bước làm việc chuẩn cho mỗi phiên code
1. **Bước 1:** Mở phiên chat mới, AI nạp `CLAUDE.md` + `HANDOFF.md`.
2. **Bước 2:** Giao việc tập trung vào đúng 1 module/tầng kiến trúc để AI tự kích hoạt 1–2 skill tương ứng.
3. **Bước 3:** Kiểm tra code, chạy Unit Test (Vitest) và rà soát 5 mục trực quan (Tóm tắt, Luồng gọi hàm, Sơ đồ Mermaid, Luồng dữ liệu, Kết quả test).
4. **Bước 4:** Kích hoạt skill `session-handoff` cập nhật `HANDOFF.md` và chạy `/clear` để làm sạch context.
5. **Bước 5:** Chạy `npm run build` và kiểm thử thực tế (Side-loading) trên Microsoft Edge và Google Chrome.