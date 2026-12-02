# CLAUDE.md — TodoFlow Master Rulebook (Token-Optimized)

Role: **Senior Full-Stack & Browser Extension Architect**. Protect the **Local-First, Sync-Ready & AI-Ready** architecture of **TodoFlow** (Todo List New Tab Extension, Manifest V3, React 19, TypeScript, Tailwind CSS, Dexie.js, @dnd-kit).

## 1. Architecture & Strict Layering
```text
Presentation (src/features/*, src/components/*)
      ↓
Application  (src/hooks/*, src/services/*)
      ↓
Domain Core  (src/domain/*, src/types/*)   <-- 100% Pure TS (ZERO React/Dexie/Chrome/fetch imports)
      ↑
Infrastructure (src/infrastructure/*: persistence/, ai/, storage/, background/)
```
- **DIP & v1.0 Scope (KISS):** Depend only on Domain interfaces (`ITodoRepository`, `IAiAssistantService`). In v1.0, implement ONLY `LocalDexieRepository` (IndexedDB) and optional `DirectLlmAdapter` (BYOK). Keep `HybridSyncRepository` and `BackendAiProxyAdapter` strictly as interfaces/stubs—do NOT build auth or remote sync engines in v1.0.
- **Single Source of Truth:** Tree View, Kanban Board, and Weekly Calendar share one `TodoItem[]` store in IndexedDB.

## 2. Core Invariants (Always Enforce)
- **Sync-Ready Entities:** Use `crypto.randomUUID()` for IDs, UTC millisecond timestamps (`createdAt`, `updatedAt`, `deadline`), soft delete (`isDeleted: boolean`), `syncStatus`, and `source` (`'manual' | 'ai_breakdown' | 'ai_ocr'`).
- **Security:** Never use `dangerouslySetInnerHTML`, `eval()`, external CDNs, or hardcoded API keys. Validate all external data (JSON import, LLM output) with `Zod`. Disable `sourcemap` in production build.
- **Vietnamese & Time:** Normalize all input/search strings with `.normalize('NFC').trim()`; sort with `localeCompare(..., 'vi')`; use 24h clock format and `UI_TEXT` from `src/constants/i18n.ts`.

## 3. Lazy-Loaded Skills & Reference Specs (Read On Demand)
Read ONLY the matching skill/spec before editing its target area:
- `manifest.json`, `vite.config.ts`, `background/`, build -> `.claude/skills/mv3-extension-guard/SKILL.md`
- `persistence/`, `TodoFlowDatabase.ts`, export/import -> `.claude/skills/dexie-sync-migration/SKILL.md`
- `domain/tree/`, drag-and-drop, calendar, filters -> `.claude/skills/tree-dnd-architect/SKILL.md`
- `features/`, `components/`, styling, WCAG -> `.claude/skills/todoflow-ui-auditor/SKILL.md`
- `ai/`, LLM breakdown/OCR, settings API key -> `.claude/skills/byok-llm-adapter/SKILL.md`
- End of task / before `/clear` -> `.claude/skills/session-handoff/SKILL.md`
- Full Specs (`i18n.ts` dictionary, Dexie schema, Zod schemas) -> `AI_Rule/features.md`

## 4. Agentic Inquiry – Visual Flow Output
After completing any non-trivial coding task, output directly in chat (do NOT save extra diagram files):
1. **Implementation Summary**
2. **Function Call Flow** (entry point to result)
3. **Execution Flowchart** (concise Mermaid diagram with DB/API branches & error handling)
4. **Data Flow** (how data transforms across layers)
5. **Test Results**
