---
name: mv3-extension-guard
description: Enforce Manifest V3 rules, Service Worker lifecycle, CSP security, optional_host_permissions, and Edge Add-ons build compliance when editing manifest.json, vite.config.ts, background workers, or production builds.
---

# Manifest V3 & Extension Build Guardrails

- **Minimal Permissions:** Keep `manifest.json` `permissions` strictly to `["storage", "alarms", "notifications"]`. Declare LLM endpoints (`https://api.openai.com/*`, `https://generativelanguage.googleapis.com/*`, `https://api.deepseek.com/*`) in `optional_host_permissions` and request dynamically via `chrome.permissions.request()` only when the user enables AI in Settings. Never request `<all_urls>`, `tabs`, or `activeTab`.
- **Service Worker Lifecycle:** In `src/infrastructure/background/`, NEVER use `setInterval`, `window`, `document`, or `localStorage` (SW sleeps after ~30s). Use `chrome.alarms` for periodic/deadline checks.
- **Anti-Notification Storm:** When `chrome.alarms` wakes up and finds `>= 2` overdue unnotified tasks, consolidate them into ONE `chrome.notifications.create` summary notification instead of spamming individual alerts.
- **Offline & CSP:** Bundle 100% of fonts, CSS, and icons locally. Never load external scripts/fonts from CDNs or use `eval()` / `dangerouslySetInnerHTML`.
- **Store Compliance:** Set `build.sourcemap: false` in `vite.config.ts`. Ensure `manifest.json` `name` and `description` contain zero `"Microsoft"` or `"Windows"` trademarks (target: Microsoft Edge Add-ons).
