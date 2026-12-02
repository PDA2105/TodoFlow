import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, ChevronDown, ChevronRight, GripVertical, Paperclip, Plus } from 'lucide-react';
import { memo } from 'react';
import { DeadlineBadge } from '../../components/DeadlineBadge';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoTreeNode } from '../../domain/tree/treeUtils';

interface TreeRowProps {
  node: TodoTreeNode;
  now: number;
  isSelected: boolean;
  isCollapsed: boolean;
  onToggleCollapse: (id: string) => void;
  onSelect: (id: string) => void;
  onToggleDone: (id: string) => void;
  onAddSubtask: (parentId: string) => void;
}

export const TreeRow = memo(function TreeRow({
  node,
  now,
  isSelected,
  isCollapsed,
  onToggleCollapse,
  onSelect,
  onToggleDone,
  onAddSubtask,
}: TreeRowProps) {
  const { item, children, depth, progress } = node;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    data: { type: 'tree-item', item },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    paddingLeft: `${12 + Math.min(depth, 6) * 20}px`,
  };

  const hasChildren = children.length > 0;
  const isDone = item.status === 'done';

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(item.id)}
      className={`group flex items-center justify-between gap-2 pr-3 py-2 border-b border-slate-800/70 cursor-pointer transition-colors ${
        isDragging ? 'opacity-50 bg-slate-800' : ''
      } ${
        isSelected
          ? 'bg-blue-600/15 border-l-2 border-l-blue-500'
          : 'hover:bg-slate-900/90'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="text-slate-400 hover:text-slate-200 cursor-grab active:cursor-grabbing p-0.5 shrink-0"
          aria-label="Kéo để sắp xếp"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(item.id);
            }}
            className="text-slate-400 hover:text-slate-200 p-0.5 shrink-0"
            aria-label="Thu gọn hoặc mở rộng"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone(item.id);
          }}
          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
            isDone
              ? 'bg-blue-600 border-blue-500 text-white'
              : 'border-slate-500 hover:border-blue-400'
          }`}
          aria-label={UI_TEXT.status.done}
        >
          {isDone && <Check className="w-3 h-3" />}
        </button>

        <span
          className={`text-sm truncate ${
            isDone ? 'line-through text-slate-400' : 'text-slate-100'
          }`}
        >
          {item.title}
        </span>

        {progress !== null && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0 ml-1">
            <div className="w-14 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-300 tabular-nums">{progress}%</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {item.attachmentIds.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-300">
            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
            {item.attachmentIds.length}
          </span>
        )}

        {item.tag && (
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 max-w-[110px] truncate">
            {item.tag}
          </span>
        )}

        <DeadlineBadge deadline={item.deadline} status={item.status} now={now} />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddSubtask(item.id);
          }}
          title={UI_TEXT.actions.addSubtask}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-opacity"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});
