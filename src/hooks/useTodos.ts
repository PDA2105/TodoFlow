import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UI_TEXT } from '../constants/i18n';
import { createTodoItem, type TodoItem, type TodoSource, type TodoStatus } from '../domain/entities/TodoItem';
import {
  computeFractionalOrder,
  detectCycle,
  promoteDueSoonTasks,
  syncParentStatusChain,
} from '../domain/tree/treeUtils';
import {
  LocalDexieRepository,
  StorageQuotaError,
} from '../infrastructure/persistence/LocalDexieRepository';
import {
  deleteAttachmentRecord,
  saveWebPAttachment,
} from '../infrastructure/storage/imageCompressor';

export interface UndoState {
  deletedIds: string[];
  label: string;
}

export function useTodos() {
  const repoRef = useRef<LocalDexieRepository | null>(null);
  if (!repoRef.current) {
    repoRef.current = new LocalDexieRepository();
  }
  const repo = repoRef.current;

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [deletedTodos, setDeletedTodos] = useState<TodoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const loadTodos = useCallback(async () => {
    try {
      const [activeItems, deletedItems] = await Promise.all([
        repo.getAllActive(),
        repo.getAllDeleted(),
      ]);
      const promoted = promoteDueSoonTasks(activeItems);
      if (promoted.length > 0) {
        await repo.bulkUpsert(promoted);
        const promotedMap = new Map(promoted.map((p) => [p.id, p]));
        setTodos(activeItems.map((t) => promotedMap.get(t.id) ?? t));
      } else {
        setTodos(activeItems);
      }
      setDeletedTodos(deletedItems);
    } catch {
      setErrorMessage(UI_TEXT.errors.dbSaveFailed);
    } finally {
      setIsLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void loadTodos();
    const promoteInterval = window.setInterval(() => {
      setTodos((prev) => {
        const promoted = promoteDueSoonTasks(prev);
        if (promoted.length === 0) return prev;
        void repo.bulkUpsert(promoted);
        const promotedMap = new Map(promoted.map((p) => [p.id, p]));
        return prev.map((t) => promotedMap.get(t.id) ?? t);
      });
    }, 60_000);

    return () => {
      window.clearInterval(promoteInterval);
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, [loadTodos, repo]);

  const handleDbError = useCallback((err: unknown) => {
    if (err instanceof StorageQuotaError) {
      setErrorMessage(UI_TEXT.errors.storageFull);
    } else {
      setErrorMessage(UI_TEXT.errors.dbSaveFailed);
    }
  }, []);

  const addTask = useCallback(
    async (
      title: string,
      options?: {
        parentId?: string | null;
        tag?: string | null;
        deadline?: number | null;
        status?: TodoStatus;
        note?: string;
        source?: TodoSource;
      }
    ): Promise<TodoItem | null> => {
      const normalized = title.normalize('NFC').trim();
      if (!normalized) return null;

      const siblings = todos.filter(
        (t) => !t.isDeleted && t.parentId === (options?.parentId ?? null)
      );
      const maxOrder = siblings.reduce((max, t) => Math.max(max, t.order), 0);

      const now = Date.now();
      const rawStatus = options?.status ?? 'todo';
      const deadline = options?.deadline ?? null;
      const effectiveStatus: TodoStatus =
        rawStatus === 'todo' && deadline !== null && deadline - now <= 86_400_000
          ? 'in_progress'
          : rawStatus;

      const newItem = createTodoItem({
        title: normalized,
        parentId: options?.parentId ?? null,
        tag: options?.tag ?? null,
        deadline,
        status: effectiveStatus,
        note: options?.note ?? '',
        source: options?.source ?? 'manual',
        order: maxOrder + 1000,
        now,
      });

      setTodos((prev) => [...prev, newItem]);
      try {
        await repo.upsert(newItem);
        return newItem;
      } catch (err) {
        handleDbError(err);
        await loadTodos();
        return null;
      }
    },
    [todos, repo, handleDbError, loadTodos]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TodoItem>) => {
      const existing = todos.find((t) => t.id === id);
      if (!existing) return;

      const now = Date.now();
      const nextDeadline = patch.deadline !== undefined ? patch.deadline : existing.deadline;
      const candidateStatus = patch.status ?? existing.status;
      const nextStatus: TodoStatus =
        candidateStatus === 'todo' &&
        nextDeadline !== null &&
        nextDeadline - now <= 86_400_000
          ? 'in_progress'
          : candidateStatus;

      const updated: TodoItem = {
        ...existing,
        ...patch,
        status: nextStatus,
        title:
          patch.title !== undefined
            ? patch.title.normalize('NFC').trim() || existing.title
            : existing.title,
        note: patch.note !== undefined ? patch.note.normalize('NFC') : existing.note,
        tag:
          patch.tag !== undefined
            ? patch.tag
              ? patch.tag.normalize('NFC').trim() || null
              : null
            : existing.tag,
        updatedAt: now,
      };

      const nextList = todos.map((t) => (t.id === id ? updated : t));
      const parentUpdates =
        patch.status !== undefined ? syncParentStatusChain(id, nextList, now) : [];

      const updateMap = new Map<string, TodoItem>([[updated.id, updated]]);
      for (const p of parentUpdates) {
        updateMap.set(p.id, p);
      }

      setTodos((prev) => prev.map((t) => updateMap.get(t.id) ?? t));

      try {
        await repo.bulkUpsert(Array.from(updateMap.values()));
      } catch (err) {
        handleDbError(err);
        await loadTodos();
      }
    },
    [todos, repo, handleDbError, loadTodos]
  );

  const toggleTaskDone = useCallback(
    async (id: string) => {
      const target = todos.find((t) => t.id === id);
      if (!target) return;
      const nextStatus: TodoStatus = target.status === 'done' ? 'todo' : 'done';
      await updateTask(id, { status: nextStatus });
    },
    [todos, updateTask]
  );

  const reparentOrReorderTask = useCallback(
    async (
      movingId: string,
      targetParentId: string | null,
      prevOrder: number | undefined,
      nextOrder: number | undefined
    ): Promise<boolean> => {
      if (detectCycle(movingId, targetParentId, todos)) {
        setErrorMessage(UI_TEXT.errors.cycleDetected);
        return false;
      }

      const newOrder = computeFractionalOrder(prevOrder, nextOrder);
      await updateTask(movingId, {
        parentId: targetParentId,
        order: newOrder,
      });
      return true;
    },
    [todos, updateTask]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const target = todos.find((t) => t.id === id);
      if (!target) return;

      try {
        const deletedIds = await repo.softDeleteCascade(id);
        if (deletedIds.length === 0) return;

        const deletedSet = new Set(deletedIds);
        setTodos((prev) => prev.filter((t) => !deletedSet.has(t.id)));
        void repo.getAllDeleted().then(setDeletedTodos);

        if (undoTimerRef.current !== null) {
          window.clearTimeout(undoTimerRef.current);
        }
        setUndoState({
          deletedIds,
          label: target.title,
        });
        undoTimerRef.current = window.setTimeout(() => {
          setUndoState(null);
          undoTimerRef.current = null;
        }, 5000);
      } catch (err) {
        handleDbError(err);
      }
    },
    [todos, repo, handleDbError]
  );

  const undoDelete = useCallback(async () => {
    if (!undoState) return;
    const ids = undoState.deletedIds;
    setUndoState(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    try {
      await repo.restoreCascade(ids);
      await loadTodos();
    } catch (err) {
      handleDbError(err);
    }
  }, [undoState, repo, loadTodos, handleDbError]);

  const addAttachmentFromBlob = useCallback(
    async (todoId: string, blob: Blob) => {
      const target = todos.find((t) => t.id === todoId);
      if (!target) return;

      try {
        const record = await saveWebPAttachment(todoId, blob);
        await updateTask(todoId, {
          attachmentIds: [...target.attachmentIds, record.id],
        });
      } catch (err) {
        handleDbError(err);
      }
    },
    [todos, updateTask, handleDbError]
  );

  const removeAttachment = useCallback(
    async (todoId: string, attachmentId: string) => {
      const target = todos.find((t) => t.id === todoId);
      if (!target) return;

      try {
        await deleteAttachmentRecord(attachmentId);
        await updateTask(todoId, {
          attachmentIds: target.attachmentIds.filter((id) => id !== attachmentId),
        });
      } catch (err) {
        handleDbError(err);
      }
    },
    [todos, updateTask, handleDbError]
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  const importTodos = useCallback(
    async (items: TodoItem[]) => {
      try {
        await repo.bulkUpsert(items);
        await loadTodos();
      } catch (err) {
        handleDbError(err);
      }
    },
    [repo, loadTodos, handleDbError]
  );

  const purgeOrphans = useCallback(async () => {
    return repo.purgeOrphanAttachments();
  }, [repo]);

  const restoreDeletedTask = useCallback(
    async (id: string) => {
      try {
        const idsToRestore: string[] = [];
        const queue: string[] = [id];
        const visited = new Set<string>();
        while (queue.length > 0) {
          const current = queue.shift()!;
          if (visited.has(current)) continue;
          visited.add(current);
          idsToRestore.push(current);
          for (const t of deletedTodos) {
            if (t.parentId === current && !visited.has(t.id)) {
              queue.push(t.id);
            }
          }
        }
        await repo.restoreCascade(idsToRestore);
        await loadTodos();
      } catch (err) {
        handleDbError(err);
      }
    },
    [deletedTodos, repo, loadTodos, handleDbError]
  );

  const hardDeleteTask = useCallback(
    async (id: string) => {
      try {
        await repo.hardDeleteCascade(id);
        await loadTodos();
      } catch (err) {
        handleDbError(err);
      }
    },
    [repo, loadTodos, handleDbError]
  );

  const restoreAllDeleted = useCallback(async () => {
    if (deletedTodos.length === 0) return;
    try {
      await repo.restoreCascade(deletedTodos.map((t) => t.id));
      await loadTodos();
    } catch (err) {
      handleDbError(err);
    }
  }, [deletedTodos, repo, loadTodos, handleDbError]);

  const hardDeleteAllDeleted = useCallback(async () => {
    if (deletedTodos.length === 0) return;
    try {
      await repo.hardDeleteAllDeleted();
      await loadTodos();
    } catch (err) {
      handleDbError(err);
    }
  }, [deletedTodos.length, repo, loadTodos, handleDbError]);

  const activeTodos = useMemo(() => todos.filter((t) => !t.isDeleted), [todos]);

  return {
    todos: activeTodos,
    deletedTodos,
    isLoading,
    errorMessage,
    undoState,
    clearError,
    addTask,
    updateTask,
    toggleTaskDone,
    reparentOrReorderTask,
    deleteTask,
    undoDelete,
    addAttachmentFromBlob,
    removeAttachment,
    importTodos,
    purgeOrphans,
    restoreDeletedTask,
    hardDeleteTask,
    restoreAllDeleted,
    hardDeleteAllDeleted,
  };
}
