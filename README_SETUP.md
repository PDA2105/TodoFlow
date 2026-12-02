# Hướng Dẫn Cài Đặt Bộ Luật & Skills Cho Dự Án TodoFlow

Toàn bộ cấu hình cho cả **Claude** và **Google Antigravity IDE** đã được gom gọn trong thư mục duy nhất này (`TodoFlow_AI_Setup/`):

```text
TodoFlow_AI_Setup/
├── CLAUDE.md                 # Luật kiến trúc tối giản (~600 tokens/phiên)
├── HANDOFF.md                # Ghi nhớ tiến độ giữa các phiên chat (~200 tokens)
├── setup_windows_links.bat   # Script nối liên kết tự động cho Windows (Cách 1)
├── .claude/
│   └── skills/               # 6 Agent Skills nạp theo ngữ cảnh (Lazy-loading)
│       ├── mv3-extension-guard/SKILL.md
│       ├── dexie-sync-migration/SKILL.md
│       ├── tree-dnd-architect/SKILL.md
│       ├── todoflow-ui-auditor/SKILL.md
│       ├── byok-llm-adapter/SKILL.md
│       └── session-handoff/SKILL.md
└── AI_Rule/                  # Tài liệu đặc tả đầy đủ (i18n, Dexie Schema, Zod, UI)
```

## Cách sử dụng (3 bước)
1. Copy toàn bộ các file và thư mục bên trong `TodoFlow_AI_Setup/` vào **thư mục gốc dự án** của bạn.
2. Nhấp đúp chuột chạy file **`setup_windows_links.bat`** (không cần quyền Administrator). Script sẽ tự động tạo:
   - `.antigravityrules` liên kết cứng (`mklink /H`) tới `CLAUDE.md`.
   - `.agent\skills` liên kết thư mục (`mklink /J`) tới `.claude\skills`.
3. Mở dự án bằng **Claude Code** hoặc **Google Antigravity IDE**: cả hai đều tự động nhận diện cùng một bộ luật và 6 skills với mức tiêu thụ token tối thiểu.
