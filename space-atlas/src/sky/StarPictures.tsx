/**
 * Star pictures: connect the stars of a real constellation, one shining star at a time
 * (counted out loud), and the picture comes alive – a dolphin, a swan, a lion...
 * No losing: a wrong tap only makes the right star shine brighter.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CONSTELLATIONS,
  NUMBER_WORDS,
  SKY_LINES,
  skyStore,
  type Constellation,
} from "../data/skyData";
import { Screen, TopBar, type Say } from "../games/ui";
import { playBoing, playPop, playSparkle } from "../utils/soundEffects";
import { speak, stopSpeaking } from "../utils/speech";
import { useLayout } from "../utils/useLayout";
import { ConstellationArt, FaintStars, litUpTo } from "./ConstellationArt";

/** Skip pen-lifts, and a pen-lift that restarts on a star that is already lit. */
function settle(c: Constellation, k: number) {
  while (k < c.path.length && c.path[k] === null) {
    k++;
    const next = c.path[k];
    if (next && litUpTo(c, k).has(next)) k++;
  }
  return k;
}

export function StarPictures({
  stars,
  onBack,
  onStar,
  onSay,
}: {
  stars: number;
  onBack: () => void;
  onStar: () => void;
  onSay: Say;
}) {
  const L = useLayout();
  const c0 = L.compact;
  const done = skyStore.use();
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    if (pick !== null) return;
    const t = setTimeout(
      () => void onSay(SKY_LINES.pick.en, SKY_LINES.pick.vi),
      400,
    );
    return () => clearTimeout(t);
  }, [pick, onSay]);
  useEffect(() => () => stopSpeaking(), []);

  if (pick !== null)
    return (
      <Connect
        key={pick}
        c={CONSTELLATIONS[pick]}
        stars={stars}
        onBack={() => setPick(null)}
        onNext={
          pick < CONSTELLATIONS.length - 1 ? () => setPick(pick + 1) : undefined
        }
        onStar={onStar}
        onSay={onSay}
      />
    );

  const card = c0 ? 104 : 170;
  return (
    <Screen>
      <TopBar
        onBack={onBack}
        stars={stars}
        middle={
          <div className={`font-black ${c0 ? "text-lg" : "text-4xl"}`}>
            Star pictures ✨ {done.length}/8
          </div>
        }
      />
      <div className="relative flex flex-1 items-center justify-center overflow-y-auto p-3">
        <FaintStars />
        <div
          className={`relative grid ${L.portrait ? "grid-cols-2" : "grid-cols-4"} ${c0 ? "gap-2" : "gap-5"}`}
        >
          {CONSTELLATIONS.map((c, i) => {
            const ok = done.includes(c.id);
            return (
              <button
                key={c.id}
                data-testid={`con-${c.id}`}
                onClick={() => {
                  playPop();
                  setPick(i);
                }}
                className={`relative flex flex-col items-center rounded-3xl border-2 bg-gradient-to-b from-indigo-950/90 to-slate-950/90 shadow-xl active:scale-95 ${ok ? "border-amber-300/80" : "border-sky-400/30"} ${c0 ? "p-1" : "p-2"}`}
              >
                <ConstellationArt
                  c={c}
                  size={card}
                  steps={ok ? c.path.length : 0}
                  complete={ok}
                  showFigure={ok}
                />
                {!ok && (
                  <span
                    className={`absolute opacity-30 ${c0 ? "top-8 text-4xl" : "top-14 text-6xl"}`}
                  >
                    {c.figure}
                  </span>
                )}
                <b className={`font-black ${c0 ? "text-xs" : "text-lg"}`}>
                  {ok ? "⭐ " : ""}
                  {c.name.en.replace("!", "")}
                </b>
                <small
                  className={`font-semibold text-sky-300 ${c0 ? "text-[9px]" : "text-xs"}`}
                >
                  {c.name.vi} · {c.stars.length} ★
                </small>
              </button>
            );
          })}
        </div>
      </div>
    </Screen>
  );
}

