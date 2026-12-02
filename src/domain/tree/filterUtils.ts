import type { SmartFilter } from '../../types/view';
import type { TodoItem } from '../entities/TodoItem';

const ONE_DAY_MS = 86_400_000;

export function isSameLocalDay(tsA: number, tsB: number): boolean {
  const a = new Date(tsA);
  const b = new Date(tsB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function matchesSmartFilter(
  item: TodoItem,
  filter: SmartFilter,
  now = Date.now()
): boolean {
  if (item.isDeleted) {
    return false;
  }

  switch (filter) {
    case 'all':
      return true;
    case 'today':
      return item.deadline !== null && isSameLocalDay(item.deadline, now);
    case 'due_soon':
      return (
        item.status !== 'done' &&
        item.deadline !== null &&
        item.deadline > now &&
        item.deadline - now <= ONE_DAY_MS
      );
    case 'overdue':
      return item.status !== 'done' && item.deadline !== null && item.deadline <= now;
    case 'has_attachments':
      return item.attachmentIds.length > 0;
  }
}

export function filterTodos(
  todos: TodoItem[],
  filter: SmartFilter,
  searchQuery: string,
  selectedTag: string | null,
  now = Date.now()
): TodoItem[] {
  const normalizedQuery = searchQuery.normalize('NFC').trim().toLowerCase();
  const normalizedTag = selectedTag ? selectedTag.normalize('NFC').trim() : null;

  return todos.filter((item) => {
    if (!matchesSmartFilter(item, filter, now)) {
      return false;
    }

    if (normalizedTag !== null && item.tag !== normalizedTag) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const titleMatch = item.title.normalize('NFC').toLowerCase().includes(normalizedQuery);
      const tagMatch =
        item.tag !== null && item.tag.normalize('NFC').toLowerCase().includes(normalizedQuery);
      const noteMatch = item.note.normalize('NFC').toLowerCase().includes(normalizedQuery);
      if (!titleMatch && !tagMatch && !noteMatch) {
        return false;
      }
    }

    return true;
  });
}

export function countSmartFilters(
  todos: TodoItem[],
  now = Date.now()
): Record<SmartFilter, number> {
  const counts: Record<SmartFilter, number> = {
    all: 0,
    today: 0,
    due_soon: 0,
    overdue: 0,
    has_attachments: 0,
  };

  for (const item of todos) {
    if (item.isDeleted) continue;
    counts.all += 1;
    if (matchesSmartFilter(item, 'today', now)) counts.today += 1;
    if (matchesSmartFilter(item, 'due_soon', now)) counts.due_soon += 1;
    if (matchesSmartFilter(item, 'overdue', now)) counts.overdue += 1;
    if (matchesSmartFilter(item, 'has_attachments', now)) counts.has_attachments += 1;
  }

  return counts;
}
