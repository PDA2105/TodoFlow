import { describe, expect, it } from 'vitest';
import { createTodoItem } from './TodoItem';
import {
  AiBreakdownResponseSchema,
  ExportBackupSchema,
  TodoItemSchema,
} from '../schemas/todoSchemas';

describe('createTodoItem & Unicode NFC', () => {
  it('normalizes NFD Vietnamese title and tag to NFC and trims whitespace', () => {
    // "Hoàn thành" in NFD decomposed form
    const nfdTitle = '  Hoa\u0300n tha\u0300nh ba\u0301o ca\u0301o  ';
    const nfdTag = ' Co\u0302ng vie\u0323\u0302c ';

    const item = createTodoItem({
      title: nfdTitle,
      tag: nfdTag,
    });

    expect(item.title).toBe('Hoàn thành báo cáo');
    expect(item.title).toBe(item.title.normalize('NFC'));
    expect(item.tag).toBe('Công việc');
    expect(item.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(item.isDeleted).toBe(false);
    expect(item.syncStatus).toBe('local_only');
    expect(item.source).toBe('manual');
  });

  it('converts empty/whitespace tag to null', () => {
    const item = createTodoItem({ title: 'Task A', tag: '   ' });
    expect(item.tag).toBeNull();
  });
});

describe('Zod schemas', () => {
  it('validates a valid TodoItem and ExportBackupSchema v1', () => {
    const item = createTodoItem({ title: 'Kiểm thử Zod' });
    const parsedItem = TodoItemSchema.safeParse(item);
    expect(parsedItem.success).toBe(true);

    const backup = {
      app: 'TodoFlow' as const,
      schemaVersion: 1 as const,
      exportedAt: Date.now(),
      todos: [item],
    };
    const parsedBackup = ExportBackupSchema.safeParse(backup);
    expect(parsedBackup.success).toBe(true);
  });

  it('rejects malformed ExportBackupSchema payload', () => {
    const invalid = {
      app: 'OtherApp',
      schemaVersion: 2,
      exportedAt: 'not-a-number',
      todos: [],
    };
    expect(ExportBackupSchema.safeParse(invalid).success).toBe(false);
  });

  it('validates AiBreakdownResponseSchema and normalizes NFD subtasks', () => {
    const payload = {
      subtasks: [
        {
          title: 'Vie\u0302\u0323c con 1',
          estimatedMinutes: 15,
          suggestedTag: 'Học tập',
        },
      ],
    };
    const result = AiBreakdownResponseSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.subtasks[0]?.title).toBe('Việc con 1');
    }
  });
});
