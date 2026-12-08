import {
  AlertTriangle,
  CalendarDays,
  Clock,
  FolderTree,
  Kanban,
  Layers,
  Paperclip,
  Plus,
  Settings,
  Sun,
  Tag,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import { getAppVersion } from '../../constants/version';
import type { SmartFilter, ViewMode } from '../../types/view';

interface SidebarProps {
  viewMode: ViewMode;
  onChangeView: (view: ViewMode) => void;
  smartFilter: SmartFilter;
  onChangeFilter: (filter: SmartFilter) => void;
  filterCounts: Record<SmartFilter, number>;
  categories: string[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  onAddCategory: (name: string) => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  viewMode,
  onChangeView,
  smartFilter,
  onChangeFilter,
  filterCounts,
  categories,
  selectedTag,
  onSelectTag,
  onAddCategory,
  onOpenSettings,
}: SidebarProps) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState('');

  const handleAddCategorySubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = categoryDraft.normalize('NFC').trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setCategoryDraft('');
    setAddingCategory(false);
  };
  const views: { id: ViewMode; label: string; icon: typeof FolderTree }[] = [
    { id: 'tree', label: UI_TEXT.views.tree, icon: FolderTree },
    { id: 'kanban', label: UI_TEXT.views.kanban, icon: Kanban },
    { id: 'calendar', label: UI_TEXT.views.calendar, icon: CalendarDays },
  ];

  const filters: { id: SmartFilter; label: string; icon: typeof Layers }[] = [
    { id: 'all', label: UI_TEXT.filters.all, icon: Layers },
    { id: 'today', label: UI_TEXT.filters.today, icon: Sun },
    { id: 'due_soon', label: UI_TEXT.filters.dueSoon, icon: Clock },
    { id: 'overdue', label: UI_TEXT.filters.overdue, icon: AlertTriangle },
    { id: 'has_attachments', label: UI_TEXT.filters.hasAttachments, icon: Paperclip },
  ];

  return (
    <aside className="w-[250px] shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col h-screen select-none">
      <div className="px-4 py-4 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-base font-bold tracking-tight text-slate-100">
            {UI_TEXT.appName}
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
            v{getAppVersion()}
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">{UI_TEXT.appSubtitle}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <section>
          <h2 className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-2">
            {UI_TEXT.views.groupTitle}
          </h2>
          <nav className="space-y-1">
            {views.map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeView(id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </section>

        <section>
          <h2 className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-2">
            {UI_TEXT.filters.groupTitle}
          </h2>
          <div className="space-y-1">
            {filters.map(({ id, label, icon: Icon }) => {
              const active = smartFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeFilter(id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-slate-800 text-slate-100 font-medium'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        id === 'overdue' && filterCounts.overdue > 0
                          ? 'text-red-400'
                          : id === 'due_soon' && filterCounts.due_soon > 0
                            ? 'text-amber-400'
                            : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300">
                    {filterCounts[id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="px-2 flex items-center justify-between mb-2">
            <h2 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {UI_TEXT.categories.groupTitle}
            </h2>
            <button
              type="button"
              onClick={() => setAddingCategory((v) => !v)}
              className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              title="Thêm danh mục mới"
              aria-label="Thêm danh mục mới"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingCategory && (
            <form onSubmit={handleAddCategorySubmit} className="px-1 mb-2 flex gap-1">
              <input
                type="text"
                autoFocus
                value={categoryDraft}
                onChange={(e) => setCategoryDraft(e.target.value)}
                placeholder="Tên danh mục..."
                className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0"
              >
                +
              </button>
            </form>
          )}

          <div className="space-y-1">
            {categories.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTag(active ? null : tag)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{tag}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="p-3 border-t border-slate-800">
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800/70 transition-colors"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>{UI_TEXT.actions.settings} &amp; Sao lưu</span>
        </button>
      </div>
    </aside>
  );
}