function Connect({
  c,
  stars,
  onBack,
  onNext,
  onStar,
  onSay,
}: {
  c: Constellation;
  stars: number;
  onBack: () => void;
  onNext?: () => void;
  onStar: () => void;
  onSay: Say;
}) {
  const L = useLayout();
  const c0 = L.compact;
  const [k, setK] = useState(0);
  const [misses, setMisses] = useState(0);
  const [burst, setBurst] = useState(0);
  const alive = useRef(true);
  const complete = k >= c.path.length;
  const target = complete ? null : c.path[k];
  const size = Math.max(220, Math.min(L.w - 24, L.h - (c0 ? 150 : 230), 760));

  useEffect(() => {
    alive.current = true;
    const t = setTimeout(() => void onSay(c.hint.en, c.hint.vi), 350);
    return () => {
      alive.current = false;
      clearTimeout(t);
      stopSpeaking();
    };
  }, [c, onSay]);

  const lit = useMemo(() => litUpTo(c, k), [c, k]);

  const tap = (id: string) => {
    if (complete) return;
    if (id !== target) {
      // tapping a star that is already lit is fine – nothing happens
      if (lit.has(id)) return;
      playBoing();
      setMisses((m) => m + 1);
      if (misses % 2 === 1) void speak(SKY_LINES.tap.en);
      return;
    }
    setMisses(0);
    const nk = settle(c, k + 1);
    const count = litUpTo(c, nk).size;
    setK(nk);
    if (nk >= c.path.length) {
      playSparkle();
      setBurst((b) => b + 1);
      skyStore.add(c.id);
      onStar();
      onStar();
      setTimeout(() => alive.current && void onSay(c.done.en, c.done.vi), 700);
    } else {
      playPop();
      if (count > lit.size) void speak(NUMBER_WORDS[count - 1] ?? "Great!");
    }
  };

  return (
    <Screen>
      <TopBar
        onBack={onBack}
        stars={stars}
        middle={
          <div className="text-center leading-tight">
            <div className={`font-black ${c0 ? "text-lg" : "text-4xl"}`}>
              {c.figure} {c.name.en.replace("!", "")}
            </div>
            <div
              className={`font-semibold text-sky-300 ${c0 ? "text-[10px]" : "text-sm"}`}
            >
              {c.name.vi} · {c.real}
            </div>
          </div>
        }
      />
      <div className="relative flex flex-1 flex-col items-center justify-center gap-2 overflow-hidden">
        <FaintStars />
        <div
          data-testid="con-board"
          data-complete={complete ? "yes" : "no"}
          className="relative"
        >
          <ConstellationArt
            c={c}
            size={size}
            steps={k}
            target={target}
            complete={complete}
            onStar={tap}
          />
          {burst > 0 &&
            Array.from({ length: 14 }, (_, i) => (
              <span
                key={`${burst}-${i}`}
                className="pointer-events-none absolute left-1/2 top-1/2 animate-burst text-2xl"
                style={{
                  ["--dx" as string]: `${Math.cos((i / 14) * 6.283) * size * 0.45}px`,
                  ["--dy" as string]: `${Math.sin((i / 14) * 6.283) * size * 0.45}px`,
                }}
              >
                ✨
              </span>
            ))}
        </div>
        <div
          className={`relative flex flex-wrap items-center justify-center gap-3 ${c0 ? "min-h-[48px]" : "min-h-[72px]"}`}
        >
          {complete ? (
            <>
              <div
                className={`font-black text-amber-200 ${c0 ? "text-base" : "text-2xl"}`}
              >
                {c.done.en}{" "}
                <span className="block text-center text-sm font-semibold text-sky-200">
                  {c.done.vi}
                </span>
              </div>
              <button
                data-testid="con-again"
                onClick={() => (playPop(), setK(0))}
                className={`rounded-full bg-white/15 font-black active:scale-95 ${c0 ? "px-4 py-2 text-sm" : "px-6 py-3 text-xl"}`}
              >
                ↺ AGAIN
              </button>
              {onNext && (
                <button
                  data-testid="con-next"
                  onClick={() => (playPop(), onNext())}
                  className={`rounded-full bg-gradient-to-r from-emerald-400 to-sky-500 font-black shadow-xl active:scale-95 ${c0 ? "px-4 py-2 text-sm" : "px-6 py-3 text-xl"}`}
                >
                  NEXT ▶
                </button>
              )}
            </>
          ) : (
            <div
              className={`font-bold text-sky-100 ${c0 ? "text-sm" : "text-xl"}`}
            >
              👆 {SKY_LINES.tap.en}{" "}
              <span className="font-semibold text-sky-300">
                {SKY_LINES.tap.vi}
              </span>
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}
