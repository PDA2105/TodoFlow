import type { TodoItem } from '../../domain/entities/TodoItem';

export interface NotificationPayload {
  title: string;
  message: string;
  notifiedUpdates: Record<string, number>;
}

/**
 * Evaluates overdue unnotified tasks and consolidates >= 2 tasks into a single
 * summary notification (Anti-Notification Storm).
 */
export function evaluateOverdueNotifications(
  todos: TodoItem[],
  notifiedMap: Record<string, number>,
  now = Date.now()
): NotificationPayload | null {
  const overdueUnnotified = todos.filter((t) => {
    if (t.isDeleted || t.status === 'done' || t.deadline === null) {
      return false;
    }
    if (t.deadline > now) {
      return false;
    }
    return notifiedMap[t.id] !== t.deadline;
  });

  if (overdueUnnotified.length === 0) {
    return null;
  }

  const notifiedUpdates: Record<string, number> = { ...notifiedMap };
  for (const task of overdueUnnotified) {
    if (task.deadline !== null) {
      notifiedUpdates[task.id] = task.deadline;
    }
  }

  if (overdueUnnotified.length >= 2) {
    return {
      title: 'TodoFlow — Công việc quá hạn',
      message: `Bạn có ${overdueUnnotified.length} công việc đã quá hạn cần xử lý.`,
      notifiedUpdates,
    };
  }

  const single = overdueUnnotified[0]!;
  return {
    title: 'TodoFlow — Công việc quá hạn',
    message: single.title,
    notifiedUpdates,
  };
}
