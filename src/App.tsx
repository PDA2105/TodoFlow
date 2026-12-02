import { useEffect, useMemo, useRef, useState } from 'react';
import { UndoToast } from './components/UndoToast';
import { UI_TEXT } from './constants/i18n';
import { countSmartFilters, filterTodos } from './domain/tree/filterUtils';
import { CalendarView } from './features/calendar/CalendarView';
import { DetailPanel } from './features/detail/DetailPanel';
import { WorkspaceHeader } from './features/header/WorkspaceHeader';
import { KanbanView } from './features/kanban/KanbanView';
import { SettingsModal } from './features/settings/SettingsModal';
import { Sidebar } from './features/sidebar/Sidebar';
import { TreeView } from './features/tree/TreeView';
import { useGlobalTicker } from './hooks/useGlobalTicker';
import { useTodos } from './hooks/useTodos';
import {
  clearBackgroundImage,
  loadBackgroundImageBlob,
  saveBackgroundBlob,
} from './infrastructure/storage/imageCompressor';
import {
  applyThemeToDocument,
  DEFAULT_AI_SETTINGS,
  DEFAULT_THEME_SETTINGS,
  loadAiSettings,
  loadCustomCategories,
  loadThemeSettings,
  saveCustomCategories,
  saveThemeSettings,
  type AiSettings,
  type ThemeSettings,
} from './infrastructure/storage/settingsStorage';
import type { SmartFilter, ViewMode } from './types/view';

const DEFAULT_CATEGORIES = [
  UI_TEXT.categories.work,
  UI_TEXT.categories.study,
  UI_TEXT.categories.personal,
];

