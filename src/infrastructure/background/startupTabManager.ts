export interface BrowserWindowInfo {
  id?: number;
  type?: string;
  incognito?: boolean;
  focused?: boolean;
  state?: string;
}

export interface BrowserTabInfo {
  id?: number;
  windowId?: number;
}

export interface StartupTabEnvironment {
  getTodoFlowUrl: () => string;
  getNormalWindows: () => Promise<BrowserWindowInfo[]>;
  queryTodoFlowTabs: () => Promise<BrowserTabInfo[]>;
  createTab: (options: { windowId?: number; url: string; active: boolean }) => Promise<BrowserTabInfo>;
  focusTab: (tabId: number, windowId?: number) => Promise<void>;
  getOpenWindowIds: () => Promise<number[]>;
  setOpenWindowIds: (windowIds: number[]) => Promise<void>;
}

export interface StartupTabManager {
  handleWindowActivity: (createdWindow?: BrowserWindowInfo) => Promise<boolean>;
  handleWindowRemoved: (removedWindowId?: number) => Promise<void>;
  openOrFocusTodoFlowTab: () => Promise<void>;
}

function sameIdList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((val, idx) => b[idx] === val);
}

/**
 * Opens strictly 1 TodoFlow tab every time the browser transitions from 0 open normal
 * windows to >=1 visible normal window (including closing Edge via X and reopening with
 * Startup Boost active), while never interfering with Ctrl+T, Ctrl+N, or Alt+Tab.
 */
export function createStartupTabManager(env: StartupTabEnvironment): StartupTabManager {
  let pendingQueue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = pendingQueue.then(task, task);
    pendingQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  async function getRegularWindows(): Promise<Array<BrowserWindowInfo & { id: number }>> {
    const windows = await env.getNormalWindows();
    return windows.filter(
      (win): win is BrowserWindowInfo & { id: number } =>
        typeof win.id === 'number' &&
        !win.incognito &&
        (win.type === undefined || win.type === 'normal')
    );
  }

  return {
    handleWindowActivity(createdWindow?: BrowserWindowInfo): Promise<boolean> {
      return enqueue(async () => {
        if (createdWindow) {
          if (createdWindow.incognito) {
            return false;
          }
          if (createdWindow.type !== undefined && createdWindow.type !== 'normal') {
            return false;
          }
        }

        const regularWindows = await getRegularWindows();
        if (regularWindows.length === 0) {
          await env.setOpenWindowIds([]);
          return false;
        }

        const storedIds = await env.getOpenWindowIds();
        const currentIdSet = new Set(regularWindows.map((w) => w.id));
        const activeSessionIds = storedIds.filter((id) => currentIdSet.has(id));

        // Active browser session already has at least one open window -> ignore Ctrl+T / Ctrl+N / Alt+Tab
        if (activeSessionIds.length > 0) {
          const mergedIds = Array.from(
            new Set([
              ...activeSessionIds,
              ...regularWindows.filter((w) => w.state !== 'minimized').map((w) => w.id),
            ])
          );
          if (!sameIdList(storedIds, mergedIds)) {
            await env.setOpenWindowIds(mergedIds);
          }
          return false;
        }

        // Transitioning from 0 active user windows -> first visible browser window!
        const visibleWindows = regularWindows.filter((w) => w.state !== 'minimized');
        if (visibleWindows.length === 0) {
          if (storedIds.length > 0) {
            await env.setOpenWindowIds([]);
          }
          return false;
        }

        const targetWindow = visibleWindows.find((w) => w.focused) ?? visibleWindows[0]!;
        const existingTabs = await env.queryTodoFlowTabs().catch(() => []);
        const existingInVisible = existingTabs.find(
          (tab) =>
            typeof tab.id === 'number' &&
            (tab.windowId === undefined || currentIdSet.has(tab.windowId))
        );

        const nextSessionIds = visibleWindows.map((w) => w.id);

        if (existingInVisible && typeof existingInVisible.id === 'number') {
          await env.focusTab(existingInVisible.id, existingInVisible.windowId ?? targetWindow.id);
          await env.setOpenWindowIds(nextSessionIds);
          return false;
        }

        await env.createTab({
          windowId: targetWindow.id,
          url: env.getTodoFlowUrl(),
          active: true,
        });
        await env.setOpenWindowIds(nextSessionIds);
        return true;
      });
    },

    handleWindowRemoved(removedWindowId?: number): Promise<void> {
      return enqueue(async () => {
        const regularWindows = await getRegularWindows();
        if (regularWindows.length === 0) {
          await env.setOpenWindowIds([]);
          return;
        }

        const storedIds = await env.getOpenWindowIds();
        const currentIdSet = new Set(regularWindows.map((w) => w.id));
        const remainingIds = storedIds.filter(
          (id) => id !== removedWindowId && currentIdSet.has(id)
        );

        if (!sameIdList(storedIds, remainingIds)) {
          await env.setOpenWindowIds(remainingIds);
        }
      });
    },

    openOrFocusTodoFlowTab(): Promise<void> {
      return enqueue(async () => {
        const todoFlowUrl = env.getTodoFlowUrl();
        const existingTabs = await env.queryTodoFlowTabs().catch(() => []);
        const firstExisting = existingTabs.find((tab) => typeof tab.id === 'number');

        const regularWindows = await getRegularWindows();
        const visibleIds = regularWindows.filter((w) => w.state !== 'minimized').map((w) => w.id);

        if (firstExisting && typeof firstExisting.id === 'number') {
          await env.focusTab(firstExisting.id, firstExisting.windowId);
          if (visibleIds.length > 0) {
            await env.setOpenWindowIds(visibleIds);
          }
          return;
        }

        const targetWindow =
          regularWindows.find((w) => w.focused && w.state !== 'minimized') ??
          regularWindows.find((w) => w.state !== 'minimized') ??
          regularWindows[0];

        await env.createTab({
          ...(typeof targetWindow?.id === 'number' ? { windowId: targetWindow.id } : {}),
          url: todoFlowUrl,
          active: true,
        });

        if (visibleIds.length > 0) {
          await env.setOpenWindowIds(visibleIds);
        }
      });
    },
  };
}
