import { CheckCircle2, ImagePlus, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import { DeadlineBadge } from '../../components/DeadlineBadge';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem, TodoStatus } from '../../domain/entities/TodoItem';
import type { AiSubtaskSuggestion } from '../../domain/services/IAiAssistantService';
import { DirectLlmAdapter } from '../../infrastructure/ai/DirectLlmAdapter';
import { getAttachmentsByIds } from '../../infrastructure/storage/imageCompressor';
import type { AiSettings } from '../../infrastructure/storage/settingsStorage';
import { AiBreakdownPreview } from './AiBreakdownPreview';

interface AttachmentPreview {
  id: string;
  url: string;
  sizeBytes: number;
}

interface DetailPanelProps {
  task: TodoItem | null;
  isCreating: boolean;
  defaultTag: string | null;
  categories: string[];
  subtasks: TodoItem[];
  now: number;
  aiSettings: AiSettings;
  onClose: () => void;
  onCreateSave: (draft: {
    title: string;
    status: TodoStatus;
    tag: string | null;
    deadline: number | null;
    note: string;
  }) => Promise<void>;
  onUpdate: (id: string, patch: Partial<TodoItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAddSubtask: (
    parentId: string,
    title: string,
    source?: 'manual' | 'ai_breakdown'
  ) => Promise<void>;
  onAttachImage: (todoId: string, blob: Blob) => Promise<void>;
  onRemoveAttachment: (todoId: string, attachmentId: string) => Promise<void>;
}

function toLocalDateTimeInputValue(timestamp: number | null): string {
  if (timestamp === null) return '';
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function DetailPanel({
  task,
  isCreating,
  defaultTag,
  categories,
  subtasks,
  now,
  aiSettings,
  onClose,
  onCreateSave,
  onUpdate,
  onDelete,
  onAddSubtask,
  onAttachImage,
  onRemoveAttachment,
}: DetailPanelProps) {
  const [titleDraft, setTitleDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<TodoStatus>('todo');
  const [tagDraft, setTagDraft] = useState<string>('');
  const [deadlineDraft, setDeadlineDraft] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [previews, setPreviews] = useState<AttachmentPreview[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPromptDraft, setAiPromptDraft] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<AiSubtaskSuggestion[] | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isCreating) {
      setTitleDraft('');
      setStatusDraft('todo');
      setTagDraft(defaultTag ?? '');
      setDeadlineDraft(null);
      setNoteDraft('');
      setPreviews([]);
    } else if (task) {
      setTitleDraft(task.title);
      setStatusDraft(task.status);
      setTagDraft(task.tag ?? '');
      setDeadlineDraft(task.deadline);
      setNoteDraft(task.note);
    }
    setAiSuggestions(null);
    setAiError(null);
    setAiPromptDraft('');
    abortRef.current?.abort();
  }, [isCreating, defaultTag, task?.id, task?.title, task?.status, task?.tag, task?.deadline, task?.note]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isCreating || !task) {
      setPreviews([]);
      return;
    }
    let active = true;
    const createdUrls: string[] = [];

    void getAttachmentsByIds(task.attachmentIds).then((records) => {
      if (!active) return;
      const next = records.map((rec) => {
        const url = URL.createObjectURL(rec.blob);
        createdUrls.push(url);
        return { id: rec.id, url, sizeBytes: rec.sizeBytes };
      });
      setPreviews(next);
    });

