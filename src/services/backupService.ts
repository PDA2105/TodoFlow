import { UI_TEXT } from '../constants/i18n';
import type { TodoItem } from '../domain/entities/TodoItem';
import { ExportBackupSchema } from '../domain/schemas/todoSchemas';
import { buildTodoTree, type TodoTreeNode } from '../domain/tree/treeUtils';

export function exportToJson(todos: TodoItem[], now = Date.now()): string {
  const payload = {
    app: 'TodoFlow' as const,
    schemaVersion: 1 as const,
    exportedAt: now,
    todos,
  };
  return JSON.stringify(payload, null, 2);
}

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

export function parseImportJson(rawJson: string): TodoItem[] {
  if (rawJson.length > MAX_IMPORT_BYTES) {
    throw new Error(UI_TEXT.errors.invalidImportFile);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error(UI_TEXT.errors.invalidImportFile);
  }

  const result = ExportBackupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(UI_TEXT.errors.invalidImportFile);
  }

  return result.data.todos;
}

export function exportToMarkdown(todos: TodoItem[]): string {
  const tree = buildTodoTree(todos);
  const lines: string[] = [`# ${UI_TEXT.appName} — Báo cáo công việc`, ''];

  function walk(nodes: TodoTreeNode[], depth: number) {
    const indent = '  '.repeat(depth);
    for (const node of nodes) {
      const check = node.item.status === 'done' ? 'x' : ' ';
      const tagPart = node.item.tag ? ` \`[${node.item.tag}]\`` : '';
      lines.push(`${indent}- [${check}] ${node.item.title}${tagPart}`);
      if (node.children.length > 0) {
        walk(node.children, depth + 1);
      }
    }
  }

  walk(tree, 0);
  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
