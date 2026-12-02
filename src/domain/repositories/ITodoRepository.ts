import type { TodoItem } from '../entities/TodoItem';

export interface ITodoRepository {
  getAllActive(): Promise<TodoItem[]>;
  getAllDeleted?(): Promise<TodoItem[]>;
  upsert(item: TodoItem): Promise<void>;
  bulkUpsert(items: TodoItem[]): Promise<void>;
  softDeleteCascade(id: string): Promise<string[]>;
  restoreCascade(ids: string[]): Promise<void>;
  hardDeleteCascade?(id: string): Promise<void>;
  hardDeleteAllDeleted?(): Promise<void>;
  purgeOrphanAttachments?(): Promise<number>;
  syncWithRemote?(): Promise<void>;
}
