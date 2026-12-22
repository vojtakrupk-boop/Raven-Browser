import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  Eraser,
  Grid3X3,
  Highlighter,
  Minus,
  PenTool,
  Redo2,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import { pushToast, triggerAnimatedDownloadToast } from '../../core/toastBus';

type BoardTool = 'pen' | 'highlighter' | 'eraser' | 'line' | 'rect' | 'circle';
type BoardBg = 'plain' | 'dots' | 'grid' | 'dark';

interface RavenBoardAppProps {
  onRecordDownload?: (filename: string, sizeBytes: number, mimeType: string) => void;
}

const BOARD_STORAGE_KEY = 'raven_board_canvas_v1';
const BOARD_BG_STORAGE_KEY = 'raven_board_bg_v1';

const COLORS = [
  '#1F2937',
  '#FFFFFF',
  '#1A73E8',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
];

const BG_OPTIONS: Array<{ id: BoardBg; label: string; canvasBg: string; lineColor: string }> = [
  { id: 'plain', label: 'Čistá', canvasBg: '#FFFFFF', lineColor: 'transparent' },
  { id: 'dots', label: 'Tečky', canvasBg: '#FAFBFD', lineColor: '#CBD5E1' },
  { id: 'grid', label: 'Mřížka', canvasBg: '#FFFFFF', lineColor: '#E2E8F0' },
  { id: 'dark', label: 'Tmavá', canvasBg: '#181A1F', lineColor: '#2E323A' },
];

const MAX_HISTORY = 25;

