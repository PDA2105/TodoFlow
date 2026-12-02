import { RotateCcw, X } from 'lucide-react';
import { UI_TEXT } from '../constants/i18n';
import type { UndoState } from '../hooks/useTodos';

interface UndoToastProps {
  undoState: UndoState | null;
  errorMessage: string | null;
  onUndo: () => void;
  onClearError: () => void;
}

export function UndoToast({
  undoState,
  errorMessage,
  onUndo,
  onClearError,
}: UndoToastProps) {
  if (!undoState && !errorMessage) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-red-950/95 border border-red-500/40 text-red-200 text-sm shadow-lg"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-red-300 hover:text-white p-0.5"
            aria-label={UI_TEXT.actions.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {undoState && (
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-sm shadow-lg">
          <span className="truncate max-w-[260px]">
            {UI_TEXT.actions.deleteTask}: <strong className="font-medium">{undoState.label}</strong>
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {UI_TEXT.actions.undo}
          </button>
        </div>
      )}
    </div>
  );
}
