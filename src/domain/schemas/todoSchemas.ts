import { z } from 'zod';

export const TodoItemSchema = z.object({
  id: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  title: z.string().min(1).max(500).transform((s) => s.normalize('NFC').trim()),
  note: z.string().max(10000).default('').transform((s) => s.normalize('NFC')),
  status: z.enum(['todo', 'in_progress', 'done']),
  order: z.number().finite(),
  tag: z.string().max(50).nullable().transform((s) => (s ? s.normalize('NFC').trim() : null)),
  deadline: z.number().int().nullable(),
  attachmentIds: z.array(z.string().uuid()).max(50).default([]),
  source: z.enum(['manual', 'ai_breakdown', 'ai_ocr']).default('manual'),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  isDeleted: z.boolean().default(false),
  syncStatus: z.enum(['local_only', 'pending', 'synced', 'conflict']).default('local_only'),
});

export const ExportBackupSchema = z.object({
  app: z.literal('TodoFlow'),
  schemaVersion: z.literal(1),
  exportedAt: z.number().int(),
  todos: z.array(TodoItemSchema).max(10000),
});

export const AiBreakdownResponseSchema = z.object({
  subtasks: z
    .array(
      z.object({
        title: z.string().min(1).max(300).transform((s) => s.normalize('NFC').trim()),
        estimatedMinutes: z.number().int().positive().optional(),
        suggestedTag: z.string().max(50).optional(),
      })
    )
    .min(1)
    .max(15),
});

export type ExportBackupPayload = z.infer<typeof ExportBackupSchema>;
export type AiBreakdownResponse = z.infer<typeof AiBreakdownResponseSchema>;
