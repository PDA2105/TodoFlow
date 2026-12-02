import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useMemo, useState } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem } from '../../domain/entities/TodoItem';
import { buildTodoTree, type TodoTreeNode } from '../../domain/tree/treeUtils';
import { TreeRow } from './TreeRow';

interface TreeViewProps {
  todos: TodoItem[];
  allTodos: TodoItem[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleDone: (id: string) => void;
  onAddSubtask: (parentId: string) => void;
  onReorderOrReparent: (
    movingId: string,
    targetParentId: string | null,
    prevOrder: number | undefined,
    nextOrder: number | undefined
  ) => Promise<boolean>;
}

export function TreeView({
  todos,
  allTodos,
  now,
  selectedId,
  onSelect,
  onToggleDone,
  onAddSubtask,
  onReorderOrReparent,
}: TreeViewProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const visibleNodes = useMemo(() => {
    const tree = buildTodoTree(todos);
    const flat: TodoTreeNode[] = [];

    function walk(nodes: TodoTreeNode[]) {
      for (const node of nodes) {
        flat.push(node);
        if (!collapsedIds.has(node.item.id) && node.children.length > 0) {
          walk(node.children);
        }
      }
    }
    walk(tree);
    return flat;
  }, [todos, collapsedIds]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const movingId = String(active.id);
    const overId = String(over.id);
    const overItem = allTodos.find((t) => t.id === overId);
    if (!overItem) return;

    const targetParentId = overItem.parentId;
    const siblings = allTodos
      .filter((t) => !t.isDeleted && t.parentId === targetParentId && t.id !== movingId)
      .sort((a, b) => a.order - b.order);

    const overIndex = siblings.findIndex((t) => t.id === overId);
    const movingIndex = visibleNodes.findIndex((n) => n.item.id === movingId);
    const targetVisibleIndex = visibleNodes.findIndex((n) => n.item.id === overId);

    const insertAfter = movingIndex !== -1 && targetVisibleIndex > movingIndex;
    const prevOrder = insertAfter ? siblings[overIndex]?.order : siblings[overIndex - 1]?.order;
    const nextOrder = insertAfter ? siblings[overIndex + 1]?.order : siblings[overIndex]?.order;

    void onReorderOrReparent(movingId, targetParentId, prevOrder, nextOrder);
  };

  if (visibleNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
        <p className="text-base font-medium text-slate-200">{UI_TEXT.emptyStates.noTasksTitle}</p>
        <p className="text-sm text-slate-400 mt-1 max-w-md">{UI_TEXT.emptyStates.noTasksDesc}</p>
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext
        items={visibleNodes.map((n) => n.item.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="divide-y divide-slate-900">
          {visibleNodes.map((node) => (
            <TreeRow
              key={node.item.id}
              node={node}
              now={now}
              isSelected={selectedId === node.item.id}
              isCollapsed={collapsedIds.has(node.item.id)}
              onToggleCollapse={toggleCollapse}
              onSelect={onSelect}
              onToggleDone={onToggleDone}
              onAddSubtask={onAddSubtask}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