    return () => {
      active = false;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [isCreating, task?.id, task?.attachmentIds]);

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (isCreating || !task) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void onAttachImage(task.id, file);
        }
        break;
      }
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (isCreating || !task) return;
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      void onAttachImage(task.id, file);
    }
    e.target.value = '';
  };

  const handleDeadlineInput = (value: string) => {
    if (!value) {
      setDeadlineDraft(null);
      return;
    }
    const parsed = new Date(value).getTime();
    if (!Number.isNaN(parsed)) {
      setDeadlineDraft(parsed);
    }
  };

  const handleSaveTask = async () => {
    const trimmedTitle = titleDraft.normalize('NFC').trim();
    if (!trimmedTitle) return;

    const nextTag = tagDraft.normalize('NFC').trim() || null;
    if (isCreating) {
      await onCreateSave({
        title: trimmedTitle,
        status: statusDraft,
        tag: nextTag,
        deadline: deadlineDraft,
        note: noteDraft.normalize('NFC'),
      });
    } else if (task) {
      await onUpdate(task.id, {
        title: trimmedTitle,
        status: statusDraft,
        tag: nextTag,
        deadline: deadlineDraft,
        note: noteDraft.normalize('NFC'),
      });
    }

    setSavedSuccess(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedSuccess(false);
      savedTimerRef.current = null;
    }, 2500);
  };

  const handleAddSubtask = async (e: FormEvent) => {
    e.preventDefault();
    if (isCreating || !task) return;
    const trimmed = subtaskDraft.normalize('NFC').trim();
    if (!trimmed) return;
    await onAddSubtask(task.id, trimmed, 'manual');
    setSubtaskDraft('');
  };

  const handleAiBreakdown = async () => {
    if (isCreating || !task) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setAiLoading(true);
    setAiError(null);
    setAiSuggestions(null);

    try {
      const adapter = new DirectLlmAdapter(aiSettings);
      const suggestions = await adapter.breakdownTask(
        titleDraft || task.title,
        noteDraft,
        controller.signal,
        aiPromptDraft
      );
      setAiSuggestions(suggestions);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : UI_TEXT.errors.aiRequestFailed);
    } finally {
      setAiLoading(false);
    }
  };

  const categoryOptions = Array.from(
    new Set(tagDraft && !categories.includes(tagDraft) ? [...categories, tagDraft] : categories)
  ).sort((a, b) => a.localeCompare(b, 'vi'));

  return (
    <aside
      onPaste={handlePaste}
      className="w-[360px] shrink-0 bg-slate-900 border-l border-slate-800 flex flex-col h-screen"
    >
      <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">
          {isCreating ? UI_TEXT.actions.addTask : UI_TEXT.detailPanel.title}
        </h2>
        <div className="flex items-center gap-1">
          {!isCreating && task && (
            <button
              type="button"
              onClick={() => void onDelete(task.id)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
              title={UI_TEXT.actions.deleteTask}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label={UI_TEXT.actions.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        <div className="space-y-2">
          <input
            type="text"
            autoFocus={isCreating}
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="Nhập tên công việc..."
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm font-medium text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />

          <div className="flex items-center gap-2">
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as TodoStatus)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="todo">{UI_TEXT.status.todo}</option>
              <option value="in_progress">{UI_TEXT.status.in_progress}</option>
              <option value="done">{UI_TEXT.status.done}</option>
            </select>

            <select
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">-- Không có danh mục --</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">{UI_TEXT.deadline.label}</span>
            <DeadlineBadge deadline={deadlineDraft} status={statusDraft} now={now} includeSeconds />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="datetime-local"
              value={toLocalDateTimeInputValue(deadlineDraft)}
              onChange={(e) => handleDeadlineInput(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500 [color-scheme:dark]"
            />
            {deadlineDraft !== null && (
              <button
                type="button"
                onClick={() => setDeadlineDraft(null)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 shrink-0"
              >
                {UI_TEXT.deadline.clearDeadline}
              </button>
            )}
          </div>
        </div>

        {!isCreating && task && (
          <>
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-300">
                {UI_TEXT.detailPanel.subtasksTitle} ({subtasks.length})
              </span>
              <div className="space-y-1">
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-slate-950/70 border border-slate-800 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={sub.status === 'done'}
                      onChange={() =>
                        void onUpdate(sub.id, {
                          status: sub.status === 'done' ? 'todo' : 'done',
                        })
                      }
                    />
                    <span
                      className={
                        sub.status === 'done' ? 'line-through text-slate-400' : 'text-slate-200'
                      }
                    >
                      {sub.title}
                    </span>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void handleAddSubtask(e)} className="flex gap-1.5">
                <input
                  type="text"
                  value={subtaskDraft}
                  onChange={(e) => setSubtaskDraft(e.target.value)}
                  placeholder={UI_TEXT.actions.addSubtask}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                  aria-label={UI_TEXT.actions.addSubtask}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              {aiSettings.aiEnabled && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={aiPromptDraft}
                    onChange={(e) => setAiPromptDraft(e.target.value)}
                    placeholder="Nhập prompt gợi ý cho AI (tuỳ chọn)..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-indigo-500/30 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => void handleAiBreakdown()}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-medium text-indigo-300 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? UI_TEXT.ai.generating : UI_TEXT.ai.breakdownBtn}
                  </button>
                  <p className="text-[11px] text-slate-400">{UI_TEXT.ai.privacyWarning}</p>
                  {aiError && <p className="text-xs text-red-400">{aiError}</p>}
                  {aiSuggestions && (
                    <AiBreakdownPreview
                      suggestions={aiSuggestions}
                      onApply={async (selected) => {
                        for (const s of selected) {
                          await onAddSubtask(task.id, s.title, 'ai_breakdown');
                        }
                        setAiSuggestions(null);
                      }}
                      onDismiss={() => setAiSuggestions(null)}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  {UI_TEXT.detailPanel.attachmentsTitle} ({previews.length})
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Chọn ảnh từ máy
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
              <p className="text-[11px] text-slate-400">{UI_TEXT.detailPanel.pasteHint}</p>
              {previews.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {previews.map((att) => (
                    <div
                      key={att.id}
                      className="relative group rounded-lg overflow-hidden border border-slate-800 bg-slate-950"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(att.url)}
                        className="block w-full focus:outline-none"
                        title="Bấm để xem ảnh lớn"
                      >
                        <img
                          src={att.url}
                          alt="Đính kèm"
                          className="w-full h-24 object-cover hover:opacity-90 transition-opacity cursor-zoom-in"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onRemoveAttachment(task.id, att.id)}
                        className="absolute top-1 right-1 p-1 rounded bg-slate-950/80 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Xóa ảnh"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-300">
            {UI_TEXT.detailPanel.notesTitle}
          </span>
          <textarea
            rows={4}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder={UI_TEXT.detailPanel.notesPlaceholder}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-y"
          />
        </div>
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900 space-y-2">
        {savedSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Đã lưu công việc thành công!</span>
          </div>
        )}
        <button
          type="button"
          disabled={!titleDraft.normalize('NFC').trim()}
          onClick={() => void handleSaveTask()}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
        >
          <Save className="w-4 h-4" />
          {UI_TEXT.actions.save}
        </button>
      </div>

      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-6"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/90 text-slate-200 hover:text-white border border-slate-700"
            aria-label={UI_TEXT.actions.cancel}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Xem ảnh đính kèm"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-lg shadow-2xl object-contain"
          />
        </div>
      )}
    </aside>
  );
}
