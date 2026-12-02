import type { TodoStatus } from '../domain/entities/TodoItem';
import { formatDeadlineBadge } from '../domain/tree/calendarUtils';

interface DeadlineBadgeProps {
  deadline: number | null;
  status: TodoStatus;
  now: number;
  includeSeconds?: boolean;
}

export function DeadlineBadge({
  deadline,
  status,
  now,
  includeSeconds = false,
}: DeadlineBadgeProps) {
  const info = formatDeadlineBadge(deadline, status, now, includeSeconds);
  if (!info) return null;

  const toneClass =
    info.tone === 'overdue'
      ? 'bg-red-500/15 text-red-400 border-red-500/30'
      : info.tone === 'due_soon'
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-slate-800 text-slate-300 border-slate-700';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${toneClass}`}
    >
      {info.text}
    </span>
  );
}