export function App() {
  const {
    todos,
    deletedTodos,
    isLoading,
    errorMessage,
    undoState,
    clearError,
    addTask,
    updateTask,
    toggleTaskDone,
    reparentOrReorderTask,
    deleteTask,
    undoDelete,
    addAttachmentFromBlob,
    removeAttachment,
    importTodos,
    purgeOrphans,
    restoreDeletedTask,
    hardDeleteTask,
    restoreAllDeleted,
    hardDeleteAllDeleted,
  } = useTodos();

  const now = useGlobalTicker(1000);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [smartFilter, setSmartFilter] = useState<SmartFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);

  useEffect(() => {
    void loadAiSettings().then(setAiSettings);
    void loadCustomCategories().then(setCustomCategories);
    void loadThemeSettings().then((loaded) => {
      setThemeSettings(loaded);
      applyThemeToDocument(loaded);
    });
    let active = true;
    let createdUrl: string | null = null;
    void loadBackgroundImageBlob().then((blob) => {
      if (!active || !blob) return;
      createdUrl = URL.createObjectURL(blob);
      setBackgroundUrl(createdUrl);
    });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, []);

  const handleUploadBackground = async (file: Blob) => {
    const webpBlob = await saveBackgroundBlob(file);
    setBackgroundUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(webpBlob);
    });
  };

  const handleClearBackground = async () => {
    await clearBackgroundImage();
    setBackgroundUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleThemeChange = (next: ThemeSettings) => {
    setThemeSettings(next);
    applyThemeToDocument(next);
    void saveThemeSettings(next);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filterCounts = useMemo(() => countSmartFilters(todos, now), [todos, now]);

  const categories = useMemo(() => {
    const set = new Set<string>([...DEFAULT_CATEGORIES, ...customCategories]);
    for (const todo of todos) {
      if (todo.tag) set.add(todo.tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [todos, customCategories]);

  const handleAddCategory = (name: string) => {
    const normalized = name.normalize('NFC').trim();
    if (!normalized) return;
    setCustomCategories((prev) => {
      if (prev.includes(normalized)) return prev;
      const next = [...prev, normalized];
      void saveCustomCategories(next);
      return next;
    });
  };

  const filteredTodos = useMemo(
    () => filterTodos(todos, smartFilter, searchQuery, selectedTag, now),
    [todos, smartFilter, searchQuery, selectedTag, now]
  );

  const selectedTask = useMemo(
    () => todos.find((t) => t.id === selectedId) ?? null,
    [todos, selectedId]
  );

  const selectedSubtasks = useMemo(
    () =>
      selectedTask
        ? todos
            .filter((t) => t.parentId === selectedTask.id)
            .sort((a, b) => a.order - b.order)
        : [],
    [todos, selectedTask]
  );

  const doneCount = useMemo(
    () => todos.filter((t) => t.status === 'done').length,
    [todos]
  );

  return (
    <div
      style={
        backgroundUrl
          ? {
              backgroundImage: `url(${backgroundUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
      className="relative flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100"
    >
      {backgroundUrl && (
        <div className="absolute inset-0 bg-slate-950/75 pointer-events-none" />
      )}
      <div className="relative z-10 flex h-full w-full overflow-hidden">
      <Sidebar
        viewMode={viewMode}
        onChangeView={setViewMode}
        smartFilter={smartFilter}
        onChangeFilter={setSmartFilter}
        filterCounts={filterCounts}
        categories={categories}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        onAddCategory={handleAddCategory}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-screen">
        <WorkspaceHeader
          searchInputRef={searchInputRef}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          now={now}
          doneCount={doneCount}
          totalCount={todos.length}
          onOpenNewTask={() => {
            setSelectedId(null);
            setIsCreatingTask(true);
          }}
        />

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="h-10 rounded-lg bg-slate-900 border border-slate-800/60" />
              ))}
            </div>
          ) : viewMode === 'tree' ? (
            <TreeView
              todos={filteredTodos}
              allTodos={todos}
              now={now}
              selectedId={selectedId}
              onSelect={(id) => {
                setIsCreatingTask(false);
                setSelectedId(id);
              }}
              onToggleDone={(id) => void toggleTaskDone(id)}
              onAddSubtask={(parentId) => {
                void addTask(UI_TEXT.actions.addSubtask, { parentId }).then((created) => {
                  if (created) {
                    setIsCreatingTask(false);
                    setSelectedId(created.id);
                  }
                });
              }}
              onReorderOrReparent={reparentOrReorderTask}
            />
          ) : viewMode === 'kanban' ? (
            <KanbanView
              todos={filteredTodos}
              allTodos={todos}
              now={now}
              selectedId={selectedId}
              onSelect={(id) => {
                setIsCreatingTask(false);
                setSelectedId(id);
              }}
              onUpdateTask={updateTask}
            />
          ) : (
            <CalendarView
              todos={filteredTodos}
              now={now}
              selectedId={selectedId}
              onSelect={(id) => {
                setIsCreatingTask(false);
                setSelectedId(id);
              }}
              onUpdateTask={updateTask}
            />
          )}
        </div>
      </main>

      {(selectedTask || isCreatingTask) && (
        <DetailPanel
          task={selectedTask}
          isCreating={isCreatingTask}
          defaultTag={selectedTag}
          categories={categories}
          subtasks={selectedSubtasks}
          now={now}
          aiSettings={aiSettings}
          onClose={() => {
            setIsCreatingTask(false);
            setSelectedId(null);
          }}
          onCreateSave={async (draft) => {
            const created = await addTask(draft.title, {
              status: draft.status,
              tag: draft.tag,
              deadline: draft.deadline,
              note: draft.note,
            });
            setIsCreatingTask(false);
            if (created) setSelectedId(created.id);
          }}
          onUpdate={updateTask}
          onDelete={async (id) => {
            await deleteTask(id);
            if (selectedId === id) setSelectedId(null);
          }}
          onAddSubtask={async (parentId, title, source) => {
            await addTask(title, { parentId, source });
          }}
          onAttachImage={addAttachmentFromBlob}
          onRemoveAttachment={removeAttachment}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          todos={todos}
          deletedTodos={deletedTodos}
          themeSettings={themeSettings}
          hasBackgroundImage={backgroundUrl !== null}
          onThemeChange={handleThemeChange}
          onUploadBackground={handleUploadBackground}
          onClearBackground={handleClearBackground}
          onClose={() => setSettingsOpen(false)}
          onImportTodos={importTodos}
          onRestoreDeleted={restoreDeletedTask}
          onHardDelete={hardDeleteTask}
          onRestoreAllDeleted={restoreAllDeleted}
          onHardDeleteAllDeleted={hardDeleteAllDeleted}
          onPurgeOrphans={purgeOrphans}
          onAiSettingsUpdated={setAiSettings}
        />
      )}

      <UndoToast
        undoState={undoState}
        errorMessage={errorMessage}
        onUndo={() => void undoDelete()}
        onClearError={clearError}
      />
      </div>
    </div>
  );
}

export default App;
