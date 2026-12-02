import { Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { UI_TEXT } from '../../constants/i18n';
import type { AiSubtaskSuggestion } from '../../domain/services/IAiAssistantService';

interface AiBreakdownPreviewProps {
  suggestions: AiSubtaskSuggestion[];
  onApply: (selected: AiSubtaskSuggestion[]) => Promise<void>;
  onDismiss: () => void;
}

export function AiBreakdownPreview({
  suggestions,
  onApply,
  onDismiss,
}: AiBreakdownPreviewProps) {
  const [checkedIndices, setCheckedIndices] = useState<Set<number>>(
    () => new Set(suggestions.map((_, idx) => idx))
  );

  const toggleIndex = (idx: number) => {
    setCheckedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleApply = () => {
    const selected = suggestions.filter((_, idx) => checkedIndices.has(idx));
    if (selected.length === 0) return;
    void onApply(selected);
  };

  return (
    <div className="rounded-lg border border-indigo-500/40 bg-indigo-950/25 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          {UI_TEXT.ai.previewTitle}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-200 p-0.5"
          aria-label={UI_TEXT.actions.cancel}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        {suggestions.map((item, idx) => (
          <label
            key={`${item.title}-${idx}`}
            className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={checkedIndices.has(idx)}
              onChange={() => toggleIndex(idx)}
              className="mt-0.5"
            />
            <span className="flex-1">{item.title}</span>
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={handleApply}
        className="w-full py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
      >
        {UI_TEXT.ai.applyBtn}
      </button>
    </div>
  );
}
