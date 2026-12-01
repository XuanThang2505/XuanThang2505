/**
 * The Sun's family: who goes around whom, shown as glowing threads (gravity).
 * Tap a planet: "Earth goes around the Sun." Tap the Moon: "The Moon goes around Earth."
 * LIGHT TRIP: a spark of sunlight flies to a planet and shows the real travel time.
 *
 * One SVG, moved by a single 30 fps loop that stops when the screen is hidden.
 */
import { useEffect, useRef, useState } from "react";
import { LIGHT_TIME, ORBIT_LINES, SKY_LINES } from "../data/skyData";
import { PLANET_MAP, PLANET_ORDER, type PlanetId } from "../data/planetsData";
import { Screen, TopBar, type Say } from "../games/ui";
import { playPop, playSparkle } from "../utils/soundEffects";
import { stopSpeaking } from "../utils/speech";
import { useLayout } from "../utils/useLayout";

type Pid = Exclude<PlanetId, "sun">;
const ORBIT: Record<
  Pid,
  {
    R: number;
    size: number;
    period: number;
    color: string;
    moons: { r: number; size: number; period: number }[];
  }
> = {
  mercury: { R: 92, size: 9, period: 6, color: "#a8a29e", moons: [] },
  venus: { R: 132, size: 14, period: 10, color: "#fcd34d", moons: [] },
  earth: {
    R: 178,
    size: 15,
    period: 14,
    color: "#3b82f6",
    moons: [{ r: 27, size: 5, period: 3 }],
  },
  mars: {
    R: 222,
    size: 11,
    period: 20,
    color: "#f97316",
    moons: [
      { r: 17, size: 2.5, period: 1.6 },
      { r: 23, size: 2, period: 2.6 },
    ],
  },
  jupiter: {
    R: 290,
    size: 31,
    period: 34,
    color: "#d6a46b",
    moons: [
      { r: 41, size: 3.5, period: 1.8 },
      { r: 48, size: 3.2, period: 2.8 },
      { r: 56, size: 4.5, period: 4.2 },
      { r: 65, size: 4, period: 6 },
    ],
  },
  saturn: {
    R: 356,
    size: 26,
    period: 48,
    color: "#eab308",
    moons: [{ r: 50, size: 4.5, period: 5 }],
  },
  uranus: { R: 415, size: 19, period: 64, color: "#67e8f9", moons: [] },
  neptune: {
    R: 466,
    size: 18,
    period: 80,
    color: "#3b82f6",
    moons: [{ r: 30, size: 3.5, period: 4 }],
  },
};
const IDS = PLANET_ORDER as Pid[];
type Sel =
  | { kind: "sun" }
  | { kind: "planet"; id: Pid }
  | { kind: "moon"; id: Pid }
  | null;

