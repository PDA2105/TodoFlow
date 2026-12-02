import { Plus, Search } from 'lucide-react';
import type { RefObject } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import { formatLocal24hClock, formatLocalDateVi } from '../../domain/tree/calendarUtils';

interface WorkspaceHeaderProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  now: number;
  doneCount: number;
  totalCount: number;
  onOpenNewTask: () => void;
}

export function WorkspaceHeader({
  searchInputRef,
  searchQuery,
  onSearchChange,
  now,
  doneCount,
  totalCount,
  onOpenNewTask,
}: WorkspaceHeaderProps) {
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  return (
    <header className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/90">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={UI_TEXT.actions.searchPlaceholder}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="hidden md:flex items-center gap-3 text-sm text-slate-300 whitespace-nowrap">
          <span className="font-semibold text-slate-100 tabular-nums">
            {formatLocal24hClock(now)}
          </span>
          <span className="text-slate-600">•</span>
          <span>{formatLocalDateVi(now)}</span>
          <span className="text-slate-600">•</span>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 tabular-nums">
            {doneCount}/{totalCount} ({progressPct}%)
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{UI_TEXT.actions.addTask}</span>
        </button>
      </div>
    </header>
  );
}
