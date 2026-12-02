---
name: byok-llm-adapter
description: Build safe BYOK LLM integration (DirectLlmAdapter), Zod output validation, AbortController cancellation, chrome.storage.local key handling, and Human-in-the-Loop preview UI.
---

# BYOK AI LLM Integration Rules

- **Adapter Pattern:** Implement `IAiAssistantService` (`breakdownTask`, optional `extractTasksFromImage`) inside `src/infrastructure/ai/DirectLlmAdapter.ts`. Keep `BackendAiProxyAdapter` as a stub for v2.0.
- **API Key Safety:** Never hardcode API keys in source code or store them in `chrome.storage.sync`. Store user-provided BYOK keys in `chrome.storage.local` (masked input in Settings). Only encrypt with AES-GCM if derived from a user-entered Master PIN via PBKDF2.
- **Structured Output & Validation:** Request JSON mode from the provider, strip markdown code fences, and validate with `AiBreakdownResponseSchema.safeParse()` (`Zod`) before returning drafts.
- **Cancellation & Privacy:** Pass `AbortSignal` (`AbortController`) to cancel requests when the user closes the panel or switches tasks. Display `UI_TEXT.ai.privacyWarning` before sending task text/images externally.
- **Human-in-the-Loop UI:** Render AI-generated subtasks in an Indigo preview card with individual checkboxes so the user explicitly reviews and clicks `UI_TEXT.actions.applyBtn` before writing to IndexedDB.
