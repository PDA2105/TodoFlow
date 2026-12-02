import Dexie, { type Table } from 'dexie';
import { createTodoItem, type TodoItem } from '../../domain/entities/TodoItem';

export interface AttachmentRecord {
  id: string;
  todoId: string;
  mimeType: 'image/webp';
  sizeBytes: number;
  blob: Blob;
  createdAt: number;
}

export class TodoFlowDatabase extends Dexie {
  todos!: Table<TodoItem, string>;
  attachments!: Table<AttachmentRecord, string>;

  constructor(dbName = 'TodoFlowDB') {
    super(dbName);

    this.version(1).stores({
      todos: 'id, parentId, status, deadline, tag, order, updatedAt, isDeleted, syncStatus',
      attachments: 'id, todoId, createdAt',
    });

    this.on('populate', (tx) => {
      const now = Date.now();
      const welcomeParent = createTodoItem({
        title: 'Chào mừng đến với TodoFlow',
        note: 'Bắt đầu sắp xếp công việc theo cây đa cấp, Kanban hoặc Lịch tuần.',
        status: 'in_progress',
        order: 1000,
        tag: 'Hướng dẫn',
        now,
      });

      const child1 = createTodoItem({
        parentId: welcomeParent.id,
        title: 'Thử kéo thả công việc hoặc tạo việc con mới',
        status: 'todo',
        order: 1000,
        tag: 'Hướng dẫn',
        now: now + 1,
      });

      const child2 = createTodoItem({
        parentId: welcomeParent.id,
        title: 'Dán ảnh chụp màn hình (Ctrl + V) trong Chi tiết công việc',
        status: 'todo',
        order: 2000,
        tag: 'Hướng dẫn',
        now: now + 2,
      });

      return tx.table('todos').bulkAdd([welcomeParent, child1, child2]);
    });

    this.on('ready', () => {
      // Migration & integrity hook ready for future schema versions.
    });
  }
}

export const db = new TodoFlowDatabase();
