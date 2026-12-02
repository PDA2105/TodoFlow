import { describe, expect, it } from 'vitest';
import { createTodoItem } from '../entities/TodoItem';
import { formatDeadlineBadge, getWeekDays, setLocalTime1800 } from './calendarUtils';
import { countSmartFilters, filterTodos } from './filterUtils';
import {
  buildTodoTree,
  calcProgress,
  computeFractionalOrder,
  detectCycle,
  promoteDueSoonTasks,
  syncParentStatusChain,
} from './treeUtils';

describe('treeUtils', () => {
  it('calculates recursive calcProgress and ignores soft-deleted items', () => {
    const parent = createTodoItem({ title: 'Parent' });
    const c1 = createTodoItem({ parentId: parent.id, title: 'C1', status: 'done' });
    const c2 = createTodoItem({ parentId: parent.id, title: 'C2', status: 'todo' });
    const gc1 = createTodoItem({ parentId: c2.id, title: 'GC1', status: 'done' });
    const deleted = {
      ...createTodoItem({ parentId: parent.id, title: 'Deleted', status: 'todo' }),
      isDeleted: true,
    };

    const all = [parent, c1, c2, gc1, deleted];
    // Active descendants of parent: c1 (done), c2 (todo), gc1 (done) => 2/3 = 67%
    expect(calcProgress(parent.id, all)).toBe(67);
    // Leaf task returns null
    expect(calcProgress(c1.id, all)).toBeNull();
  });

  it('detects cycles when reparenting a parent under itself or its descendant', () => {
    const root = createTodoItem({ title: 'Root' });
    const child = createTodoItem({ parentId: root.id, title: 'Child' });
    const grandchild = createTodoItem({ parentId: child.id, title: 'Grandchild' });
    const other = createTodoItem({ title: 'Other' });

    const all = [root, child, grandchild, other];
    expect(detectCycle(root.id, root.id, all)).toBe(true);
    expect(detectCycle(root.id, grandchild.id, all)).toBe(true);
    expect(detectCycle(root.id, other.id, all)).toBe(false);
    expect(detectCycle(child.id, null, all)).toBe(false);
  });

  it('syncs parent status to done when all children are done and reverts to in_progress otherwise', () => {
    const parent = createTodoItem({ title: 'Parent', status: 'todo' });
    const c1 = createTodoItem({ parentId: parent.id, title: 'C1', status: 'done' });
    const c2 = createTodoItem({ parentId: parent.id, title: 'C2', status: 'done' });

    const updatesToDone = syncParentStatusChain(c2.id, [parent, c1, c2], 1000);
    expect(updatesToDone).toHaveLength(1);
    expect(updatesToDone[0]?.status).toBe('done');

    const parentDone = { ...parent, status: 'done' as const };
    const c2Undone = { ...c2, status: 'todo' as const };
    const updatesToInProgress = syncParentStatusChain(c2Undone.id, [parentDone, c1, c2Undone], 2000);
    expect(updatesToInProgress).toHaveLength(1);
    expect(updatesToInProgress[0]?.status).toBe('in_progress');
  });

  it('builds sorted tree and computes fractional order', () => {
    const p2 = createTodoItem({ title: 'Second', order: 2000 });
    const p1 = createTodoItem({ title: 'First', order: 1000 });
    const tree = buildTodoTree([p2, p1]);
    expect(tree.map((n) => n.item.title)).toEqual(['First', 'Second']);
    expect(computeFractionalOrder(1000, 2000)).toBe(1500);
  });

  it('promotes todo tasks with <= 24h deadline to in_progress', () => {
    const now = 1_700_000_000_000;
    const dueSoonTodo = createTodoItem({
      title: 'Due soon',
      status: 'todo',
      deadline: now + 3_600_000,
    });
    const farTodo = createTodoItem({
      title: 'Far future',
      status: 'todo',
      deadline: now + 3 * 86_400_000,
    });
    const doneDueSoon = createTodoItem({
      title: 'Already done',
      status: 'done',
      deadline: now + 3_600_000,
    });

    const promoted = promoteDueSoonTasks([dueSoonTodo, farTodo, doneDueSoon], now);
    expect(promoted).toHaveLength(1);
    expect(promoted[0]?.id).toBe(dueSoonTodo.id);
    expect(promoted[0]?.status).toBe('in_progress');
  });
});

describe('filterUtils', () => {
  it('applies all 5 smart filters accurately and matches NFD Vietnamese search', () => {
    const now = new Date(2026, 5, 10, 10, 0, 0).getTime(); // June 10, 2026 10:00
    const todayDone = createTodoItem({
      title: 'Báo cáo ngày',
      status: 'done',
      deadline: new Date(2026, 5, 10, 17, 0, 0).getTime(),
      now,
    });
    const dueSoon = createTodoItem({
      title: 'Họp nhóm',
      status: 'todo',
      deadline: now + 3_600_000,
      now,
    });
    const overdue = createTodoItem({
      title: 'Nộp thuế',
      status: 'in_progress',
      deadline: now - 3_600_000,
      now,
    });
    const withAttachment = createTodoItem({
      title: 'Ảnh lỗi',
      attachmentIds: [crypto.randomUUID()],
      now,
    });

    const all = [todayDone, dueSoon, overdue, withAttachment];
    const counts = countSmartFilters(all, now);
    expect(counts).toEqual({
      all: 4,
      today: 3, // todayDone, dueSoon, overdue are all on June 10
      due_soon: 1,
      overdue: 1,
      has_attachments: 1,
    });

    // NFD search for "Báo cáo"
    const nfdQuery = 'ba\u0301o ca\u0301o';
    const searched = filterTodos(all, 'all', nfdQuery, null, now);
    expect(searched.map((t) => t.id)).toEqual([todayDone.id]);
  });
});

describe('calendarUtils', () => {
  it('returns 7 Monday-Sunday days and assigns 18:00 local time', () => {
    const now = new Date(2026, 5, 10, 10, 0, 0).getTime(); // Wednesday
    const days = getWeekDays(0, now);
    expect(days).toHaveLength(7);
    expect(days[0]?.getDay()).toBe(1); // Monday
    expect(days[6]?.getDay()).toBe(0); // Sunday

    const ts1800 = setLocalTime1800(days[0]!);
    const d = new Date(ts1800);
    expect(d.getHours()).toBe(18);
    expect(d.getMinutes()).toBe(0);
  });

  it('formats overdue and due_soon deadline badges', () => {
    const now = 1_700_000_000_000;
    const overdue = formatDeadlineBadge(now - 2 * 86_400_000, 'todo', now);
    expect(overdue?.tone).toBe('overdue');

    const dueSoon = formatDeadlineBadge(now + 3_665_000, 'todo', now, true);
    expect(dueSoon?.tone).toBe('due_soon');
    expect(dueSoon?.text).toContain('01:01:05');
  });
});
