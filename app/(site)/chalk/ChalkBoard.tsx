"use client";
import { useEffect, useRef, useState } from "react";

// The live blackboard. Three jobs:
//  1. Write-on: every [data-w] element is "written" when it scrolls into view —
//     text is revealed left to right while chalk dust falls from the tip,
//     [data-w="draw"] doodles stroke themselves in, [data-w="fade"] blocks fade up.
//  2. Drawing: pick a chalk from the tray and draw anywhere. Strokes are kept in
//     page coordinates and redrawn on a viewport-sized canvas, so they scroll with
//     the text and survive resizes. The duster erases, "wipe" cleans the board.
//  3. Dust: a fixed canvas of short-lived particles shared by both.

type Chalk = "white" | "yellow" | "pink" | "blue";
type Tool = Chalk | "eraser" | "hand";
type Op = { kind: "chalk"; color: Chalk; pts: number[] } | { kind: "erase"; pts: number[] };
type Dust = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string };

const COLORS: Record<Chalk, string> = {
  white: "#f4f1e6",
  yellow: "#f3d36b",
  pink: "#f2a3b5",
  blue: "#9fd0e8",
};
const CHALKS = Object.keys(COLORS) as Chalk[];
const MAX_OPS = 300;
const NO_DRAW = "a, button, input, textarea, select, summary, details, label, [data-nodraw]";

/** Shared between the engine (effect) and the tray (React). */
type Engine = { setTool: (t: Tool) => void; wipe: () => void };

