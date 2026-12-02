import { CornerDownRight, RotateCcw, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import type { TodoItem } from '../../domain/entities/TodoItem';
import { buildTodoTree, flattenTodoTree } from '../../domain/tree/treeUtils';

interface DeletedTasksModalProps {
  deletedTodos: TodoItem[];
  onClose: () => void;
  onRestore: (id: string) => Promise<void>;
  onHardDelete: (id: string) => Promise<void>;
  onRestoreAll: () => Promise<void>;
  onHardDeleteAll: () => Promise<void>;
}

export function DeletedTasksModal({
  deletedTodos,
  onClose,
  onRestore,
  onHardDelete,
  onRestoreAll,
  onHardDeleteAll,
}: DeletedTasksModalProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const rows = useMemo(() => {
    const tree = buildTodoTree(deletedTodos, { includeDeleted: true });
    return flattenTodoTree(tree);
  }, [deletedTodos]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-slate-300" />
            <h2 className="text-sm font-semibold text-slate-100">
              Công việc đã xóa ({deletedTodos.length})
            </h2>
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

        {deletedTodos.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void onRestoreAll()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-xs font-medium text-blue-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Hoàn tác tất cả
            </button>

            {confirmEmpty ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-red-300">Xóa vĩnh viễn toàn bộ?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEmpty(false);
                    void onHardDeleteAll();
                  }}
                  className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-xs font-medium text-white"
                >
                  Xác nhận
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
                >
                  {UI_TEXT.actions.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-xs font-medium text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa vĩnh viễn tất cả
              </button>
            )}
          </div>
        )}

        <div className="p-4 overflow-y-auto flex-1 space-y-1.5">
          {rows.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Chưa có công việc nào trong thùng rác.
            </p>
          ) : (
            rows.map(({ item, depth }) => (
              <div
                key={item.id}
                style={{ paddingLeft: `${12 + Math.min(depth, 6) * 20}px` }}
                className="flex items-center justify-between gap-2 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {depth > 0 && (
                    <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs text-slate-200 truncate">{item.title}</span>
                  {item.tag && (
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                      {item.tag}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onRestore(item.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-[11px] text-blue-300"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {UI_TEXT.actions.undo}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onHardDelete(item.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-[11px] text-red-300"
                  >
                    <Trash2 className="w-3 h-3" />
                    Xóa vĩnh viễn
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
