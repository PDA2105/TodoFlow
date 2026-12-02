import { promoteDueSoonTasks } from '../../domain/tree/treeUtils';
import { db } from '../persistence/TodoFlowDatabase';
import { evaluateOverdueNotifications } from './deadlineNotifier';

const ALARM_NAME = 'todoflow-deadline-check';
const NOTIFIED_STORAGE_KEY = 'todoflow_notified_deadlines';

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

function openTodoFlowTab(): void {
  void chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
}

chrome.runtime.onInstalled.addListener((details) => {
  ensureAlarm();
  if (details.reason === 'install') {
    openTodoFlowTab();
  }
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  openTodoFlowTab();
  void checkDeadlinesAndNotify();
});

chrome.action.onClicked.addListener(() => {
  openTodoFlowTab();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void checkDeadlinesAndNotify();
  }
});
