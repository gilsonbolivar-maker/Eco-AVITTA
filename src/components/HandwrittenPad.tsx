import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, RotateCcw, Trash2 } from 'lucide-react';

interface HandwrittenPadProps {
  initialDataUrl?: string;
  onChangeDataUrl: (dataUrl: string | undefined) => void;
}

type PenColor = '#1d2921' | '#2e5e3d' | '#9e4b2b';

const INK_OPTIONS: Array<{ color: PenColor; label: string }> = [
  { color: '#1d2921', label: 'Grafite' },
  { color: '#2e5e3d', label: 'Verde-musgo' },
  { color: '#9e4b2b', label: 'Terracota' },
];

const WIDTH_OPTIONS: Array<{ width: number; label: string }> = [
  { width: 2, label: 'Fina' },
  { width: 3.5, label: 'Média' },
  { width: 6, label: 'Grossa' },
];

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 460;

export const HandwrittenPad: React.FC<HandwrittenPadProps> = ({
  initialDataUrl,
  onChangeDataUrl,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyStackRef = useRef<string[]>([]);

  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [inkColor, setInkColor] = useState<PenColor>('#1d2921');
  const [strokeWidth, setStrokeWidth] = useState<number>(3.5);
  const [strokeCount, setStrokeCount] = useState<number>(initialDataUrl ? 1 : 0);
  const [canUndo, setCanUndo] = useState<boolean>(false);

  const drawRuledBackground = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#fdfbf6';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle ruled notebook lines
    ctx.strokeStyle = '#e7e0cf';
    ctx.lineWidth = 1;
    for (let y = 44; y < CANVAS_HEIGHT; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CANVAS_WIDTH, y + 0.5);
      ctx.stroke();
    }

    // Gentle left margin line
    ctx.strokeStyle = '#dfcab8';
    ctx.beginPath();
    ctx.moveTo(56.5, 0);
    ctx.lineTo(56.5, CANVAS_HEIGHT);
    ctx.stroke();
  }, []);

  // Initialize ruled sheet + restore saved sketch if present
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawRuledBackground(ctx);

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      };
      img.src = initialDataUrl;
    }
    // Only initialize on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const pushSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const snap = canvas.toDataURL('image/png');
      historyStackRef.current = [...historyStackRef.current.slice(-14), snap];
      setCanUndo(true);
    } catch {
      // Ignore snapshot error
    }
  };

  const commitDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      onChangeDataUrl(url);
    } catch {
      // Ignore serialization error
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    pushSnapshot();

    const pt = getCanvasPoint(e);
    drawingRef.current = true;
    lastPointRef.current = pt;

    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    const width =
      tool === 'eraser'
        ? 22
        : Math.max(1.2, strokeWidth * (0.75 + pressure * 0.65));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#fdfbf6' : inkColor;
    ctx.fillStyle = tool === 'eraser' ? '#fdfbf6' : inkColor;
    ctx.lineWidth = width;

    // Draw initial dot so quick taps register
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, width / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.preventDefault();
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current;
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    const width =
      tool === 'eraser'
        ? 22
        : Math.max(1.2, strokeWidth * (0.75 + pressure * 0.65));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#fdfbf6' : inkColor;
    ctx.lineWidth = width;

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture wasn't set
    }
    setStrokeCount((c) => c + 1);
    commitDrawing();
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyStackRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previous = historyStackRef.current[historyStackRef.current.length - 1];
    historyStackRef.current = historyStackRef.current.slice(0, -1);
    setCanUndo(historyStackRef.current.length > 0);

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      commitDrawing();
    };
    img.src = previous;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    pushSnapshot();
    drawRuledBackground(ctx);
    setStrokeCount(0);
    onChangeDataUrl(undefined);
  };

  return (
    <div className="space-y-3">
      {/* Calm Drawing Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ded6c6] bg-[#f4efe4] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={tool === 'pen'}
            onClick={() => setTool('pen')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              tool === 'pen'
                ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'border-[#d4ccb9] bg-[#faf7f0] text-[#3f5045] hover:border-[#7da688]'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Caneta</span>
          </button>

          <button
            type="button"
            aria-pressed={tool === 'eraser'}
            onClick={() => setTool('eraser')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              tool === 'eraser'
                ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'border-[#d4ccb9] bg-[#faf7f0] text-[#3f5045] hover:border-[#7da688]'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Borracha</span>
          </button>

          <div className="flex items-center gap-1.5 pl-1" role="group" aria-label="Cor da tinta">
            {INK_OPTIONS.map((opt) => (
              <button
                key={opt.color}
                type="button"
                aria-label={`Tinta ${opt.label}`}
                aria-pressed={tool === 'pen' && inkColor === opt.color}
                onClick={() => {
                  setTool('pen');
                  setInkColor(opt.color);
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                  tool === 'pen' && inkColor === opt.color
                    ? 'scale-110 border-[#4a7c59] bg-[#e2efe4]'
                    : 'border-[#d4ccb9] bg-[#faf7f0]'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: opt.color }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 pl-1" role="group" aria-label="Espessura do traço">
            {WIDTH_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={strokeWidth === opt.width}
                onClick={() => {
                  setTool('pen');
                  setStrokeWidth(opt.width);
                }}
                className={`min-h-[34px] rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                  strokeWidth === opt.width
                    ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                    : 'border-[#d4ccb9] bg-[#faf7f0] text-[#516156]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            aria-label="Desfazer último traço"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#d4ccb9] bg-[#faf7f0] px-2.5 py-1.5 text-xs font-medium text-[#3f5045] hover:border-[#7da688] disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Desfazer</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Limpar folha do caderno"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#d4ccb9] bg-[#faf7f0] px-2.5 py-1.5 text-xs font-medium text-[#6b4c08] hover:border-[#d8b768] hover:bg-[#f8edd4]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpar</span>
          </button>
        </div>
      </div>

      {/* Ruled Canvas Surface */}
      <div className="overflow-hidden rounded-xl border border-[#cfc7b6] bg-[#fdfbf6] shadow-inner">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          data-testid="handwritten-canvas"
          data-strokes={strokeCount}
          aria-label="Folha pautada para anotações à mão"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[260px] w-full cursor-crosshair touch-none sm:h-[320px]"
        />
      </div>

      <p className="text-xs text-[#516156]">
        Escreva com caneta digital, dedo ou mouse. Sua folha manuscrita fica salva junto com o registro da sessão.
      </p>
    </div>
  );
};
