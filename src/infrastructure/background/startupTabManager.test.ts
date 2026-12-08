import { describe, expect, it, vi } from 'vitest';
import {
  createStartupTabManager,
  type BrowserTabInfo,
  type BrowserWindowInfo,
} from './startupTabManager';

function createMockHarness(initialWindows: BrowserWindowInfo[] = []) {
  let windows: BrowserWindowInfo[] = [...initialWindows];
  let todoFlowTabs: BrowserTabInfo[] = [];
  let openWindowIds: number[] = [];
  let nextTabId = 1000;

  const createTab = vi.fn(
    async ({ windowId, active }: { windowId?: number; url: string; active: boolean }) => {
      const created: BrowserTabInfo = { id: nextTabId++, windowId };
      if (active) {
        todoFlowTabs.push(created);
      }
      return created;
    }
  );

  const focusTab = vi.fn(async (_tabId: number, _windowId?: number) => undefined);

  const manager = createStartupTabManager({
    getTodoFlowUrl: () => 'chrome-extension://test-id/index.html',
    getNormalWindows: async () => windows,
    queryTodoFlowTabs: async () => todoFlowTabs,
    createTab,
    focusTab,
    getOpenWindowIds: async () => [...openWindowIds],
    setOpenWindowIds: async (ids) => {
      openWindowIds = [...ids];
    },
  });

  return {
    manager,
    createTab,
    focusTab,
    setWindows: (next: BrowserWindowInfo[]) => {
      windows = next;
    },
    setTodoFlowTabs: (next: BrowserTabInfo[]) => {
      todoFlowTabs = next;
    },
    getOpenWindowIds: () => [...openWindowIds],
  };
}

describe('startupTabManager', () => {
  it('ignores headless Startup Boost boot (0 windows) and opens 1 tab when user opens first Edge window', async () => {
    const harness = createMockHarness([]);

    const headlessResult = await harness.manager.handleWindowActivity();
    expect(headlessResult).toBe(false);
    expect(harness.createTab).not.toHaveBeenCalled();

    const win101: BrowserWindowInfo = {
      id: 101,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'normal',
    };
    harness.setWindows([win101]);

    const openResult = await harness.manager.handleWindowActivity(win101);
    expect(openResult).toBe(true);
    expect(harness.createTab).toHaveBeenCalledTimes(1);
    expect(harness.createTab).toHaveBeenCalledWith({
      windowId: 101,
      url: 'chrome-extension://test-id/index.html',
      active: true,
    });
  });

  it('re-opens TodoFlow every time user presses X to close Edge and opens Edge again (even if onRemoved was missed)', async () => {
    const win1: BrowserWindowInfo = {
      id: 1,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'maximized',
    };
    const harness = createMockHarness([win1]);

    await harness.manager.handleWindowActivity(win1);
    expect(harness.createTab).toHaveBeenCalledTimes(1);

    // Cycle 1: Normal close with onRemoved
    harness.setWindows([]);
    harness.setTodoFlowTabs([]);
    await harness.manager.handleWindowRemoved(1);
    expect(harness.getOpenWindowIds()).toEqual([]);

    const win2: BrowserWindowInfo = {
      id: 2,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'maximized',
    };
    harness.setWindows([win2]);
    expect(await harness.manager.handleWindowActivity(win2)).toBe(true);
    expect(harness.createTab).toHaveBeenCalledTimes(2);

    // Cycle 2: Service worker slept and missed onRemoved(2), then user opens Window 3
    harness.setTodoFlowTabs([]);
    const win3: BrowserWindowInfo = {
      id: 3,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'maximized',
    };
    harness.setWindows([win3]);
    expect(await harness.manager.handleWindowActivity(win3)).toBe(true);
    expect(harness.createTab).toHaveBeenCalledTimes(3);
  });

  it('prevents duplicate tabs when onStartup, windows.onCreated, onFocusChanged, and tabs.onCreated fire concurrently', async () => {
    const win10: BrowserWindowInfo = {
      id: 10,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'normal',
    };
    const harness = createMockHarness([win10]);

    const results = await Promise.all([
      harness.manager.handleWindowActivity(),
      harness.manager.handleWindowActivity(win10),
      harness.manager.handleWindowActivity(),
      harness.manager.handleWindowActivity(),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(harness.createTab).toHaveBeenCalledTimes(1);
  });

  it('does NOT open TodoFlow on Ctrl+T, Alt+Tab, second window (Ctrl+N), closing 1 of 2 windows, or InPrivate', async () => {
    const win1: BrowserWindowInfo = {
      id: 1,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'normal',
    };
    const harness = createMockHarness([win1]);
    await harness.manager.handleWindowActivity(win1);
    expect(harness.createTab).toHaveBeenCalledTimes(1);

    // User closes TodoFlow tab and presses Ctrl+T / Alt+Tab inside Window 1
    harness.setTodoFlowTabs([]);
    expect(await harness.manager.handleWindowActivity()).toBe(false);
    expect(harness.createTab).toHaveBeenCalledTimes(1);

    // User presses Ctrl+N to open Window 2
    const win2: BrowserWindowInfo = {
      id: 2,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'normal',
    };
    harness.setWindows([win1, win2]);
    expect(await harness.manager.handleWindowActivity(win2)).toBe(false);
    expect(harness.createTab).toHaveBeenCalledTimes(1);

    // User closes Window 1 while keeping Window 2 open, then Alt+Tabs to Window 2
    harness.setWindows([win2]);
    await harness.manager.handleWindowRemoved(1);
    expect(await harness.manager.handleWindowActivity()).toBe(false);
    expect(harness.createTab).toHaveBeenCalledTimes(1);

    // User closes Window 2 too, then opens InPrivate window
    harness.setWindows([{ id: 9, type: 'normal', incognito: true, focused: true, state: 'normal' }]);
    await harness.manager.handleWindowRemoved(2);
    expect(
      await harness.manager.handleWindowActivity({
        id: 9,
        type: 'normal',
        incognito: true,
        focused: true,
        state: 'normal',
      })
    ).toBe(false);
    expect(harness.createTab).toHaveBeenCalledTimes(1);
  });

  it('waits for minimized background window to become visible before opening TodoFlow', async () => {
    const prewarmed: BrowserWindowInfo = {
      id: 50,
      type: 'normal',
      incognito: false,
      focused: false,
      state: 'minimized',
    };
    const harness = createMockHarness([prewarmed]);

    expect(await harness.manager.handleWindowActivity(prewarmed)).toBe(false);
    expect(harness.createTab).not.toHaveBeenCalled();

    // User clicks Edge icon -> Window 50 un-minimizes and focuses
    harness.setWindows([{ ...prewarmed, focused: true, state: 'maximized' }]);
    expect(await harness.manager.handleWindowActivity()).toBe(true);
    expect(harness.createTab).toHaveBeenCalledTimes(1);
  });

  it('focuses existing restored TodoFlow tab instead of creating a duplicate on session restore', async () => {
    const win5: BrowserWindowInfo = {
      id: 5,
      type: 'normal',
      incognito: false,
      focused: true,
      state: 'normal',
    };
    const harness = createMockHarness([win5]);
    harness.setTodoFlowTabs([{ id: 77, windowId: 5 }]);

    const created = await harness.manager.handleWindowActivity(win5);
    expect(created).toBe(false);
    expect(harness.createTab).not.toHaveBeenCalled();
    expect(harness.focusTab).toHaveBeenCalledWith(77, 5);
  });
});
