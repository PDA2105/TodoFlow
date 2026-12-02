import { describe, expect, it } from 'vitest';
import { UI_TEXT } from '../constants/i18n';
import { createTodoItem } from '../domain/entities/TodoItem';
import { parseAiBreakdownOutput } from '../infrastructure/ai/DirectLlmAdapter';
import { evaluateOverdueNotifications } from '../infrastructure/background/deadlineNotifier';
import { exportToJson, exportToMarkdown, parseImportJson } from './backupService';

describe('backupService (JSON Zod & Markdown)', () => {
  it('exports and re-imports valid v1 JSON backup', () => {
    const item = createTodoItem({ title: 'Sao lưu dữ liệu', tag: 'Công việc' });
    const json = exportToJson([item], 1_700_000_000_000);
    const parsed = parseImportJson(json);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.id).toBe(item.id);
    expect(parsed[0]?.title).toBe('Sao lưu dữ liệu');
  });

  it('rejects malformed or wrong-version JSON with i18n error', () => {
    expect(() => parseImportJson('not-json')).toThrow(UI_TEXT.errors.invalidImportFile);
    expect(() =>
      parseImportJson(JSON.stringify({ app: 'TodoFlow', schemaVersion: 2, todos: [] }))
    ).toThrow(UI_TEXT.errors.invalidImportFile);
  });

  it('exports hierarchical Markdown indented by 2 spaces', () => {
    const parent = createTodoItem({ title: 'Dự án A', status: 'in_progress', order: 1 });
    const child = createTodoItem({
      parentId: parent.id,
      title: 'Việc con 1',
      status: 'done',
      order: 1,
    });
    const md = exportToMarkdown([parent, child]);
    expect(md).toContain('- [ ] Dự án A');
    expect(md).toContain('  - [x] Việc con 1');
  });
});

describe('evaluateOverdueNotifications (Anti-Notification Storm)', () => {
  it('consolidates >= 2 overdue unnotified tasks into ONE summary notification', () => {
    const now = 2_000_000;
    const t1 = createTodoItem({ title: 'Trễ 1', deadline: 1_000_000 });
    const t2 = createTodoItem({ title: 'Trễ 2', deadline: 1_500_000 });
    const doneTask = createTodoItem({ title: 'Đã xong', status: 'done', deadline: 1_000_000 });

    const payload = evaluateOverdueNotifications([t1, t2, doneTask], {}, now);
    expect(payload).not.toBeNull();
    expect(payload?.message).toContain('2 công việc đã quá hạn');

    // Second run with updated notifiedUpdates should not re-notify
    const second = evaluateOverdueNotifications(
      [t1, t2, doneTask],
      payload!.notifiedUpdates,
      now + 60_000
    );
    expect(second).toBeNull();
  });
});

describe('parseAiBreakdownOutput', () => {
  it('strips markdown code fences and validates with Zod', () => {
    const raw = '```json\n{"subtasks":[{"title":"Bước 1","estimatedMinutes":10}]}\n```';
    const result = parseAiBreakdownOutput(raw);
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Bước 1');
  });
});
