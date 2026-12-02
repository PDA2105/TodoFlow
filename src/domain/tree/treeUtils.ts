import type { TodoItem } from '../entities/TodoItem';

export interface TodoTreeNode {
  item: TodoItem;
  children: TodoTreeNode[];
  depth: number;
  progress: number | null;
}

/**
 * Computes recursive progress percentage for a task across all active descendants.
 * Returns null for leaf tasks (0 active children).
 */
export function calcProgress(taskId: string, allActiveTodos: TodoItem[]): number | null {
  const childrenByParent = new Map<string, TodoItem[]>();
  for (const todo of allActiveTodos) {
    if (todo.isDeleted || todo.parentId === null) continue;
    const list = childrenByParent.get(todo.parentId);
    if (list) {
      list.push(todo);
    } else {
      childrenByParent.set(todo.parentId, [todo]);
    }
  }

  const directChildren = childrenByParent.get(taskId);
  if (!directChildren || directChildren.length === 0) {
    return null;
  }

  let total = 0;
  let done = 0;
  const queue = [...directChildren];
  const visited = new Set<string>([taskId]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current.id)) continue;
    visited.add(current.id);

    total += 1;
    if (current.status === 'done') {
      done += 1;
    }

    const sub = childrenByParent.get(current.id);
    if (sub) {
      for (const child of sub) {
        if (!visited.has(child.id)) {
          queue.push(child);
        }
      }
    }
  }

  return total === 0 ? null : Math.round((done / total) * 100);
}

/**
 * Returns true if reparenting `movingTaskId` under `targetParentId` would create a cycle.
 */
export function detectCycle(
  movingTaskId: string,
  targetParentId: string | null,
  allTodos: TodoItem[]
): boolean {
  if (targetParentId === null) {
    return false;
  }
  if (movingTaskId === targetParentId) {
    return true;
  }

  const byId = new Map<string, TodoItem>();
  for (const todo of allTodos) {
    byId.set(todo.id, todo);
  }

  let currentId: string | null = targetParentId;
  const visited = new Set<string>();

  while (currentId !== null) {
    if (currentId === movingTaskId) {
      return true;
    }
    if (visited.has(currentId)) {
      return true;
    }
    visited.add(currentId);
    currentId = byId.get(currentId)?.parentId ?? null;
  }

  return false;
}

/**
 * Builds a hierarchical tree from flat TodoItem[], excluding soft-deleted records.
 */
export function buildTodoTree(
  todos: TodoItem[],
  options?: { includeDeleted?: boolean }
): TodoTreeNode[] {
  const active = options?.includeDeleted ? [...todos] : todos.filter((t) => !t.isDeleted);
  const childrenByParent = new Map<string | null, TodoItem[]>();

  for (const todo of active) {
    const key = todo.parentId;
    const list = childrenByParent.get(key);
    if (list) {
      list.push(todo);
    } else {
      childrenByParent.set(key, [todo]);
    }
  }

  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  }

  const activeIds = new Set(active.map((t) => t.id));
  const visited = new Set<string>();

  function buildBranch(parentId: string | null, depth: number): TodoTreeNode[] {
    const items = childrenByParent.get(parentId) ?? [];
    return items
      .filter((item) => !visited.has(item.id))
      .map((item) => {
        visited.add(item.id);
        const children = buildBranch(item.id, depth + 1);
        return {
          item,
          children,
          depth,
          progress: calcProgress(item.id, active),
        };
      });
  }

  const roots = buildBranch(null, 0);

  // Include orphaned active tasks (whose parent was deleted or missing) at root level
  for (const todo of active) {
    if (!visited.has(todo.id) && (todo.parentId === null || !activeIds.has(todo.parentId))) {
      visited.add(todo.id);
      const children = buildBranch(todo.id, 1);
      roots.push({
        item: todo,
        children,
        depth: 0,
        progress: calcProgress(todo.id, active),
      });
    }
  }

  return roots;
}

export function flattenTodoTree(nodes: TodoTreeNode[]): TodoTreeNode[] {
  const result: TodoTreeNode[] = [];
  function walk(list: TodoTreeNode[]) {
    for (const node of list) {
      result.push(node);
      if (node.children.length > 0) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return result;
}

/**
 * Propagates parent status updates when a child task changes status:
 * - All active children 'done' => parent becomes 'done'
 * - Any active child !== 'done' and parent was 'done' => parent becomes 'in_progress'
 * Returns only the TodoItem records that were modified.
 */
export function syncParentStatusChain(
  changedTaskId: string,
  allTodos: TodoItem[],
  now = Date.now()
): TodoItem[] {
  const byId = new Map<string, TodoItem>();
  for (const todo of allTodos) {
    byId.set(todo.id, todo);
  }

  const modified: TodoItem[] = [];
  let current = byId.get(changedTaskId);
  const visited = new Set<string>();

  while (current && current.parentId !== null) {
    const parentId = current.parentId;
    if (visited.has(parentId)) break;
    visited.add(parentId);

    const parent = byId.get(parentId);
    if (!parent || parent.isDeleted) break;

    const activeChildren = Array.from(byId.values()).filter(
      (t) => !t.isDeleted && t.parentId === parentId
    );
    if (activeChildren.length === 0) break;

    const allDone = activeChildren.every((c) => c.status === 'done');
    let nextStatus = parent.status;
    if (allDone && parent.status !== 'done') {
      nextStatus = 'done';
    } else if (!allDone && parent.status === 'done') {
      nextStatus = 'in_progress';
    }

    if (nextStatus !== parent.status) {
      const updatedParent: TodoItem = {
        ...parent,
        status: nextStatus,
        updatedAt: now,
      };
      byId.set(parentId, updatedParent);
      modified.push(updatedParent);
      current = updatedParent;
    } else {
      break;
    }
  }

  return modified;
}

export function computeFractionalOrder(
  prevOrder: number | undefined,
  nextOrder: number | undefined
): number {
  if (prevOrder !== undefined && nextOrder !== undefined) {
    return (prevOrder + nextOrder) / 2;
  }
  if (prevOrder !== undefined) {
    return prevOrder + 1000;
  }
  if (nextOrder !== undefined) {
    return nextOrder - 1000;
  }
  return 1000;
}

const ONE_DAY_MS = 86_400_000;

/**
 * Promotes active 'todo' tasks with deadline <= 24h remaining to 'in_progress'.
 * Returns only the modified TodoItem records.
 */
export function promoteDueSoonTasks(todos: TodoItem[], now = Date.now()): TodoItem[] {
  const promoted: TodoItem[] = [];
  for (const todo of todos) {
    if (
      !todo.isDeleted &&
      todo.status === 'todo' &&
      todo.deadline !== null &&
      todo.deadline - now <= ONE_DAY_MS
    ) {
      promoted.push({
        ...todo,
        status: 'in_progress',
        updatedAt: now,
      });
    }
  }
  return promoted;
}