export function ChalkBoard() {
  const drawRef = useRef<HTMLCanvasElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [tool, setToolState] = useState<Tool>("white");

  useEffect(() => {
    const drawCanvas = drawRef.current!;
    const dustCanvas = dustRef.current!;
    const root = drawCanvas.closest<HTMLElement>(".v-chalk")!;
    const dctx = drawCanvas.getContext("2d")!;
    const pctx = dustCanvas.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ── Today's date, chalked in the corner like every morning ──
    const today = root.querySelector<HTMLTimeElement>("[data-today]");
    if (today) {
      const now = new Date();
      today.textContent = now.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      today.dateTime = now.toISOString().slice(0, 10);
    }

    // ── State ──
    let currentTool: Tool = "white";
    let ops: Op[] = [];
    let stroke: Op | null = null;
    let dust: Dust[] = [];
    let emitters: { el: Element; start: number; dur: number }[] = [];
    let wipe: { pts: number[]; start: number; dur: number; added: number; op: Op } | null = null;
    let dirty = true;
    let raf = 0;
    let dpr = 1;

    // Chalk texture: a speckled tile per colour, used as the stroke pattern so
    // lines look grainy instead of vector-clean.
    const patterns = {} as Record<Chalk, CanvasPattern>;
    for (const c of CHALKS) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 96;
      const t = tile.getContext("2d")!;
      const img = t.createImageData(96, 96);
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(COLORS[c].slice(i, i + 2), 16));
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = Math.random() < 0.24 ? 0 : 110 + Math.random() * 145;
      }
      t.putImageData(img, 0, 0);
      patterns[c] = dctx.createPattern(tile, "repeat")!;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [drawCanvas, dustCanvas]) {
        c.width = Math.round(window.innerWidth * dpr);
        c.height = Math.round(window.innerHeight * dpr);
      }
      dirty = true;
      kick();
    }

    function trace(pts: number[]) {
      dctx.beginPath();
      dctx.moveTo(pts[0], pts[1]);
      if (pts.length === 2) {
        dctx.lineTo(pts[0] + 0.1, pts[1] + 0.1);
        return;
      }
      for (let i = 2; i < pts.length - 2; i += 2) {
        const mx = (pts[i] + pts[i + 2]) / 2;
        const my = (pts[i + 1] + pts[i + 3]) / 2;
        dctx.quadraticCurveTo(pts[i], pts[i + 1], mx, my);
      }
      dctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    }

    function render() {
      dctx.setTransform(1, 0, 0, 1, 0, 0);
      dctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
      // Page coordinates → screen: patterns follow the transform, so the grain
      // stays glued to the stroke while scrolling.
      dctx.setTransform(dpr, 0, 0, dpr, -window.scrollX * dpr, -window.scrollY * dpr);
      dctx.lineCap = "round";
      dctx.lineJoin = "round";
      for (const op of ops) {
        if (op.pts.length < 2) continue;
        trace(op.pts);
        if (op.kind === "chalk") {
          dctx.globalCompositeOperation = "source-over";
          dctx.strokeStyle = patterns[op.color];
          dctx.globalAlpha = 0.22;
          dctx.lineWidth = 8;
          dctx.stroke();
          dctx.globalAlpha = 1;
          dctx.lineWidth = 3.6;
          dctx.stroke();
        } else {
          dctx.globalAlpha = 1;
          dctx.globalCompositeOperation = "destination-out";
          dctx.lineWidth = 46;
          dctx.stroke();
          // the faint haze a duster always leaves behind
          dctx.globalCompositeOperation = "source-over";
          dctx.strokeStyle = "rgba(225, 236, 228, 0.035)";
          dctx.lineWidth = 50;
          dctx.stroke();
        }
      }
      dctx.globalCompositeOperation = "source-over";
      dctx.globalAlpha = 1;
    }

    function puff(x: number, y: number, color: string, n: number, spread = 1) {
      for (let i = 0; i < n; i++) {
        const max = 30 + Math.random() * 40;
        dust.push({
          x: x + (Math.random() - 0.5) * 4 * spread,
          y: y + (Math.random() - 0.5) * 4 * spread,
          vx: (Math.random() - 0.5) * 0.8 * spread,
          vy: Math.random() * 0.4 - 0.1,
          life: max,
          max,
          size: 0.6 + Math.random() * 1.6,
          color,
        });
      }
      if (dust.length > 900) dust.splice(0, dust.length - 900);
    }

    function tick(now: number) {
      raf = 0;

      // Write-on emitters: dust falls from the moving chalk tip.
      emitters = emitters.filter((em) => {
        const p = (now - em.start) / em.dur;
        if (p < 0) return true;
        if (p > 1) return false;
        const r = em.el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          const x = r.left + p * r.width;
          const y = r.top + r.height * (0.3 + Math.random() * 0.55);
          puff(x, y, COLORS.white, 2);
        }
        return true;
      });

      // The "wipe the board" sweep.
      if (wipe) {
        const p = Math.min(1, (now - wipe.start) / wipe.dur);
        const want = Math.floor((wipe.pts.length / 2) * p);
        while (wipe.added < want) {
          const i = wipe.added * 2;
          wipe.op.pts.push(wipe.pts[i], wipe.pts[i + 1]);
          if (wipe.added % 2 === 0)
            puff(wipe.pts[i] - window.scrollX, wipe.pts[i + 1] - window.scrollY, "#cfd8cf", 2, 4);
          wipe.added++;
        }
        dirty = true;
        if (p >= 1) {
          ops = [];
          wipe = null;
        }
      }

      if (dirty) {
        render();
        dirty = false;
      }

      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      dust = dust.filter((d) => {
        d.vy += 0.045;
        d.vx *= 0.97;
        d.x += d.vx;
        d.y += d.vy;
        d.life--;
        pctx.globalAlpha = Math.max(0, (d.life / d.max) * 0.75);
        pctx.fillStyle = d.color;
        pctx.fillRect(d.x, d.y, d.size, d.size);
        return d.life > 0;
      });
      pctx.globalAlpha = 1;

      if (dust.length || emitters.length || wipe || stroke) raf = requestAnimationFrame(tick);
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    // ── 1. Write-on ──
    const writables = Array.from(root.querySelectorAll<HTMLElement | SVGElement>("[data-w]"));

    function write(el: HTMLElement | SVGElement) {
      const kind = el.dataset.w === "fade" || el.dataset.w === "draw" ? el.dataset.w : "write";
      const delay = Number(el.dataset.wDelay) || 0;
      let dur = Number(el.dataset.wDur) || 0;
      if (!dur) {
        dur = kind === "fade" ? 700 : Math.min(1500, Math.max(350, el.getBoundingClientRect().width * 1.7));
      }
      el.style.setProperty("--wd", `${dur}ms`);
      el.style.setProperty("--wdelay", `${delay}ms`);
      if (kind === "draw") {
        // Strokes don't scale with the stretched doodle (non-scaling-stroke), so
        // their dashes are in screen pixels: measure each path on screen, then
        // dash it by that length so it draws in as one continuous line.
        const paths = el.querySelectorAll("path");
        paths.forEach((path) => {
          // No transition while --len lands: otherwise the old 9999 offset
          // lingers through the delay against the new len-sized dash pattern,
          // and 9999 mod 2·len shows a random chunk of the stroke early.
          path.style.transition = "none";
          const m = path.getScreenCTM();
          if (!m) return;
          const total = path.getTotalLength();
          let len = 0;
          let prev: DOMPoint | null = null;
          for (let i = 0; i <= 48; i++) {
            const p = path.getPointAtLength((total * i) / 48).matrixTransform(m);
            if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y);
            prev = p;
          }
          path.style.setProperty("--len", `${Math.ceil(len) + 2}`);
        });
        // Commit the hidden state (offset = len) before starting the transition.
        paths.forEach((path) => void getComputedStyle(path).strokeDashoffset);
        paths.forEach((path) => (path.style.transition = ""));
        // Once drawn, drop the dashes so a resize can't leave gaps.
        window.setTimeout(() => el.classList.add("is-drawn"), delay + dur + 100);
      }
      el.classList.add("is-w");
      if (kind === "write" && !reduced) {
        emitters.push({ el, start: performance.now() + delay, dur });
        kick();
      }
    }

    let io: IntersectionObserver | null = null;
    if (reduced || !("IntersectionObserver" in window)) {
      writables.forEach((el) => el.classList.add("is-w"));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            io!.unobserve(e.target);
            write(e.target as HTMLElement);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
      );
      writables.forEach((el) => io!.observe(el));
    }

    // ── 2. Drawing ──
    function addPoint(e: PointerEvent) {
      if (!stroke) return;
      const x = e.clientX + window.scrollX;
      const y = e.clientY + window.scrollY;
      const p = stroke.pts;
      if (p.length && Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 1.5) return;
      p.push(x, y);
      if (stroke.kind === "chalk") {
        if (Math.random() < 0.6) puff(e.clientX, e.clientY, COLORS[stroke.color], 1);
      } else if (Math.random() < 0.5) {
        puff(e.clientX, e.clientY, "#cfd8cf", 2, 3);
      }
      dirty = true;
      kick();
    }

    function onDown(e: PointerEvent) {
      if (currentTool === "hand" || e.button !== 0 || wipe) return;
      if ((e.target as Element).closest(NO_DRAW)) return;
      e.preventDefault();
      stroke = currentTool === "eraser" ? { kind: "erase", pts: [] } : { kind: "chalk", color: currentTool, pts: [] };
      ops.push(stroke);
      if (ops.length > MAX_OPS) ops.shift();
      root.setPointerCapture(e.pointerId);
      root.querySelector("[data-hint]")?.classList.add("is-gone");
      addPoint(e);
    }

    function onMove(e: PointerEvent) {
      if (!stroke) return;
      const events = e.getCoalescedEvents?.() ?? [e];
      for (const ev of events.length ? events : [e]) addPoint(ev);
    }

    function onUp() {
      stroke = null;
    }

    function onScroll() {
      if (window.scrollY > 240) root.querySelector("[data-hint]")?.classList.add("is-gone");
      if (!ops.length) return;
      dirty = true;
      kick();
    }

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    resize();

    engine.current = {
      setTool(t) {
        currentTool = t;
        root.dataset.tool = t;
      },
      wipe() {
        if (wipe) return;
        // A zig-zag sweep across the visible board, top to bottom.
        const pts: number[] = [];
        const w = window.innerWidth;
        const h = window.innerHeight;
        const sx = window.scrollX;
        const sy = window.scrollY;
        const rows = Math.ceil(h / 55);
        for (let r = 0; r <= rows; r++) {
          const y = sy + r * 55 + 20;
          const steps = 12;
          for (let s = 0; s <= steps; s++) {
            const t = r % 2 ? 1 - s / steps : s / steps;
            pts.push(sx + t * w, y + Math.sin(s) * 6);
          }
        }
        const op: Op = { kind: "erase", pts: [] };
        ops.push(op);
        wipe = { pts, start: performance.now(), dur: reduced ? 1 : 1100, added: 0, op };
        kick();
      },
    };

    // Touch screens scroll with a finger, so start with the hand there.
    if (matchMedia("(pointer: coarse)").matches) {
      engine.current.setTool("hand");
      setToolState("hand");
    }

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      engine.current = null;
    };
  }, []);

  function pick(t: Tool) {
    setToolState(t);
    engine.current?.setTool(t);
  }

  return (
    <>
      <canvas ref={drawRef} className="ck-canvas ck-canvas--draw" aria-hidden />
      <canvas ref={dustRef} className="ck-canvas ck-canvas--dust" aria-hidden />

      <div className="ck-tray" role="toolbar" aria-label="Chalk tray: draw on the board" data-nodraw>
        {CHALKS.map((c) => (
          <button
            key={c}
            type="button"
            className={`ck-tray__chalk ck-tray__chalk--${c}`}
            aria-pressed={tool === c}
            title={`${c[0].toUpperCase()}${c.slice(1)} chalk`}
            onClick={() => pick(c)}
          >
            <span className="ck-sr">{c} chalk</span>
          </button>
        ))}
        <button
          type="button"
          className="ck-tray__duster"
          aria-pressed={tool === "eraser"}
          title="Duster: rub out your drawing"
          onClick={() => pick("eraser")}
        >
          <span className="ck-sr">Duster</span>
        </button>
        <span className="ck-tray__sep" aria-hidden />
        <button
          type="button"
          className="ck-tray__tool"
          aria-pressed={tool === "hand"}
          title="Put the chalk down (select text, scroll on touch)"
          onClick={() => pick("hand")}
        >
          <span aria-hidden>✋</span>
          <span className="ck-sr">Put the chalk down</span>
        </button>
        <button
          type="button"
          className="ck-tray__tool"
          title="Wipe the board clean"
          onClick={() => engine.current?.wipe()}
        >
          <span aria-hidden>↺</span>
          <span className="ck-sr">Wipe the board clean</span>
        </button>
      </div>
    </>
  );
}
