import type { TodoItem } from '../../domain/entities/TodoItem';
import type { ITodoRepository } from '../../domain/repositories/ITodoRepository';

/**
 * v2.0 Extension Stub — Reserved for ASP.NET Core Web API multi-device sync.
 * Intentionally unimplemented in v1.0.0 (Local-First).
 */
export class HybridSyncRepository implements ITodoRepository {
  getAllActive(): Promise<TodoItem[]> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }

  upsert(_item: TodoItem): Promise<void> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }

  bulkUpsert(_items: TodoItem[]): Promise<void> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }

  softDeleteCascade(_id: string): Promise<string[]> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }

  restoreCascade(_ids: string[]): Promise<void> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }

  syncWithRemote(): Promise<void> {
    return Promise.reject(new Error('HybridSyncRepository is not implemented in v1.0.0'));
  }
}
