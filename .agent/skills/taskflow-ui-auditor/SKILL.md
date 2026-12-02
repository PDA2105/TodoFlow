---
name: taskflow-ui-auditor
description: Enforce TaskFlow 3-column layout, semantic dark-theme colors, uniform row anatomy, WCAG AA contrast, 24h time format, and i18n string centralization in UI components.
---

# TaskFlow UI/UX & WCAG Guardrails

- **3-Column Layout:** Left Sidebar (`240-260px`: Views, Smart Filters with counts, Categories, Export/Import/Settings), Center Workspace (3-cluster Header: Search `Ctrl+K` | `HH:mm • Date • Progress` | `+ Thêm công việc mới`), Right Detail Panel (`340-380px`). Never render floating popups overlapping the Detail Panel header.
- **Uniform Row Anatomy:** Keep tree rows uniform height. Place attachment badge (`📎 count`) and category `Tag` inline on the right side of the title row. Never embed image thumbnails or filenames inside list rows (show images only in Detail Panel).
- **Single Time Signal & Semantic Colors (Dark Theme `slate-900/950`):**
  - Overdue: **Red** (`red-500`), single badge (`Trễ X ngày`).
  - Due `< 24h`: **Amber** (`amber-500`), show minutes only in list (`Còn 08 giờ 17 phút`); show live seconds only in Detail Panel.
  - Primary / Selected: **Blue** (`blue-500/600`).
  - AI Features: **Indigo** (`indigo-400/500`).
  - Neutral Metadata (`> 24h`, tags, tree lines): **Slate** (`text-slate-300` / `text-slate-400` minimum for WCAG AA contrast; never `text-slate-500`).
- **Consistency & UX:** Use 24-hour time format (`18:30`), 100% Vietnamese labels imported from `UI_TEXT` (`src/constants/i18n.ts`), explicit `⋮⋮` Drag Handle on every draggable item, and instant skeleton render on New Tab open (0ms).
