import {
  Download,
  FileText,
  ImagePlus,
  Palette,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem } from '../../domain/entities/TodoItem';
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_MODELS,
  DEFAULT_THEME_SETTINGS,
  loadAiSettings,
  requestAiHostPermission,
  saveAiSettings,
  type AccentColor,
  type AiProvider,
  type AiSettings,
  type ThemePreset,
  type ThemeSettings,
} from '../../infrastructure/storage/settingsStorage';
import {
  exportToJson,
  exportToMarkdown,
  parseImportJson,
  triggerFileDownload,
} from '../../services/backupService';
import { BackgroundCropModal } from './BackgroundCropModal';
import { DeletedTasksModal } from './DeletedTasksModal';

interface SettingsModalProps {
  todos: TodoItem[];
  deletedTodos: TodoItem[];
  themeSettings: ThemeSettings;
  hasBackgroundImage: boolean;
  onThemeChange: (next: ThemeSettings) => void;
  onUploadBackground: (file: File) => Promise<void>;
  onClearBackground: () => Promise<void>;
  onClose: () => void;
  onImportTodos: (items: TodoItem[]) => Promise<void>;
  onRestoreDeleted: (id: string) => Promise<void>;
  onHardDelete: (id: string) => Promise<void>;
  onRestoreAllDeleted: () => Promise<void>;
  onHardDeleteAllDeleted: () => Promise<void>;
  onPurgeOrphans: () => Promise<number>;
  onAiSettingsUpdated: (settings: AiSettings) => void;
}

const THEME_PRESETS: { id: ThemePreset; label: string }[] = [
  { id: 'slate', label: 'Tối mặc định' },
  { id: 'midnight', label: 'Đen sâu (OLED)' },
  { id: 'light', label: 'Sáng' },
];

const ACCENT_COLORS: { id: AccentColor; label: string; swatch: string }[] = [
  { id: 'blue', label: 'Xanh dương', swatch: '#2563eb' },
  { id: 'emerald', label: 'Xanh ngọc', swatch: '#059669' },
  { id: 'violet', label: 'Tím', swatch: '#7c3aed' },
  { id: 'rose', label: 'Đỏ hồng', swatch: '#e11d48' },
  { id: 'pink', label: 'Hồng', swatch: '#ec4899' },
  { id: 'amber', label: 'Cam', swatch: '#d97706' },
];

