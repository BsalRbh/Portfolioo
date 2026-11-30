"use client";

// Draw-on-the-page layer for the Ledger edition: pen, highlighter and
// eraser over the whole document. Strokes are stored as vectors in
// coordinates relative to the .lg-book column (so they stay on the text
// they were drawn on when the window is resized) and painted onto a
// viewport-sized fixed canvas that re-renders on scroll — a canvas the
// height of the full page would cost hundreds of MB on a 2x screen.
// Drawings are private to the visitor and persist in localStorage.

import { useCallback, useEffect, useRef, useState } from "react";

type Tool = "pen" | "marker" | "eraser" | "stamp";
type Stroke = {
  t: Tool;
  c: string;
  w: number;
  p: number[]; // flat [x0, y0, x1, y1, …] in book coordinates; a stamp is one point
  s?: string; // stamp text
  r?: number; // stamp rotation, radians
  b?: [number, number, number, number]; // bbox, computed lazily, not persisted
};

const STORAGE_KEY = "ledger-ink-v1";
const MAX_HISTORY = 100;

const PEN_COLORS = [
  { name: "Navy ink", v: "#1a2b4c" },
  { name: "Red ink", v: "#b3261e" },
  { name: "Green ink", v: "#2e6b3f" },
  { name: "Pencil", v: "#6e6e6e" },
];
const MARKER_COLORS = [
  { name: "Yellow", v: "#ffd93b" },
  { name: "Pink", v: "#ff8fb1" },
  { name: "Mint", v: "#7fe0b0" },
];
const STAMP_COLORS = [PEN_COLORS[1], PEN_COLORS[0], PEN_COLORS[2]]; // red first, like the "OPEN" stamp
const STAMPS = ["PAID", "APPROVED", "VOID", "AUDITED", "RECEIVED", "HIRED"];
const WIDTH: Record<Tool, number> = { pen: 2.5, marker: 20, eraser: 28, stamp: 0 };

// ── Rubber stamps ──
// Rendered once per (text, colour) onto an offscreen canvas — double
// border, mono caps, then speckled with destination-out for the worn-ink
// look of the hero's "OPEN" stamp — and blitted rotated on every frame.
const STAMP_FONT_PX = 30;
const stampCache = new Map<string, HTMLCanvasElement>();
let stampFont = "ui-monospace, monospace";

function stampImage(text: string, color: string): HTMLCanvasElement {
  const key = `${text}|${color}|${stampFont}`;
  const hit = stampCache.get(key);
  if (hit) return hit;

  const scale = 2; // crisp on 2x screens
  const font = `600 ${STAMP_FONT_PX}px ${stampFont}`;
  const spacing = STAMP_FONT_PX * 0.16;
  const m = document.createElement("canvas").getContext("2d")!;
  m.font = font;
  const chars = [...text];
  const textW = chars.reduce((w, ch) => w + m.measureText(ch).width, 0) + spacing * (chars.length - 1);
  const padX = 20, h = STAMP_FONT_PX + 26, w = textW + padX * 2, margin = 4;

  const c = document.createElement("canvas");
  c.width = (w + margin * 2) * scale;
  c.height = (h + margin * 2) * scale;
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.translate(margin, margin);
  ctx.strokeStyle = ctx.fillStyle = color;

  const box = (inset: number, lw: number, r: number) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r);
    ctx.stroke();
  };
  box(1.5, 3, 7);
  box(6.5, 1.5, 4);

  ctx.font = font;
  ctx.textBaseline = "middle";
  let x = padX;
  for (const ch of chars) {
    ctx.fillText(ch, x, h / 2 + 1);
    x += ctx.measureText(ch).width + spacing;
  }

  // Wear: punch out random specks so it reads as inked rubber, not vector.
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < (w * h) / 9; i++) {
    ctx.globalAlpha = Math.random() * 0.7;
    const r = Math.random() * 1.3 + 0.2;
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }

  stampCache.set(key, c);
  return c;
}

