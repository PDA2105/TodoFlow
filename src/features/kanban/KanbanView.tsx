import {
  DndContext,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Paperclip } from 'lucide-react';
import { memo, useMemo } from 'react';
import { DeadlineBadge } from '../../components/DeadlineBadge';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem, TodoStatus } from '../../domain/entities/TodoItem';
import { computeFractionalOrder } from '../../domain/tree/treeUtils';

interface KanbanCardProps {
  item: TodoItem;
  parentTitle: string | null;
  now: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const KanbanCard = memo(function KanbanCard({
  item,
  parentTitle,
  now,
  isSelected,
  onSelect,
}: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    data: { type: 'kanban-card', item },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(item.id)}
      className={`p-3 rounded-lg bg-slate-900 border cursor-pointer space-y-2 transition-colors ${
        isDragging ? 'opacity-50' : ''
      } ${
        isSelected
          ? 'border-blue-500 bg-blue-600/10'
          : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="text-slate-400 hover:text-slate-200 cursor-grab active:cursor-grabbing mt-0.5 shrink-0"
          aria-label="Kéo thẻ Kanban"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <div className="min-w-0 flex-1">
          {parentTitle && (
            <p className="text-[11px] text-slate-400 truncate mb-0.5">↳ {parentTitle}</p>
          )}
          <p
            className={`text-sm font-medium ${
              item.status === 'done' ? 'line-through text-slate-400' : 'text-slate-100'
            }`}
          >
            {item.title}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap pl-6">
        <div className="flex items-center gap-1.5">
          {item.tag && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              {item.tag}
            </span>
          )}
          {item.attachmentIds.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-300">
              <Paperclip className="w-3 h-3 text-slate-400" />
              {item.attachmentIds.length}
            </span>
          )}
        </div>
        <DeadlineBadge deadline={item.deadline} status={item.status} now={now} />
      </div>
    </div>
  );
});

function KanbanColumn({
  status,
  title,
  items,
  parentTitleById,
  now,
  selectedId,
  onSelect,
}: {
  status: TodoStatus;
  title: string;
  items: TodoItem[];
  parentTitleById: Map<string, string>;
  now: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${status}` });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 min-w-[260px] flex flex-col rounded-xl bg-slate-900/50 border p-3 transition-colors ${
        isOver ? 'border-blue-500/60 bg-blue-950/15' : 'border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
          {items.length}
        </span>
      </div>

      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5 flex-1 overflow-y-auto min-h-[120px]">
          {items.map((item) => (
            <KanbanCard
              key={item.id}
              item={item}
              parentTitle={
                item.parentId ? (parentTitleById.get(item.parentId) ?? null) : null
              }
              now={now}
              isSelected={selectedId === item.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

interface KanbanViewProps {
  todos: TodoItem[];
  allTodos: TodoItem[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<TodoItem>) => Promise<void>;
}

export function KanbanView({
  todos,
  allTodos,
  now,
  selectedId,
  onSelect,
  onUpdateTask,
}: KanbanViewProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const parentTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of allTodos) {
      map.set(t.id, t.title);
    }
    return map;
  }, [allTodos]);

  const grouped = useMemo(() => {
    const sorted = [...todos].sort((a, b) => a.order - b.order);
    return {
      todo: sorted.filter((t) => t.status === 'todo'),
      in_progress: sorted.filter((t) => t.status === 'in_progress'),
      done: sorted.filter((t) => t.status === 'done'),
    };
  }, [todos]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const movingId = String(active.id);
    const overId = String(over.id);

    let targetStatus: TodoStatus | null = null;
    if (overId.startsWith('col-')) {
      targetStatus = overId.replace('col-', '') as TodoStatus;
    } else {
      const overItem = todos.find((t) => t.id === overId);
      if (overItem) targetStatus = overItem.status;
    }

    if (!targetStatus) return;

    const targetList = grouped[targetStatus].filter((t) => t.id !== movingId);
    const overIndex = overId.startsWith('col-')
      ? targetList.length
      : Math.max(0, targetList.findIndex((t) => t.id === overId));

    const prevOrder = targetList[overIndex - 1]?.order;
    const nextOrder = targetList[overIndex]?.order;
    const newOrder = computeFractionalOrder(prevOrder, nextOrder);

    void onUpdateTask(movingId, { status: targetStatus, order: newOrder });
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 p-5 h-full overflow-x-auto">
        <KanbanColumn
          status="todo"
          title={UI_TEXT.status.todo}
          items={grouped.todo}
          parentTitleById={parentTitleById}
          now={now}
          selectedId={selectedId}
          onSelect={onSelect}
        />
        <KanbanColumn
          status="in_progress"
          title={UI_TEXT.status.in_progress}
          items={grouped.in_progress}
          parentTitleById={parentTitleById}
          now={now}
          selectedId={selectedId}
          onSelect={onSelect}
        />
        <KanbanColumn
          status="done"
          title={UI_TEXT.status.done}
          items={grouped.done}
          parentTitleById={parentTitleById}
          now={now}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </div>
    </DndContext>
  );
}