export function SunFamily({
  stars,
  onBack,
  onSay,
}: {
  stars: number;
  onBack: () => void;
  onSay: Say;
}) {
  const L = useLayout();
  const c0 = L.compact;
  const [sel, setSel] = useState<Sel>(null);
  const [trip, setTrip] = useState<{
    id: Pid;
    start: number;
    dur: number;
    arrived: boolean;
  } | null>(null);
  const planetG = useRef<Record<string, SVGGElement | null>>({});
  const threadL = useRef<Record<string, SVGLineElement | null>>({});
  const moonG = useRef<Record<string, SVGGElement | null>>({});
  const photon = useRef<SVGCircleElement | null>(null);
  const angle = useRef<Record<string, number>>(
    Object.fromEntries(IDS.map((id, i) => [id, i * 1.7])),
  );
  const tripRef = useRef(trip);
  tripRef.current = trip;

  useEffect(() => {
    const t = setTimeout(
      () => void onSay(SKY_LINES.family.en, SKY_LINES.family.vi),
      400,
    );
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [onSay]);

  // one gentle loop for every orbit (30 fps), frozen while sunlight travels
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let dash = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      if (acc < 1 / 30 || document.hidden) return;
      const t = acc;
      acc = 0;
      const tr = tripRef.current;
      const frozen = !!tr;
      dash -= t * 30;
      for (const id of IDS) {
        const o = ORBIT[id];
        if (!frozen) angle.current[id] += (t * 2 * Math.PI) / o.period;
        const a = angle.current[id];
        const x = Math.cos(a) * o.R;
        const y = Math.sin(a) * o.R;
        planetG.current[id]?.setAttribute(
          "transform",
          `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
        );
        const th = threadL.current[id];
        if (th) {
          th.setAttribute("x2", x.toFixed(1));
          th.setAttribute("y2", y.toFixed(1));
          th.style.strokeDashoffset = String(dash);
        }
        o.moons.forEach((m, i) => {
          const g = moonG.current[id + i];
          if (!g) return;
          const ma = (now / 1000) * ((2 * Math.PI) / m.period) + i * 2;
          g.setAttribute(
            "transform",
            `rotate(${((ma * 180) / Math.PI).toFixed(1)})`,
          );
        });
      }
      if (tr && photon.current) {
        const f = Math.min(1, (now - tr.start) / tr.dur);
        const a = angle.current[tr.id];
        const R = 40 + (ORBIT[tr.id].R - 40) * f;
        photon.current.setAttribute("cx", (Math.cos(a) * R).toFixed(1));
        photon.current.setAttribute("cy", (Math.sin(a) * R).toFixed(1));
        if (f >= 1 && !tr.arrived) {
          tr.arrived = true;
          setTrip({ ...tr, arrived: true });
          playSparkle();
          void onSay(LIGHT_TIME[tr.id].en + "!", LIGHT_TIME[tr.id].vi);
        }
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onSay]);

  const pickPlanet = (id: Pid) => {
    playPop();
    setTrip(null);
    setSel({ kind: "planet", id });
    void onSay(ORBIT_LINES[id].en, ORBIT_LINES[id].vi);
  };
  const pickMoon = (id: Pid) => {
    playPop();
    setTrip(null);
    setSel({ kind: "moon", id });
    if (id === "earth") void onSay(ORBIT_LINES.moon.en, ORBIT_LINES.moon.vi);
    else void onSay(SKY_LINES.manyMoons.en, SKY_LINES.manyMoons.vi);
  };
  const pickSun = () => {
    playPop();
    setTrip(null);
    setSel({ kind: "sun" });
    void onSay(SKY_LINES.sunPull.en, SKY_LINES.sunPull.vi);
  };
  const startTrip = () => {
    playPop();
    const id: Pid = sel && sel.kind !== "sun" ? sel.id : "earth";
    setSel({ kind: "planet", id });
    // further planets take longer (not to scale: Neptune would take half an hour of waiting)
    setTrip({
      id,
      start: performance.now(),
      dur: 1500 + Math.sqrt(ORBIT[id].R / 178) * 2500,
      arrived: false,
    });
    void onSay(SKY_LINES.light.en, SKY_LINES.light.vi);
  };

  const side = !L.portrait;
  const boxW = side ? L.w - (c0 ? 220 : 340) : L.w - 16;
  const boxH = L.h - (c0 ? 64 : 96) - (side ? 16 : c0 ? 150 : 200);
  const size = Math.max(240, Math.min(boxW, boxH));
  const hl = (id: Pid) =>
    sel?.kind === "sun" || (sel?.kind === "planet" && sel.id === id);
  const selId = sel && sel.kind !== "sun" ? sel.id : null;
  const info =
    sel?.kind === "sun"
      ? { en: SKY_LINES.sunPull.en, vi: SKY_LINES.sunPull.vi }
      : sel?.kind === "moon"
        ? sel.id === "earth"
          ? ORBIT_LINES.moon
          : {
              en: `${PLANET_MAP[sel.id].englishName}: ${SKY_LINES.manyMoons.en}`,
              vi: SKY_LINES.manyMoons.vi,
            }
        : sel
          ? ORBIT_LINES[sel.id]
          : {
              en: "Tap the Sun, a planet or a moon!",
              vi: "Chạm vào Mặt Trời, một hành tinh hoặc mặt trăng!",
            };

  return (
    <Screen>
      <TopBar
        onBack={onBack}
        stars={stars}
        middle={
          <div className={`font-black ${c0 ? "text-lg" : "text-4xl"}`}>
            Sun family ☀️
          </div>
        }
      />
      <div
        className={`flex flex-1 items-center justify-center gap-3 overflow-hidden px-2 pb-2 ${side ? "flex-row" : "flex-col"}`}
      >
        <svg
          data-testid="family-svg"
          viewBox="-500 -500 1000 1000"
          width={size}
          height={size}
          className="shrink-0 touch-none"
        >
          <defs>
            <radialGradient id="sf-sun">
              <stop offset="0" stopColor="#fffbeb" />
              <stop offset="0.45" stopColor="#fde047" />
              <stop offset="1" stopColor="#f97316" />
            </radialGradient>
            <radialGradient id="sf-glow">
              <stop offset="0" stopColor="rgba(253,224,71,0.55)" />
              <stop offset="1" stopColor="rgba(253,224,71,0)" />
            </radialGradient>
            {IDS.map((id) => (
              <radialGradient key={id} id={`sf-${id}`} cx="0.35" cy="0.35">
                <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
                <stop offset="0.25" stopColor={ORBIT[id].color} />
                <stop offset="1" stopColor="#0f172a" />
              </radialGradient>
            ))}
          </defs>
          {/* orbits */}
          {IDS.map((id) => (
            <circle
              key={id}
              r={ORBIT[id].R}
              fill="none"
              stroke={
                selId === id ? "rgba(252,211,77,0.6)" : "rgba(148,163,184,0.22)"
              }
              strokeWidth={selId === id ? 3 : 1.5}
            />
          ))}
          {/* gravity threads */}
          {IDS.map((id) => (
            <line
              key={id}
              ref={(el) => (threadL.current[id] = el)}
              x1={0}
              y1={0}
              x2={ORBIT[id].R}
              y2={0}
              stroke={hl(id) ? "#fcd34d" : "rgba(125,211,252,0.35)"}
              strokeWidth={hl(id) ? 4 : 2}
              strokeDasharray="6 14"
              strokeLinecap="round"
            />
          ))}
          <circle r={95} fill="url(#sf-glow)" />
          <circle
            data-testid="family-sun"
            r={44}
            fill="url(#sf-sun)"
            onPointerDown={pickSun}
            style={{ cursor: "pointer" }}
          />
          {trip && (
            <circle
              ref={photon}
              r={9}
              fill="#fef9c3"
              style={{ filter: "drop-shadow(0 0 10px #fde047)" }}
            />
          )}
          {IDS.map((id) => {
            const o = ORBIT[id];
            return (
              <g
                key={id}
                ref={(el) => (planetG.current[id] = el)}
                transform={`translate(${o.R} 0)`}
              >
                {o.moons.map((m, i) => (
                  <g key={i} ref={(el) => (moonG.current[id + i] = el)}>
                    <line
                      x1={0}
                      y1={0}
                      x2={m.r}
                      y2={0}
                      stroke={
                        sel?.kind === "moon" && sel.id === id
                          ? "#fcd34d"
                          : "rgba(226,232,240,0.35)"
                      }
                      strokeWidth={1.5}
                    />
                    <circle cx={m.r} cy={0} r={m.size} fill="#e2e8f0" />
                  </g>
                ))}
                {o.moons.length > 0 && (
                  <circle
                    data-testid={`family-moon-${id}`}
                    r={o.moons[o.moons.length - 1].r + 8}
                    fill="transparent"
                    onPointerDown={() => pickMoon(id)}
                  />
                )}
                {id === "saturn" && (
                  <ellipse
                    rx={o.size * 1.9}
                    ry={o.size * 0.55}
                    fill="none"
                    stroke="#e8d3a0"
                    strokeWidth={5}
                    transform="rotate(-16)"
                  />
                )}
                <circle
                  r={o.size}
                  fill={`url(#sf-${id})`}
                  stroke={selId === id ? "#fcd34d" : "none"}
                  strokeWidth={4}
                />
                {id === "earth" && (
                  <circle
                    r={o.size * 0.45}
                    cx={-3}
                    cy={2}
                    fill="#22c55e"
                    opacity={0.75}
                  />
                )}
                {/* big invisible target for small fingers */}
                <circle
                  data-testid={`family-${id}`}
                  r={Math.max(28, o.size + 12)}
                  fill="transparent"
                  onPointerDown={(e) => (e.stopPropagation(), pickPlanet(id))}
                  style={{ cursor: "pointer" }}
                />
                <text
                  y={o.size + 26}
                  textAnchor="middle"
                  fill="#e0f2fe"
                  fontSize={c0 ? 26 : 20}
                  fontWeight={900}
                  style={{ pointerEvents: "none" }}
                >
                  {PLANET_MAP[id].englishName}
                </text>
              </g>
            );
          })}
        </svg>
        <div
          className={`flex flex-col items-center gap-2 ${side ? (c0 ? "w-[200px]" : "w-[320px]") : "w-full"}`}
        >
          <div
            data-testid="family-info"
            className={`w-full rounded-3xl bg-slate-900/85 text-center shadow-xl ${c0 ? "p-2" : "p-4"}`}
          >
            <b className={`block font-black ${c0 ? "text-sm" : "text-2xl"}`}>
              {info.en}
            </b>
            <small
              className={`block font-semibold text-sky-200 ${c0 ? "text-[11px]" : "text-base"}`}
            >
              {info.vi}
            </small>
            {trip?.arrived && (
              <div
                data-testid="light-time"
                className={`mt-2 font-black text-amber-300 ${c0 ? "text-lg" : "text-3xl"}`}
              >
                💡 {LIGHT_TIME[trip.id].en}
                <small
                  className={`block font-semibold text-amber-100 ${c0 ? "text-[11px]" : "text-base"}`}
                >
                  Ánh sáng Mặt Trời bay {LIGHT_TIME[trip.id].vi} mới tới{" "}
                  {PLANET_MAP[trip.id].vietnameseName}
                </small>
              </div>
            )}
          </div>
          <button
            data-testid="light-trip"
            onClick={startTrip}
            className={`rounded-full bg-gradient-to-r from-amber-300 to-orange-500 font-black text-slate-900 shadow-xl active:scale-95 ${c0 ? "px-4 py-2 text-sm" : "px-6 py-3 text-xl"}`}
          >
            💡 LIGHT TRIP{" "}
            {selId ? `→ ${PLANET_MAP[selId].englishName}` : "→ EARTH"}
          </button>
        </div>
      </div>
    </Screen>
  );
}
