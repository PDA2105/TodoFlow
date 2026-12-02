import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem } from '../../domain/entities/TodoItem';
import type { ITodoRepository } from '../../domain/repositories/ITodoRepository';
import { BACKGROUND_ATTACHMENT_ID } from '../storage/imageCompressor';
import { db, type TodoFlowDatabase } from './TodoFlowDatabase';

export class StorageQuotaError extends Error {
  constructor(message = UI_TEXT.errors.storageFull) {
    super(message);
    this.name = 'StorageQuotaError';
  }
}

function isQuotaExceededError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') {
    return true;
  }
  if (typeof err === 'object' && err !== null && 'name' in err) {
    return (err as { name?: unknown }).name === 'QuotaExceededError';
  }
  return false;
}

function collectDescendantIds(rootId: string, allTodos: TodoItem[]): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const todo of allTodos) {
    if (todo.parentId !== null) {
      const list = childrenByParent.get(todo.parentId);
      if (list) {
        list.push(todo.id);
      } else {
        childrenByParent.set(todo.parentId, [todo.id]);
      }
    }
  }

  const collected: string[] = [];
  const queue: string[] = [rootId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);
    collected.push(currentId);

    const children = childrenByParent.get(currentId);
    if (children) {
      for (const childId of children) {
        if (!visited.has(childId)) {
          queue.push(childId);
        }
      }
    }
  }

  return collected;
}

export class LocalDexieRepository implements ITodoRepository {
  private readonly database: TodoFlowDatabase;

  constructor(database: TodoFlowDatabase = db) {
    this.database = database;
  }

  async getAllActive(): Promise<TodoItem[]> {
    const all = await this.database.todos.toArray();
    return all.filter((item) => !item.isDeleted);
  }

  async getAllDeleted(): Promise<TodoItem[]> {
    const all = await this.database.todos.toArray();
    return all
      .filter((item) => item.isDeleted)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async upsert(item: TodoItem): Promise<void> {
    try {
      await this.database.todos.put(item);
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        throw new StorageQuotaError();
      }
      throw err;
    }
  }

  async bulkUpsert(items: TodoItem[]): Promise<void> {
    try {
      await this.database.todos.bulkPut(items);
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        throw new StorageQuotaError();
      }
      throw err;
    }
  }

  async softDeleteCascade(id: string): Promise<string[]> {
    const now = Date.now();
    return this.database.transaction('rw', this.database.todos, async () => {
      const allTodos = await this.database.todos.toArray();
      const targetExists = allTodos.some((t) => t.id === id && !t.isDeleted);
      if (!targetExists) {
        return [];
      }

      const idsToDelete = collectDescendantIds(id, allTodos);
      const idSet = new Set(idsToDelete);
      const updatedItems = allTodos
        .filter((t) => idSet.has(t.id) && !t.isDeleted)
        .map((t) => ({
          ...t,
          isDeleted: true,
          updatedAt: now,
        }));

      if (updatedItems.length > 0) {
        await this.database.todos.bulkPut(updatedItems);
      }
      return updatedItems.map((t) => t.id);
    });
  }

  async restoreCascade(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    const now = Date.now();
    await this.database.transaction('rw', this.database.todos, async () => {
      const items = await this.database.todos.bulkGet(ids);
      const toRestore = items
        .filter((t): t is TodoItem => t !== undefined && t.isDeleted)
        .map((t) => ({
          ...t,
          isDeleted: false,
          updatedAt: now,
        }));

      if (toRestore.length > 0) {
        await this.database.todos.bulkPut(toRestore);
      }
    });
  }

  async hardDeleteCascade(id: string): Promise<void> {
    await this.database.transaction(
      'rw',
      this.database.todos,
      this.database.attachments,
      async () => {
        const allTodos = await this.database.todos.toArray();
        const idsToDelete = collectDescendantIds(id, allTodos);
        if (idsToDelete.length > 0) {
          await this.database.todos.bulkDelete(idsToDelete);
        }

        const remainingTodos = await this.database.todos.toArray();
        const referencedIds = new Set<string>();
        for (const todo of remainingTodos) {
          for (const attId of todo.attachmentIds) {
            referencedIds.add(attId);
          }
        }
        const allAttachments = await this.database.attachments.toArray();
        const orphanIds = allAttachments
          .filter((att) => att.id !== BACKGROUND_ATTACHMENT_ID && !referencedIds.has(att.id))
          .map((att) => att.id);
        if (orphanIds.length > 0) {
          await this.database.attachments.bulkDelete(orphanIds);
        }
      }
    );
  }

  async hardDeleteAllDeleted(): Promise<void> {
    await this.database.transaction(
      'rw',
      this.database.todos,
      this.database.attachments,
      async () => {
        const allTodos = await this.database.todos.toArray();
        const deletedIds = allTodos.filter((t) => t.isDeleted).map((t) => t.id);
        if (deletedIds.length > 0) {
          await this.database.todos.bulkDelete(deletedIds);
        }

        const remainingTodos = await this.database.todos.toArray();
        const referencedIds = new Set<string>();
        for (const todo of remainingTodos) {
          for (const attId of todo.attachmentIds) {
            referencedIds.add(attId);
          }
        }
        const allAttachments = await this.database.attachments.toArray();
        const orphanIds = allAttachments
          .filter((att) => att.id !== BACKGROUND_ATTACHMENT_ID && !referencedIds.has(att.id))
          .map((att) => att.id);
        if (orphanIds.length > 0) {
          await this.database.attachments.bulkDelete(orphanIds);
        }
      }
    );
  }

  async purgeOrphanAttachments(): Promise<number> {
    return this.database.transaction(
      'rw',
      this.database.todos,
      this.database.attachments,
      async () => {
        const allTodos = await this.database.todos.toArray();
        const referencedIds = new Set<string>();
        for (const todo of allTodos) {
          for (const attachmentId of todo.attachmentIds) {
            referencedIds.add(attachmentId);
          }
        }

        const allAttachments = await this.database.attachments.toArray();
        const orphanIds = allAttachments
          .filter((att) => att.id !== BACKGROUND_ATTACHMENT_ID && !referencedIds.has(att.id))
          .map((att) => att.id);

        if (orphanIds.length > 0) {
          await this.database.attachments.bulkDelete(orphanIds);
        }
        return orphanIds.length;
      }
    );
  }
}