export function RavenBoardApp({ onRecordDownload }: RavenBoardAppProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);

  const [tool, setTool] = useState<BoardTool>('pen');
  const [color, setColor] = useState('#1A73E8');
  const [brushSize, setBrushSize] = useState(4);
  const [bgMode, setBgMode] = useState<BoardBg>(() => {
    try {
      const saved = window.localStorage.getItem(BOARD_BG_STORAGE_KEY) as BoardBg | null;
      if (saved && BG_OPTIONS.some((o) => o.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'dots';
  });

  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const activeBg = BG_OPTIONS.find((o) => o.id === bgMode) || BG_OPTIONS[1];

  const persistCanvas = useCallback((canvas: HTMLCanvasElement) => {
    try {
      const dataUrl = canvas.toDataURL('image/png');
      window.localStorage.setItem(BOARD_STORAGE_KEY, dataUrl);
      return dataUrl;
    } catch {
      return '';
    }
  }, []);

  const pushHistory = useCallback(
    (dataUrl: string) => {
      if (!dataUrl) return;
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const next = [...sliced, dataUrl].slice(-MAX_HISTORY);
        setHistoryIndex(next.length - 1);
        return next;
      });
    },
    [historyIndex]
  );

  const restoreDataUrlToCanvas = useCallback((dataUrl: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!dataUrl) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    };
    img.src = dataUrl;
  }, []);

  // Initialize high-DPI canvas & load saved sketch
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeAndRestore = (savedUrl?: string | null) => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width === Math.floor(w * dpr) && canvas.height === Math.floor(h * dpr)) return;

      const prevUrl = savedUrl !== undefined ? savedUrl : canvas.toDataURL('image/png');
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }

      if (prevUrl) {
        const img = new Image();
        img.onload = () => {
          const c = canvas.getContext('2d');
          if (!c) return;
          c.save();
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.drawImage(img, 0, 0, canvas.width, canvas.height);
          c.restore();
        };
        img.src = prevUrl;
      }
    };

    let initialSaved: string | null = null;
    try {
      initialSaved = window.localStorage.getItem(BOARD_STORAGE_KEY);
    } catch {
      initialSaved = null;
    }

    resizeAndRestore(initialSaved);
    const blankOrSaved = initialSaved || canvas.toDataURL('image/png');
    setHistory([blankOrSaved]);
    setHistoryIndex(0);

    const observer = new ResizeObserver(() => resizeAndRestore());
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOARD_BG_STORAGE_KEY, bgMode);
    } catch {
      // ignore
    }
  }, [bgMode]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const applyToolContext = (ctx: CanvasRenderingContext2D) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = brushSize * 3.2;
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize * 3.5;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pos = getPointerPos(e);
    drawingRef.current = true;
    startPointRef.current = pos;

    applyToolContext(ctx);

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      snapshotBeforeShapeRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } else {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
      ctx.stroke();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    const start = startPointRef.current;

    if ((tool === 'line' || tool === 'rect' || tool === 'circle') && start && snapshotBeforeShapeRef.current) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      applyToolContext(ctx);
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(pos.x, pos.y);
      } else if (tool === 'rect') {
        ctx.rect(start.x, start.y, pos.x - start.x, pos.y - start.y);
      } else {
        const rx = (pos.x - start.x) / 2;
        const ry = (pos.y - start.y) / 2;
        ctx.ellipse(start.x + rx, start.y + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      return;
    }

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    startPointRef.current = null;
    snapshotBeforeShapeRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.closePath();
    }
    const url = persistCanvas(canvas);
    pushHistory(url);
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    const url = history[nextIdx];
    restoreDataUrlToCanvas(url);
    try {
      window.localStorage.setItem(BOARD_STORAGE_KEY, url);
    } catch {
      // ignore
    }
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    const url = history[nextIdx];
    restoreDataUrlToCanvas(url);
    try {
      window.localStorage.setItem(BOARD_STORAGE_KEY, url);
    } catch {
      // ignore
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    const url = persistCanvas(canvas);
    pushHistory(url);
    pushToast({ title: 'Tabule byla vymazána', kind: 'info', durationMs: 1800 });
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ectx = exportCanvas.getContext('2d');
    if (!ectx) return;

    // Fill background color
    ectx.fillStyle = activeBg.canvasBg;
    ectx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Draw grid or dots pattern if active
    const step = 32 * Math.min(window.devicePixelRatio || 1, 2);
    if (bgMode === 'dots') {
      ectx.fillStyle = activeBg.lineColor;
      for (let x = step; x < exportCanvas.width; x += step) {
        for (let y = step; y < exportCanvas.height; y += step) {
          ectx.beginPath();
          ectx.arc(x, y, 1.5, 0, Math.PI * 2);
          ectx.fill();
        }
      }
    } else if (bgMode === 'grid') {
      ectx.strokeStyle = activeBg.lineColor;
      ectx.lineWidth = 1;
      for (let x = 0; x < exportCanvas.width; x += step) {
        ectx.beginPath();
        ectx.moveTo(x, 0);
        ectx.lineTo(x, exportCanvas.height);
        ectx.stroke();
      }
      for (let y = 0; y < exportCanvas.height; y += step) {
        ectx.beginPath();
        ectx.moveTo(0, y);
        ectx.lineTo(exportCanvas.width, y);
        ectx.stroke();
      }
    }

    ectx.drawImage(canvas, 0, 0);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const filename = `raven-tabule-${new Date().toISOString().slice(0, 10)}.png`;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    const estBytes = Math.round((dataUrl.length * 3) / 4);
    triggerAnimatedDownloadToast(filename, `${Math.max(1, Math.round(estBytes / 1024))} KB`);
    onRecordDownload?.(filename, estBytes, 'image/png');
  };

  // Keyboard shortcuts inside board
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const tools: Array<{ id: BoardTool; label: string; icon: typeof PenTool }> = [
    { id: 'pen', label: 'Pero', icon: PenTool },
    { id: 'highlighter', label: 'Zvýrazňovač', icon: Highlighter },
    { id: 'eraser', label: 'Guma', icon: Eraser },
    { id: 'line', label: 'Čára', icon: Minus },
    { id: 'rect', label: 'Obdélník', icon: Square },
    { id: 'circle', label: 'Kruh', icon: Circle },
  ];

  const bgStyle: React.CSSProperties =
    bgMode === 'dots'
      ? {
          backgroundColor: activeBg.canvasBg,
          backgroundImage: `radial-gradient(${activeBg.lineColor} 1.25px, transparent 1.25px)`,
          backgroundSize: '28px 28px',
        }
      : bgMode === 'grid'
      ? {
          backgroundColor: activeBg.canvasBg,
          backgroundImage: `linear-gradient(to right, ${activeBg.lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${activeBg.lineColor} 1px, transparent 1px)`,
          backgroundSize: '28px 28px',
        }
      : { backgroundColor: activeBg.canvasBg };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#F4F6FA] dark:bg-[#181A1F] text-[#202124] dark:text-[#E8EAED] overflow-hidden">
      {/* Toolbar */}
      <header className="px-4 py-2.5 bg-white dark:bg-[#202124] border-b border-[#E3E6EC] dark:border-[#2E3137] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13.5px] font-semibold pr-2 mr-1 border-r border-[#E3E6EC] dark:border-[#34373D]">
            Raven Tabule
          </span>

          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35]">
            {tools.map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  title={t.label}
                  aria-label={t.label}
                  aria-pressed={active}
                  className={`h-8 w-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                    active
                      ? 'bg-[#1A73E8] text-white shadow-xs'
                      : 'text-[#4B515C] dark:text-[#BDC1C6] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-[#E3E6EC] dark:bg-[#34373D] mx-1" />

          {/* Colors */}
          <div className="flex items-center gap-1">
            {COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setColor(hex);
                  if (tool === 'eraser') setTool('pen');
                }}
                aria-label={`Barva ${hex}`}
                className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                  color === hex && tool !== 'eraser'
                    ? 'scale-110 ring-2 ring-[#1A73E8] ring-offset-1 dark:ring-offset-[#202124] border-white'
                    : 'border-black/20 dark:border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <div className="h-5 w-px bg-[#E3E6EC] dark:bg-[#34373D] mx-1" />

          {/* Size */}
          <label className="inline-flex items-center gap-2 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
            <span>Tloušťka</span>
            <input
              type="range"
              min={2}
              max={18}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-20 accent-[#1A73E8] cursor-pointer"
            />
            <span className="font-mono-tabular w-5 text-right">{brushSize}</span>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Background mode */}
          <div className="inline-flex items-center gap-1 px-2 h-8 rounded-lg bg-[#F1F3F4] dark:bg-[#2C2F35] text-[11.5px]">
            <Grid3X3 className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6]" />
            <select
              aria-label="Pozadí tabule"
              value={bgMode}
              onChange={(e) => setBgMode(e.target.value as BoardBg)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              {BG_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="text-[#202124]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            title="Zpět (Ctrl+Z)"
            aria-label="Zpět"
            className="h-8 w-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            title="Znovu (Ctrl+Shift+Z)"
            aria-label="Znovu"
            className="h-8 w-8 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Vymazat tabuli"
            aria-label="Vymazat tabuli"
            className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center gap-1 text-[12px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vymazat</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="h-8 px-3 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Stáhnout PNG</span>
          </button>
        </div>
      </header>

      {/* Drawing Canvas */}
      <div ref={containerRef} className="flex-1 min-h-0 relative overflow-hidden" style={bgStyle}>
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block touch-none cursor-crosshair w-full h-full"
        />
      </div>
    </div>
  );
}
