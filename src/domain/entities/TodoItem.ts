export type TodoStatus = 'todo' | 'in_progress' | 'done';

export type TodoSource = 'manual' | 'ai_breakdown' | 'ai_ocr';

export type SyncStatus = 'local_only' | 'pending' | 'synced' | 'conflict';

export interface TodoItem {
  id: string;
  parentId: string | null;
  title: string;
  note: string;
  status: TodoStatus;
  order: number;
  tag: string | null;
  deadline: number | null;
  attachmentIds: string[];
  source: TodoSource;
  createdAt: number;
  updatedAt: number;
  isDeleted: boolean;
  syncStatus: SyncStatus;
}

export interface CreateTodoItemInput {
  id?: string;
  parentId?: string | null;
  title: string;
  note?: string;
  status?: TodoStatus;
  order?: number;
  tag?: string | null;
  deadline?: number | null;
  attachmentIds?: string[];
  source?: TodoSource;
  now?: number;
}

/** Creates a Sync-Ready, NFC-normalized TodoItem with a UUID v4 identifier. */
export function createTodoItem(input: CreateTodoItemInput): TodoItem {
  const now = input.now ?? Date.now();
  const normalizedTag = input.tag ? input.tag.normalize('NFC').trim() : null;

  return {
    id: input.id ?? crypto.randomUUID(),
    parentId: input.parentId ?? null,
    title: input.title.normalize('NFC').trim(),
    note: (input.note ?? '').normalize('NFC'),
    status: input.status ?? 'todo',
    order: input.order ?? now,
    tag: normalizedTag && normalizedTag.length > 0 ? normalizedTag : null,
    deadline: input.deadline ?? null,
    attachmentIds: input.attachmentIds ?? [],
    source: input.source ?? 'manual',
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
    syncStatus: 'local_only',
  };
}
