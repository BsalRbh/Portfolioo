// Hand-drawn chalk marks (underlines, circles, ticks, arrows, boxes) that
// draw themselves in when ChalkBoard.tsx marks them written, plus the SVG
// filter that gives headings and doodles their dusty chalk grain.

type Kind = "underline" | "underline2" | "circle" | "tick" | "box" | "arrowRight" | "arrowDown" | "axis";

const SHAPES: Record<Kind, { box: string; paths: string[]; dur: number }> = {
  underline: { box: "0 0 200 12", paths: ["M3 8 C 50 4, 120 10, 197 5"], dur: 500 },
  underline2: {
    box: "0 0 200 14",
    paths: ["M3 6 C 60 2, 140 9, 197 4", "M14 12 C 70 8, 150 13, 188 9"],
    dur: 800,
  },
  circle: {
    box: "0 0 200 80",
    paths: ["M150 9 C 110 0, 30 4, 10 30 C -4 55, 60 78, 120 74 C 175 70, 200 50, 188 26 C 178 10, 140 4, 96 9"],
    dur: 900,
  },
  tick: { box: "0 0 40 40", paths: ["M6 22 L16 32 L35 6"], dur: 350 },
  box: { box: "0 0 100 100", paths: ["M1.5 3 L98.5 1.5 L97.5 98 L2.5 98.5 L2 2"], dur: 1200 },
  arrowRight: { box: "0 0 50 20", paths: ["M2 11 C 15 9, 30 12, 45 10 M36 3 L46 10 L36 17"], dur: 400 },
  arrowDown: { box: "0 0 60 80", paths: ["M10 4 C 40 20, 50 45, 34 72 M22 62 L34 75 L47 63"], dur: 700 },
  axis: { box: "0 0 1000 40", paths: ["M5 20 L985 20 M968 9 L992 20 L968 31"], dur: 1400 },
};

export function Doodle({
  kind,
  className,
  delay = 0,
  color,
}: {
  kind: Kind;
  className?: string;
  delay?: number;
  color?: "yellow" | "pink" | "blue";
}) {
  const s = SHAPES[kind];
  return (
    <svg
      className={`ck-doodle${color ? ` ck-doodle--${color}` : ""}${className ? ` ${className}` : ""}`}
      viewBox={s.box}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      data-w="draw"
      data-w-delay={delay}
      data-w-dur={s.dur}
    >
      {s.paths.map((p) => (
        <path key={p} d={p} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

/** Rendered once per page: the chalk-grain filter used by headings and doodles. */
export function ChalkDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="ck-grain" x="-5%" y="-20%" width="110%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" result="rough" />
        <feColorMatrix
          in="noise"
          type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 2"
          result="holes"
        />
        <feComposite in="rough" in2="holes" operator="in" />
      </filter>
    </svg>
  );
}
