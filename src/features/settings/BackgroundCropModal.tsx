import { Check, Move, X, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { UI_TEXT } from '../../constants/i18n';

interface BackgroundCropModalProps {
  file: File;
  onCancel: () => void;
  onConfirm: (croppedWebP: Blob) => Promise<void>;
}

const OUTPUT_WIDTH = 1600;
const OUTPUT_HEIGHT = 900;

export function BackgroundCropModal({
  file,
  onCancel,
  onConfirm,
}: BackgroundCropModalProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const clampOffset = (nextX: number, nextY: number, currentZoom: number) => {
    const frame = frameRef.current;
    if (!frame || !naturalSize) return { x: nextX, y: nextY };

    const fw = frame.clientWidth;
    const fh = frame.clientHeight;
    const baseScale = Math.max(fw / naturalSize.w, fh / naturalSize.h);
    const renderedW = naturalSize.w * baseScale * currentZoom;
    const renderedH = naturalSize.h * baseScale * currentZoom;

    const maxOffsetX = Math.max(0, (renderedW - fw) / 2);
    const maxOffsetY = Math.max(0, (renderedH - fh) / 2);

    return {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, nextX)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, nextY)),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleConfirm = async () => {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img || !naturalSize) return;

    setSaving(true);
    try {
      const fw = frame.clientWidth;
      const fh = frame.clientHeight;
      const baseScale = Math.max(fw / naturalSize.w, fh / naturalSize.h);
      const totalScale = baseScale * zoom;

      const renderedW = naturalSize.w * totalScale;
      const renderedH = naturalSize.h * totalScale;

      const imgLeft = (fw - renderedW) / 2 + offset.x;
      const imgTop = (fh - renderedH) / 2 + offset.y;

      const sx = Math.max(0, -imgLeft / totalScale);
      const sy = Math.max(0, -imgTop / totalScale);
      const sw = Math.min(naturalSize.w - sx, fw / totalScale);
      const sh = Math.min(naturalSize.h - sy, fh / totalScale);

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

      const webpBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/webp', 0.85);
      });
      if (webpBlob) {
        await onConfirm(webpBlob);
      }
    } finally {
      setSaving(false);
    }
  };

  const displayStyle = (() => {
    const frame = frameRef.current;
    if (!frame || !naturalSize) return undefined;
    const fw = frame.clientWidth;
    const fh = frame.clientHeight;
    const baseScale = Math.max(fw / naturalSize.w, fh / naturalSize.h);
    const w = naturalSize.w * baseScale * zoom;
    const h = naturalSize.h * baseScale * zoom;
    return {
      width: `${w}px`,
      height: `${h}px`,
      transform: `translate(${offset.x}px, ${offset.y}px)`,
    };
  })();

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Move className="w-4 h-4 text-slate-300" />
            <h2 className="text-sm font-semibold text-slate-100">
              Chọn vùng ảnh làm hình nền
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label={UI_TEXT.actions.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-950 border-2 border-blue-500/70 flex items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none"
          >
            {imageUrl && (
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Xem trước vùng cắt"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                }}
                style={displayStyle}
                className="max-w-none pointer-events-none select-none"
              />
            )}

            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="border border-white/15" />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ZoomIn className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => {
                const nextZoom = Number(e.target.value);
                setZoom(nextZoom);
                setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
              }}
              className="flex-1 accent-blue-500"
            />
            <span className="text-xs text-slate-300 tabular-nums w-10 text-right">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <p className="text-[11px] text-slate-400">
            Kéo ảnh trong khung để chọn vị trí muốn hiển thị, dùng thanh trượt để phóng to/thu nhỏ.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
            >
              {UI_TEXT.actions.cancel}
            </button>
            <button
              type="button"
              disabled={saving || !naturalSize}
              onClick={() => void handleConfirm()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-semibold text-white"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Đang xử lý...' : 'Áp dụng ảnh nền'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
