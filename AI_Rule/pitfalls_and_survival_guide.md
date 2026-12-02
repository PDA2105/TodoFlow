# Tổng Hợp Các "Bẫy" Kỹ Thuật & Lưu Ý Sống Còn (`pitfalls_and_survival_guide.md`)

1. **`chrome.storage.sync` Quota (100KB / 8KB):** Không lưu task lớn hay ảnh vào `sync`. Dùng IndexedDB (`Dexie.js`) với `Blob` WebP.
2. **Service Worker ngủ đông (MV3):** Không dùng `setInterval` ở background; dùng `chrome.alarms` và gom nhóm `>= 2` task quá hạn thành 1 thông báo (chống Notification Storm).
3. **BYOK LLM Permissions & CORS:** Khai báo `api.openai.com`, `generativelanguage.googleapis.com`, `api.deepseek.com` trong `optional_host_permissions` và xin quyền động khi người dùng bật AI.
4. **Bảo mật API Key:** Không hardcode key, không tự mã hóa lưu key cạnh ciphertext. Lưu key BYOK ở `chrome.storage.local` (chỉ AES-GCM nếu dẫn xuất từ Master PIN qua PBKDF2); chuyển sang Backend AI Proxy ở v2.0.
5. **AI Hallucinated Schema:** Validate toàn bộ JSON từ LLM qua `Zod` và luôn dùng bước duyệt Human-in-the-Loop.
6. **Auto-Update & Gỡ Extension:** Luôn nâng `db.version(n)` + `upgrade()` khi đổi schema; nhắc người dùng Export JSON (`schemaVersion: 1`) trước khi gỡ Extension.
7. **Tiếng Việt NFC, Múi giờ & Vòng lặp cây:** Chuẩn hóa `.normalize('NFC')`; lưu UTC timestamp; chạy `detectCycle` chặn kéo cha vào con.
8. **Nộp duyệt Edge Add-ons:** Không dùng chữ `"Microsoft"`/`"Windows"` trong tên; có trang Privacy Policy trên GitHub Pages; tăng `version` mỗi lần upload.
