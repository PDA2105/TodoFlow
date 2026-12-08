import { promoteDueSoonTasks } from '../../domain/tree/treeUtils';
import { db } from '../persistence/TodoFlowDatabase';
import { evaluateOverdueNotifications } from './deadlineNotifier';
import { createStartupTabManager, type BrowserTabInfo } from './startupTabManager';

const ALARM_NAME = 'todoflow-deadline-check';
const NOTIFIED_STORAGE_KEY = 'todoflow_notified_deadlines';
const OPEN_WINDOW_IDS_KEY = 'todoflow_open_window_ids';

function getSessionStorage(): chrome.storage.StorageArea {
  return chrome.storage.session ?? chrome.storage.local;
}

async function queryOpenTodoFlowTabs(todoFlowUrl: string): Promise<BrowserTabInfo[]> {
  try {
    if (typeof chrome.runtime.getContexts === 'function') {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: [chrome.runtime.ContextType.TAB],
      });
      return contexts
        .filter(
          (ctx) =>
            ctx.tabId >= 0 &&
            (!ctx.documentUrl || ctx.documentUrl.startsWith(todoFlowUrl))
        )
        .map((ctx) => ({
          id: ctx.tabId,
          windowId: ctx.windowId >= 0 ? ctx.windowId : undefined,
        }));
    }
  } catch {
    // Fallback below if getContexts is unavailable
  }

  try {
    const allTabs = await chrome.tabs.query({});
    return allTabs
      .filter((tab) => typeof tab.url === 'string' && tab.url.startsWith(todoFlowUrl))
      .map((tab) => ({ id: tab.id, windowId: tab.windowId }));
  } catch {
    return [];
  }
}

const startupTabManager = createStartupTabManager({
  getTodoFlowUrl: () => chrome.runtime.getURL('index.html'),
  getNormalWindows: () => chrome.windows.getAll({ windowTypes: ['normal'] }),
  queryTodoFlowTabs: () => queryOpenTodoFlowTabs(chrome.runtime.getURL('index.html')),
  createTab: async ({ windowId, url, active }) => {
    try {
      return await chrome.tabs.create({
        ...(typeof windowId === 'number' ? { windowId } : {}),
        url,
        active,
      });
    } catch {
      return await chrome.tabs.create({ url, active });
    }
  },
  focusTab: async (tabId, windowId) => {
    await chrome.tabs.update(tabId, { active: true });
    if (typeof windowId === 'number') {
      await chrome.windows.update(windowId, { focused: true });
    }
  },
  getOpenWindowIds: async () => {
    const storage = getSessionStorage();
    const data = await storage.get(OPEN_WINDOW_IDS_KEY);
    const raw = data[OPEN_WINDOW_IDS_KEY];
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.filter((item): item is number => typeof item === 'number');
  },
  setOpenWindowIds: async (windowIds) => {
    const storage = getSessionStorage();
    if (windowIds.length === 0) {
      await storage.remove(OPEN_WINDOW_IDS_KEY);
    } else {
      await storage.set({ [OPEN_WINDOW_IDS_KEY]: windowIds });
    }
  },
});

function ensureAlarm(): void {
  chrome.alarms.get(ALARM_NAME, (existing) => {
    if (!existing) {
      chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
    }
  });
}

async function checkDeadlinesAndNotify(): Promise<void> {
  const todos = await db.todos.toArray();
  const now = Date.now();

  const promoted = promoteDueSoonTasks(todos, now);
  if (promoted.length > 0) {
    await db.todos.bulkPut(promoted);
  }

  const stored = await chrome.storage.local.get(NOTIFIED_STORAGE_KEY);
  const notifiedMap =
    (stored[NOTIFIED_STORAGE_KEY] as Record<string, number> | undefined) ?? {};

  const payload = evaluateOverdueNotifications(todos, notifiedMap, now);
  if (!payload) {
    return;
  }

  await chrome.storage.local.set({
    [NOTIFIED_STORAGE_KEY]: payload.notifiedUpdates,
  });

  chrome.notifications.create(`todoflow-overdue-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    title: payload.title,
    message: payload.message,
    priority: 1,
  });
}

chrome.runtime.onInstalled.addListener((details) => {
  ensureAlarm();
  if (details.reason === 'install') {
    void startupTabManager.openOrFocusTodoFlowTab().catch((err) => {
      console.error('[TodoFlow SW] onInstalled error:', err);
    });
  }
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  void startupTabManager.handleWindowActivity().catch((err) => {
    console.error('[TodoFlow SW] onStartup error:', err);
  });
  void checkDeadlinesAndNotify();
});

chrome.windows.onCreated.addListener((window) => {
  ensureAlarm();
  void startupTabManager.handleWindowActivity(window).catch((err) => {
    console.error('[TodoFlow SW] windows.onCreated error:', err);
  });
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE || windowId < 0) {
    return;
  }
  void startupTabManager.handleWindowActivity().catch((err) => {
    console.error('[TodoFlow SW] windows.onFocusChanged error:', err);
  });
});

chrome.tabs.onCreated.addListener(() => {
  void startupTabManager.handleWindowActivity().catch((err) => {
    console.error('[TodoFlow SW] tabs.onCreated error:', err);
  });
});

chrome.windows.onRemoved.addListener((windowId) => {
  void startupTabManager.handleWindowRemoved(windowId).catch((err) => {
    console.error('[TodoFlow SW] windows.onRemoved error:', err);
  });
});

chrome.action.onClicked.addListener(() => {
  void startupTabManager.openOrFocusTodoFlowTab().catch((err) => {
    console.error('[TodoFlow SW] action.onClicked error:', err);
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void checkDeadlinesAndNotify();
  }
});
