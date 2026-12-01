/** Draws one constellation: stars, the lines connected so far, and the figure that comes alive. */
import { useMemo } from "react";
import { projectConstellation, type Constellation } from "../data/skyData";

/** Lines made by the first `steps` steps of the path (a null lifts the pen). */
export function linesUpTo(c: Constellation, steps: number) {
  const out: [string, string][] = [];
  for (let i = 1; i < Math.min(steps, c.path.length); i++) {
    const a = c.path[i - 1];
    const b = c.path[i];
    if (a && b) out.push([a, b]);
  }
  return out;
}

/** Stars lit by the first `steps` steps. */
export function litUpTo(c: Constellation, steps: number) {
  return new Set(c.path.slice(0, steps).filter((x): x is string => !!x));
}

const PAD = 0.14;

export function ConstellationArt({
  c,
  size,
  steps,
  target,
  complete,
  slow = false,
  showFigure = true,
  onStar,
}: {
  c: Constellation;
  size: number;
  /** how many steps of the path are done */
  steps: number;
  /** star id to pulse (the next one to tap) */
  target?: string | null;
  complete: boolean;
  slow?: boolean;
  showFigure?: boolean;
  onStar?: (id: string) => void;
}) {
  const pos = useMemo(() => projectConstellation(c), [c]);
  const P = (id: string) => ({
    x: (PAD + pos[id].x * (1 - 2 * PAD)) * size,
    y: (PAD + pos[id].y * (1 - 2 * PAD)) * size,
  });
  const lines = linesUpTo(c, steps);
  const lit = litUpTo(c, steps);
  const r = (mag: number) => Math.max(3, (5.2 - mag) * size * 0.0075);
  // centre and size of the figure: the box of the stars
  const xs = c.stars.map((s) => P(s.id).x);
  const ys = c.stars.map((s) => P(s.id).y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const fig =
    Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    ) * 0.95;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {complete && showFigure && (
        <span
          key={c.id}
          data-testid="con-figure"
          className="pointer-events-none absolute animate-figure-in select-none"
          style={{
            left: cx,
            top: cy,
            fontSize: fig,
            lineHeight: 1,
            filter: "drop-shadow(0 0 24px rgba(125,211,252,0.9))",
          }}
          onAnimationEnd={(e) =>
            e.currentTarget.classList.replace(
              "animate-figure-in",
              "animate-figure-live",
            )
          }
        >
          {c.figure}
        </span>
      )}
      <svg
        width={size}
        height={size}
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          <filter id="con-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* faint guide of the whole picture, so the child sees where it is going */}
        {!complete &&
          linesUpTo(c, c.path.length).map(([a, b], i) => (
            <line
              key={"g" + i}
              x1={P(a).x}
              y1={P(a).y}
              x2={P(b).x}
              y2={P(b).y}
              stroke="rgba(148,163,184,0.18)"
              strokeWidth={2}
              strokeDasharray="4 8"
            />
          ))}
        {lines.map(([a, b], i) => {
          const pa = P(a);
          const pb = P(b);
          const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
          return (
            <line
              key={a + b + i}
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              stroke={complete ? "#fcd34d" : "#7dd3fc"}
              strokeWidth={complete ? 4 : 3.5}
              strokeLinecap="round"
              filter="url(#con-glow)"
              className={slow ? "animate-draw-slow" : "animate-draw-line"}
              style={{ ["--len" as string]: len }}
            />
          );
        })}
        {c.stars.map((s) => {
          const p = P(s.id);
          const on = lit.has(s.id);
          const isTarget = target === s.id;
          return (
            <g key={s.id}>
              {isTarget && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r(s.mag) * 2.6}
                  fill="rgba(251,191,36,0.35)"
                  className="animate-star-pulse"
                />
              )}
              <circle
                data-testid={`star-${s.id}`}
                data-target={isTarget ? "yes" : undefined}
                cx={p.x}
                cy={p.y}
                r={r(s.mag) * (on || isTarget ? 1.25 : 1)}
                fill={
                  on
                    ? (s.color ?? "#fff")
                    : isTarget
                      ? "#fde68a"
                      : "rgba(226,232,240,0.75)"
                }
                filter={on || isTarget ? "url(#con-glow)" : undefined}
              />
            </g>
          );
        })}
        {onStar && (
          // one big touch layer: the nearest star wins, and the shining star wins a near tie,
          // so small fingers never hit the "wrong" star when two stars are close
          <rect
            data-testid="con-touch"
            x={-size * 0.05}
            y={-size * 0.05}
            width={size * 1.1}
            height={size * 1.1}
            fill="transparent"
            onPointerDown={(e) => {
              e.preventDefault();
              const box = (
                e.currentTarget.ownerSVGElement as SVGSVGElement
              ).getBoundingClientRect();
              const x = e.clientX - box.left;
              const y = e.clientY - box.top;
              const reach = Math.max(34, size * 0.07);
              let best: string | null = null;
              let bd = Infinity;
              for (const s of c.stars) {
                const p = P(s.id);
                const d =
                  Math.hypot(p.x - x, p.y - y) * (s.id === target ? 0.7 : 1);
                if (d < bd) {
                  bd = d;
                  best = s.id;
                }
              }
              if (best && bd < reach) onStar(best);
            }}
          />
        )}
      </svg>
    </div>
  );
}

/** A still sky of faint stars behind the boards (same every time, no animation). */
export function FaintStars({ n = 70 }: { n?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${(i * 37.3) % 100}%`,
            top: `${(i * 61.7) % 100}%`,
            width: i % 7 === 0 ? 3 : 1.5,
            height: i % 7 === 0 ? 3 : 1.5,
            opacity: 0.25 + ((i * 13) % 50) / 100,
          }}
        />
      ))}
    </div>
  );
}