export function SettingsModal({
  todos,
  deletedTodos,
  themeSettings,
  hasBackgroundImage,
  onThemeChange,
  onUploadBackground,
  onClearBackground,
  onClose,
  onImportTodos,
  onRestoreDeleted,
  onHardDelete,
  onRestoreAllDeleted,
  onHardDeleteAllDeleted,
  onPurgeOrphans,
  onAiSettingsUpdated,
}: SettingsModalProps) {
  const [aiSettings, setAiSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletedModalOpen, setDeletedModalOpen] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void loadAiSettings().then(setAiSettings);
  }, []);

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const text = await file.text();
      const imported = parseImportJson(text);
      await onImportTodos(imported);
      setStatusMessage(`Đã nhập thành công ${imported.length} công việc.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : UI_TEXT.errors.invalidImportFile
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAi = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (aiSettings.aiEnabled) {
      const granted = await requestAiHostPermission(aiSettings.provider);
      if (!granted) {
        setErrorMessage('Chưa được cấp quyền kết nối tới nhà cung cấp AI.');
        return;
      }
    }

    await saveAiSettings(aiSettings);
    onAiSettingsUpdated(aiSettings);
    setStatusMessage('Đã lưu cấu hình.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-300" />
            <h2 className="text-sm font-semibold text-slate-100">{UI_TEXT.actions.settings}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label={UI_TEXT.actions.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 uppercase tracking-wider">
                <Palette className="w-3.5 h-3.5" />
                Giao diện &amp; Màu sắc
              </h3>
              <button
                type="button"
                onClick={() => onThemeChange(DEFAULT_THEME_SETTINGS)}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline"
              >
                Khôi phục mặc định
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = themeSettings.theme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onThemeChange({ ...themeSettings, theme: preset.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                        : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-300">Màu nhấn (Accent)</span>
              <div className="flex items-center gap-2">
                {ACCENT_COLORS.map((c) => {
                  const active = themeSettings.accent === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      aria-label={c.label}
                      onClick={() => onThemeChange({ ...themeSettings, accent: c.id })}
                      style={{ backgroundColor: c.swatch }}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        active ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-300">Ảnh nền (Background)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => bgInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Chọn ảnh nền
                </button>
                {hasBackgroundImage && (
                  <button
                    type="button"
                    onClick={() => void onClearBackground()}
                    className="px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-xs text-red-300"
                  >
                    Xóa ảnh
                  </button>
                )}
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && file.type.startsWith('image/')) {
                      setCropFile(file);
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            </div>
          </section>

          <section className="space-y-2.5 pt-3 border-t border-slate-800">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Sao lưu dữ liệu
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    `todoflow-backup-${new Date().toISOString().slice(0, 10)}.json`,
                    exportToJson(todos),
                    'application/json'
                  )
                }
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                {UI_TEXT.actions.exportData} (JSON)
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    `todoflow-report-${new Date().toISOString().slice(0, 10)}.md`,
                    exportToMarkdown(todos),
                    'text/markdown'
                  )
                }
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <FileText className="w-3.5 h-3.5" />
                {UI_TEXT.actions.exportData} (Markdown)
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <Upload className="w-3.5 h-3.5" />
                {UI_TEXT.actions.importData} (JSON)
              </button>

              <button
                type="button"
                onClick={() => setDeletedModalOpen(true)}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Công việc đã xóa ({deletedTodos.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                void onPurgeOrphans().then((count) =>
                  setStatusMessage(`Đã dọn ${count} tệp đính kèm không còn sử dụng.`)
                )
              }
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Dọn tệp hình ảnh
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
          </section>

          <section className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
                Trợ lý AI (BYOK)
              </h3>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiSettings.aiEnabled}
                  onChange={(e) =>
                    setAiSettings((prev) => ({ ...prev, aiEnabled: e.target.checked }))
                  }
                />
                Bật AI
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={aiSettings.provider}
                onChange={(e) => {
                  const provider = e.target.value as AiProvider;
                  setAiSettings((prev) => ({
                    ...prev,
                    provider,
                    model: DEFAULT_MODELS[provider],
                  }));
                }}
                className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="deepseek">DeepSeek</option>
              </select>

              <input
                type="text"
                value={aiSettings.model}
                onChange={(e) =>
                  setAiSettings((prev) => ({ ...prev, model: e.target.value }))
                }
                placeholder="Model"
                className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
              />
            </div>

            <input
              type="password"
              value={aiSettings.apiKey}
              onChange={(e) =>
                setAiSettings((prev) => ({ ...prev, apiKey: e.target.value }))
              }
              placeholder="API Key cá nhân (lưu cục bộ trên máy)"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
            />

            <p className="text-[11px] text-slate-400">{UI_TEXT.ai.privacyWarning}</p>

            <button
              type="button"
              onClick={() => void handleSaveAi()}
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
            >
              {UI_TEXT.actions.save}
            </button>
          </section>

          {statusMessage && (
            <p className="text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-3 py-2">
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-lg px-3 py-2">
              {errorMessage}
            </p>
          )}
        </div>
      </div>

      {deletedModalOpen && (
        <DeletedTasksModal
          deletedTodos={deletedTodos}
          onClose={() => setDeletedModalOpen(false)}
          onRestore={onRestoreDeleted}
          onHardDelete={onHardDelete}
          onRestoreAll={onRestoreAllDeleted}
          onHardDeleteAll={onHardDeleteAllDeleted}
        />
      )}

      {cropFile && (
        <BackgroundCropModal
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onConfirm={async (croppedBlob) => {
            await onUploadBackground(croppedBlob as File);
            setCropFile(null);
          }}
        />
      )}
    </div>
  );
}
