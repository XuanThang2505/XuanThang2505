/**
 * Star stories for bedtime: each constellation draws itself slowly, comes alive and a short
 * story line is read. Calm colours, nothing to tap. Ends with "Good night, little astronaut!"
 */
import { useEffect, useRef, useState } from "react";
import { CONSTELLATIONS, SKY_LINES } from "../data/skyData";
import { Screen, TopBar, wait, type Say } from "../games/ui";
import { stopSpeaking } from "../utils/speech";
import { useLayout } from "../utils/useLayout";
import { ConstellationArt, FaintStars } from "./ConstellationArt";

export function StarStory({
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
  const [i, setI] = useState(-1);
  const [steps, setSteps] = useState(0);
  const [end, setEnd] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    (async () => {
      await wait(400);
      await onSay(SKY_LINES.storyStart.en, SKY_LINES.storyStart.vi);
      for (let n = 0; n < CONSTELLATIONS.length && alive.current; n++) {
        const c = CONSTELLATIONS[n];
        setI(n);
        setSteps(0);
        await wait(500);
        // draw the picture one line at a time
        for (let k = 1; k <= c.path.length && alive.current; k++) {
          setSteps(k);
          await wait(450);
        }
        if (!alive.current) return;
        await onSay(c.name.en, c.name.vi);
        await onSay(c.story.en, c.story.vi);
        await wait(1800);
      }
      if (!alive.current) return;
      setEnd(true);
      await onSay(SKY_LINES.goodNight.en, SKY_LINES.goodNight.vi);
    })();
    return () => {
      alive.current = false;
      stopSpeaking();
    };
  }, [onSay]);

  const c = i >= 0 ? CONSTELLATIONS[i] : null;
  const size = Math.max(220, Math.min(L.w - 24, L.h - (c0 ? 140 : 220), 680));
  return (
    <Screen>
      <div className="absolute inset-0 bg-[#020617]" />
      <div className="relative z-10">
        <TopBar
          onBack={onBack}
          stars={stars}
          middle={
            <div
              className={`font-black text-indigo-200 ${c0 ? "text-lg" : "text-3xl"}`}
            >
              Star stories 🌙
            </div>
          }
        />
      </div>
      <div
        className="relative flex flex-1 flex-col items-center justify-center gap-3 overflow-hidden"
        data-testid="star-story"
      >
        <FaintStars n={90} />
        {end ? (
          <div data-testid="story-goodnight" className="relative text-center">
            <div className={c0 ? "text-7xl" : "text-9xl"}>🌙</div>
            <div
              className={`mt-3 font-black text-indigo-100 ${c0 ? "text-xl" : "text-4xl"}`}
            >
              {SKY_LINES.goodNight.en}
            </div>
            <div
              className={`font-semibold text-indigo-300 ${c0 ? "text-sm" : "text-xl"}`}
            >
              {SKY_LINES.goodNight.vi}
            </div>
          </div>
        ) : c ? (
          <>
            <div className="relative opacity-90">
              <ConstellationArt
                key={c.id}
                c={c}
                size={size}
                steps={steps}
                complete={steps >= c.path.length}
                slow
              />
            </div>
            <div
              className={`relative max-w-2xl px-4 text-center ${c0 ? "min-h-[44px]" : "min-h-[80px]"}`}
            >
              {steps >= c.path.length && (
                <div className="animate-word-pop">
                  <b
                    className={`block font-black text-indigo-100 ${c0 ? "text-base" : "text-2xl"}`}
                  >
                    {c.story.en}
                  </b>
                  <small
                    className={`block font-semibold text-indigo-300 ${c0 ? "text-xs" : "text-lg"}`}
                  >
                    {c.story.vi}
                  </small>
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </Screen>
  );
}