// ── Cursors: the tool itself, tip on the hotspot ──
const CURSOR_PATHS: Record<Tool, { d: string; hot: [number, number] }> = {
  pen: {
    d: "M4 20l1.2-4.4L16.5 4.3a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20zM14.5 6.3l3.2 3.2",
    hot: [4, 20],
  },
  marker: {
    d: "M9 15l-3 3h-3l1.5-4.5M4.5 13.5l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9.5 18.5",
    hot: [3, 18],
  },
  eraser: {
    d: "M5.2 15.8l9.9-9.9a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L12 18.6a4.5 4.5 0 0 1-3.2 1.4H8.6a2 2 0 0 1-1.4-.6l-2-2a2 2 0 0 1 0-2.8zM9.5 11.5l5 5",
    hot: [7, 17],
  },
  stamp: {
    d: "M9.5 3h5v4.2a1.8 1.8 0 0 1-1 1.6V11h4.3a2 2 0 0 1 2 2v3.5H4.2V13a2 2 0 0 1 2-2h4.3V8.8a1.8 1.8 0 0 1-1-1.6V3zM4.2 20h15.6",
    hot: [12, 20],
  },
};

function cursorFor(tool: Tool, color: string): string {
  const { d, hot } = CURSOR_PATHS[tool];
  const k = 30 / 24; // 24-unit icon drawn into a 30px cursor
  const tip =
    tool === "eraser"
      ? ""
      : `<circle cx="${hot[0]}" cy="${hot[1]}" r="2.3" fill="${color}" stroke="#1a2b4c" stroke-width="1"/>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${d}" stroke="#fff" stroke-width="4"/>` +
    `<path d="${d}" stroke="#1a2b4c" stroke-width="1.7"/>${tip}</svg>`;
  const [hx, hy] = [Math.round(hot[0] * k), Math.round(hot[1] * k)];
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hx} ${hy}, crosshair`;
}

function bbox(s: Stroke) {
  if (s.b) return s.b;
  if (s.t === "stamp") {
    const [x, y] = s.p;
    return (s.b = [x - 160, y - 160, x + 160, y + 160]); // generous: rotated, any text
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < s.p.length; i += 2) {
    const x = s.p[i], y = s.p[i + 1];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  s.b = [x0, y0, x1, y1];
  return s.b;
}

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  const p = s.p;
  if (p.length < 2) return;
  if (s.t === "stamp") {
    const img = stampImage(s.s ?? "PAID", s.c);
    const w = img.width / 2, h = img.height / 2;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.88;
    ctx.translate(p[0], p[1]);
    ctx.rotate(s.r ?? 0);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    return;
  }
  ctx.globalCompositeOperation = s.t === "eraser" ? "destination-out" : "source-over";
  ctx.globalAlpha = s.t === "marker" ? 0.42 : 1;
  ctx.strokeStyle = ctx.fillStyle = s.t === "eraser" ? "#000" : s.c;
  ctx.lineWidth = s.w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (p.length === 2) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], s.w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Quadratic curves through midpoints — smooths jittery pointer input.
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length - 2; i += 2) {
    const mx = (p[i] + p[i + 2]) / 2;
    const my = (p[i + 1] + p[i + 3]) / 2;
    ctx.quadraticCurveTo(p[i], p[i + 1], mx, my);
  }
  ctx.lineTo(p[p.length - 2], p[p.length - 1]);
  ctx.stroke();
}

function load(): Stroke[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(strokes: Stroke[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(strokes.map(({ t, c, w, p, s, r }) => ({ t, c, w, p, s, r }))));
  } catch {
    /* private mode / quota — drawings just won't survive a reload */
  }
}

export function LedgerInk() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const history = useRef<Stroke[][]>([]);
  const current = useRef<Stroke | null>(null);
  const raf = useRef(0);

  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<Tool>("pen");
  const [penColor, setPenColor] = useState(PEN_COLORS[0].v);
  const [markerColor, setMarkerColor] = useState(MARKER_COLORS[0].v);
  const [stampColor, setStampColor] = useState(STAMP_COLORS[0].v);
  const [stampText, setStampText] = useState(STAMPS[0]);
  const [, setRev] = useState(0); // bump to refresh undo/clear button state

  const book = () => document.querySelector<HTMLElement>(".v-ledger .lg-book");

  const render = useCallback(() => {
    raf.current = 0;
    const c = canvasRef.current;
    const b = book();
    if (!c || !b) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    const r = b.getBoundingClientRect();
    ctx.setTransform(dpr, 0, 0, dpr, r.left * dpr, r.top * dpr);
    // Visible band in book coordinates, padded by the widest brush.
    const top = -r.top - 40;
    const bottom = -r.top + window.innerHeight + 40;
    for (const s of strokes.current) {
      const [, y0, , y1] = bbox(s);
      if (y1 >= top && y0 <= bottom) drawStroke(ctx, s);
    }
    if (current.current) drawStroke(ctx, current.current);
  }, []);

  const schedule = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(render);
  }, [render]);

  const commit = useCallback(
    (next: Stroke[]) => {
      history.current.push(strokes.current);
      if (history.current.length > MAX_HISTORY) history.current.shift();
      strokes.current = next;
      save(next);
      setRev((n) => n + 1);
      schedule();
    },
    [schedule],
  );

  const undo = useCallback(() => {
    const prev = history.current.pop();
    if (!prev) return;
    strokes.current = prev;
    save(prev);
    setRev((n) => n + 1);
    schedule();
  }, [schedule]);

  const clear = useCallback(() => {
    if (strokes.current.length) commit([]); // undoable
  }, [commit]);

  // Load saved drawings, size the canvas, and keep it in sync with scroll/layout.
  useEffect(() => {
    strokes.current = load();
    setRev((n) => n + 1); // enable "Clear" for drawings restored from storage
    // Stamps use the page's mono face (next/font exposes it as --lg-mono).
    const root = document.querySelector<HTMLElement>(".v-ledger");
    const mono = root && getComputedStyle(root).getPropertyValue("--lg-mono").trim();
    if (mono) stampFont = `${mono}, ui-monospace, monospace`;
    document.fonts?.ready.then(() => {
      stampCache.clear();
      schedule();
    });
    const c = canvasRef.current;
    if (!c) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(window.innerWidth * dpr);
      c.height = Math.round(window.innerHeight * dpr);
      render();
    };
    resize();
    // Another tab saved: adopt its drawings so the next save here
    // doesn't overwrite them with this tab's stale copy.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      strokes.current = load();
      history.current = [];
      setRev((n) => n + 1);
      schedule();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", schedule, { passive: true });
    const b = book();
    const ro = b ? new ResizeObserver(schedule) : null;
    if (b) ro?.observe(b);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", schedule);
      ro?.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [render, schedule]);

  // Pointer handling: one pointer draws, two fingers scroll the page
  // (touch-action is off while drawing, so the browser won't).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !open) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let panning = false;
    let pendingStamp: { x: number; y: number; cx: number; cy: number } | null = null;

    const toBook = (e: PointerEvent) => {
      const r = book()!.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      c.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        // Second finger landed: abandon the stroke the first one started.
        panning = true;
        current.current = null;
        schedule();
        return;
      }
      if (tool === "stamp") {
        // Placed on release, so a two-finger scroll doesn't leave stamps behind.
        const [x, y] = toBook(e);
        pendingStamp = { x, y, cx: e.clientX, cy: e.clientY };
        return;
      }
      const color = tool === "pen" ? penColor : tool === "marker" ? markerColor : "#000";
      current.current = { t: tool, c: color, w: WIDTH[tool], p: toBook(e) };
      schedule();
    };

    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (panning) {
        // Each finger contributes half, so the page follows their average.
        window.scrollBy((prev.x - e.clientX) / 2, (prev.y - e.clientY) / 2);
        return;
      }
      const s = current.current;
      if (!s) return;
      const events = e.getCoalescedEvents?.() ?? [e];
      for (const ev of events.length ? events : [e]) {
        const [x, y] = toBook(ev);
        const lx = s.p[s.p.length - 2], ly = s.p[s.p.length - 1];
        if (Math.abs(x - lx) + Math.abs(y - ly) < 1.5) continue;
        s.p.push(x, y);
      }
      schedule();
    };

    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size > 0) return;
      const s = current.current;
      current.current = null;
      if (s && !panning) commit([...strokes.current, s]);
      const st = pendingStamp;
      pendingStamp = null;
      if (st && !panning && Math.hypot(e.clientX - st.cx, e.clientY - st.cy) < 12) {
        // Slight random tilt, mostly anticlockwise like a hand-thumped stamp.
        const r = ((Math.random() * 16 - 11) * Math.PI) / 180;
        commit([...strokes.current, { t: "stamp", c: stampColor, w: 0, p: [st.x, st.y], s: stampText, r }]);
      }
      panning = false;
      schedule();
    };

    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
    };
  }, [open, tool, penColor, markerColor, stampColor, stampText, commit, schedule]);

  // Shortcuts while the toolbox is open: P / M / E, Ctrl/⌘+Z, Esc.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target;
      if (el instanceof Element && el.closest("input, textarea, select, [contenteditable]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "p") setTool("pen");
      else if (k === "m") setTool("marker");
      else if (k === "e") setTool("eraser");
      else if (k === "s") setTool("stamp");
      else if (k === "escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, undo]);

  const palette = {
    pen: { colors: PEN_COLORS, active: penColor, set: setPenColor },
    marker: { colors: MARKER_COLORS, active: markerColor, set: setMarkerColor },
    stamp: { colors: STAMP_COLORS, active: stampColor, set: setStampColor },
    eraser: null,
  }[tool];
  const cursor = cursorFor(tool, palette?.active ?? "#fff");
  const hasInk = strokes.current.length > 0;

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`lg-ink-canvas${open ? " is-drawing" : ""}`}
        style={open ? { cursor } : undefined}
        aria-hidden
      />
      <div className={`lg-ink-tools${open ? " is-open" : ""}`} role="toolbar" aria-label="Drawing tools" aria-orientation="vertical">
        <button
          type="button"
          className="lg-ink-btn lg-ink-toggle"
          aria-pressed={open}
          aria-label={open ? "Stop drawing (Esc)" : "Draw on the page"}
          title={open ? "Stop drawing (Esc)" : "Draw on the page"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <IconClose /> : <IconPen />}
        </button>

        {open && (
          <>
            <ToolButton label="Pen (P)" active={tool === "pen"} onClick={() => setTool("pen")}>
              <IconPen />
            </ToolButton>
            <ToolButton label="Marker (M)" active={tool === "marker"} onClick={() => setTool("marker")}>
              <IconMarker />
            </ToolButton>
            <ToolButton label="Eraser (E)" active={tool === "eraser"} onClick={() => setTool("eraser")}>
              <IconEraser />
            </ToolButton>
            <div className="lg-ink-stampwrap">
              <ToolButton label="Rubber stamp (S)" active={tool === "stamp"} onClick={() => setTool("stamp")}>
                <IconStamp />
              </ToolButton>
              {tool === "stamp" && (
                <div className="lg-ink-flyout" role="group" aria-label="Stamp">
                  {STAMPS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="lg-ink-stampopt"
                      style={{ color: stampColor }}
                      aria-pressed={stampText === t}
                      onClick={() => setStampText(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {palette && (
              <div className="lg-ink-swatches" role="group" aria-label="Colour">
                {palette.colors.map((col) => (
                  <button
                    key={col.v}
                    type="button"
                    className="lg-ink-swatch"
                    style={{ background: col.v }}
                    aria-label={col.name}
                    title={col.name}
                    aria-pressed={palette.active === col.v}
                    onClick={() => palette.set(col.v)}
                  />
                ))}
              </div>
            )}

            <span className="lg-ink-sep" aria-hidden />
            <ToolButton label="Undo (Ctrl+Z)" disabled={history.current.length === 0} onClick={undo}>
              <IconUndo />
            </ToolButton>
            <ToolButton label="Clear page" disabled={!hasInk} onClick={clear}>
              <IconTrash />
            </ToolButton>
          </>
        )}
      </div>
    </>
  );
}

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="lg-ink-btn"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const IconPen = () => (
  <svg {...svg}>
    <path d="M4 20l1.2-4.4L16.5 4.3a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20z" />
    <path d="M14.5 6.3l3.2 3.2" />
  </svg>
);
const IconMarker = () => (
  <svg {...svg}>
    <path d="M9 15l-3 3h-3l1.5-4.5" />
    <path d="M4.5 13.5l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9.5 18.5" />
    <path d="M14 21h7" />
  </svg>
);
const IconEraser = () => (
  <svg {...svg}>
    <path d="M8.5 20H20" />
    <path d="M5.2 15.8l9.9-9.9a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L12 18.6a4.5 4.5 0 0 1-3.2 1.4H8.6a2 2 0 0 1-1.4-.6l-2-2a2 2 0 0 1 0-2.8z" />
    <path d="M9.5 11.5l5 5" />
  </svg>
);
const IconStamp = () => (
  <svg {...svg}>
    <path d={CURSOR_PATHS.stamp.d} />
  </svg>
);
const IconUndo = () => (
  <svg {...svg}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
const IconTrash = () => (
  <svg {...svg}>
    <path d="M4 7h16M10 11v6M14 11v6" />
    <path d="M5.5 7l1 12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
);
const IconClose = () => (
  <svg {...svg}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
