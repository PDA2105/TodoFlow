---
name: session-handoff
description: Generate or update HANDOFF.md at the end of a coding milestone or before clearing chat context to preserve project state with minimal tokens.
---

# Session Handoff Protocol

Update `HANDOFF.md` in the repository root with a strict limit of 30 lines covering:
1. **Completed:** Bullet list of implemented files and verified tests.
2. **Current DB & Manifest State:** Current `TaskFlowDatabase` version and `manifest.json` version.
3. **In Progress / Known Issues:** Any unfinished edge cases or failing checks.
4. **Next Immediate Step:** Exact file path and function to implement next.
