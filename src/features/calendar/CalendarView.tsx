import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { ChevronDown, ChevronLeft, ChevronRight, GripVertical } from 'lucide-react';
import { useMemo, useState } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem } from '../../domain/entities/TodoItem';
import { getWeekDays, setLocalTime1800 } from '../../domain/tree/calendarUtils';
import { isSameLocalDay } from '../../domain/tree/filterUtils';

function DraggableCalendarTask({
  item,
  isSelected,
  onSelect,
}: {
  item: TodoItem;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(item.id)}
      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-900 border text-xs cursor-pointer ${
        isDragging ? 'opacity-50 z-20' : ''
      } ${
        isSelected
          ? 'border-blue-500 text-blue-200'
          : 'border-slate-800 text-slate-200 hover:border-slate-700'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="text-slate-400 hover:text-slate-200 cursor-grab shrink-0"
        aria-label="Kéo vào ngày"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <span className={`truncate ${item.status === 'done' ? 'line-through text-slate-400' : ''}`}>
        {item.title}
      </span>
    </div>
  );
}

function DayColumn({
  day,
  items,
  isToday,
  selectedId,
  onSelect,
}: {
  day: Date;
  items: TodoItem[];
  isToday: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const dayKey = `day-${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
  const { setNodeRef, isOver } = useDroppable({ id: dayKey, data: { day } });

  const weekdayLabels = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const label = weekdayLabels[day.getDay()] ?? '';

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border p-2.5 min-h-[240px] transition-colors ${
        isOver
          ? 'border-blue-500 bg-blue-950/20'
          : isToday
            ? 'border-blue-500/40 bg-slate-900/70'
            : 'border-slate-800 bg-slate-900/40'
      }`}
    >
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800">
        <span className={`text-xs font-semibold ${isToday ? 'text-blue-400' : 'text-slate-300'}`}>
          {label}
        </span>
        <span className="text-xs text-slate-400 tabular-nums">
          {String(day.getDate()).padStart(2, '0')}/{String(day.getMonth() + 1).padStart(2, '0')}
        </span>
      </div>

      <div className="space-y-1.5 flex-1">
        {items.map((item) => (
          <DraggableCalendarTask
            key={item.id}
            item={item}
            isSelected={selectedId === item.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

interface CalendarViewProps {
  todos: TodoItem[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<TodoItem>) => Promise<void>;
}

export function CalendarView({
  todos,
  now,
  selectedId,
  onSelect,
  onUpdateTask,
}: CalendarViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [trayOpen, setTrayOpen] = useState(true);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const weekDays = useMemo(() => getWeekDays(weekOffset, now), [weekOffset, now]);

  const unscheduled = useMemo(
    () => todos.filter((t) => t.deadline === null && t.status !== 'done'),
    [todos]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const day = over.data.current?.day as Date | undefined;
    if (!day) return;

    const newDeadline = setLocalTime1800(day);
    void onUpdateTask(String(active.id), { deadline: newDeadline });
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="p-5 space-y-4 h-full overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Tuần trước
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Tuần này
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:bg-slate-800 inline-flex items-center gap-1"
            >
              Tuần sau
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const dayItems = todos.filter(
              (t) => t.deadline !== null && isSameLocalDay(t.deadline, day.getTime())
            );
            return (
              <DayColumn
                key={day.toISOString()}
                day={day}
                items={dayItems}
                isToday={isSameLocalDay(day.getTime(), now)}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
          <button
            type="button"
            onClick={() => setTrayOpen((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider"
          >
            {trayOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <span>
              {UI_TEXT.deadline.unscheduledTitle} ({unscheduled.length})
            </span>
          </button>

          {trayOpen && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {unscheduled.map((item) => (
                <div key={item.id} className="w-56">
                  <DraggableCalendarTask
                    item={item}
                    isSelected={selectedId === item.id}
                    onSelect={onSelect}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DndContext>
  );
}
