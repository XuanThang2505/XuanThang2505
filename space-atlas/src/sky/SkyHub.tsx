/**
 * STAR SKY: star pictures (connect the dots), sky view (real sky, move the iPad),
 * Sun family (who goes around whom) and star stories (bedtime).
 * Loaded on demand as its own small chunk.
 */
import { useEffect, useState } from "react";
import { CONSTELLATIONS, SKY_LINES, skyStore } from "../data/skyData";
import { Screen, TopBar, type Say } from "../games/ui";
import { playPop } from "../utils/soundEffects";
import { stopSpeaking } from "../utils/speech";
import { useLayout } from "../utils/useLayout";
import { FaintStars } from "./ConstellationArt";
import { SkyView } from "./SkyView";
import { StarPictures } from "./StarPictures";
import { StarStory } from "./StarStory";
import { SunFamily } from "./SunFamily";

export type SkyScreen = "hub" | "pictures" | "view" | "family" | "story";

export default function SkyHub({
  stars,
  onBack,
  onStar,
  onSay,
  start = "hub",
}: {
  stars: number;
  onBack: () => void;
  onStar: () => void;
  onSay: Say;
  start?: SkyScreen;
}) {
  const [screen, setScreen] = useState<SkyScreen>(start);
  const back = () => (start === "hub" ? setScreen("hub") : onBack());
  if (screen === "pictures")
    return (
      <StarPictures stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
    );
  if (screen === "view")
    return <SkyView stars={stars} onBack={back} onSay={onSay} />;
  if (screen === "family")
    return <SunFamily stars={stars} onBack={back} onSay={onSay} />;
  if (screen === "story")
    return <StarStory stars={stars} onBack={back} onSay={onSay} />;
  return <Hub stars={stars} onBack={onBack} onPick={setScreen} onSay={onSay} />;
}

function Hub({
  stars,
  onBack,
  onPick,
  onSay,
}: {
  stars: number;
  onBack: () => void;
  onPick: (s: SkyScreen) => void;
  onSay: Say;
}) {
  const L = useLayout();
  const c0 = L.compact;
  const done = skyStore.use();
  useEffect(() => {
    const t = setTimeout(
      () => void onSay(SKY_LINES.hub.en, SKY_LINES.hub.vi),
      400,
    );
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [onSay]);
  const cards: {
    s: SkyScreen;
    icon: string;
    en: string;
    vi: string;
    tag: string;
    cls: string;
  }[] = [
    {
      s: "pictures",
      icon: "🐬",
      en: "Star pictures",
      vi: `Nối sao thành hình · ${done.length}/${CONSTELLATIONS.length} ⭐`,
      tag: "PLAY",
      cls: "from-sky-400 via-blue-700 to-indigo-950",
    },
    {
      s: "view",
      icon: "🔭",
      en: "Sky view",
      vi: "Giơ iPad lên trời ngắm sao thật",
      tag: "REAL SKY",
      cls: "from-indigo-400 via-violet-700 to-slate-950",
    },
    {
      s: "family",
      icon: "☀️",
      en: "Sun family",
      vi: "Ai đi vòng quanh ai? Ánh sáng bay bao lâu?",
      tag: "LINKS",
      cls: "from-amber-300 via-orange-600 to-rose-900",
    },
    {
      s: "story",
      icon: "🌙",
      en: "Star stories",
      vi: "Truyện các chòm sao trước giờ ngủ",
      tag: "BEDTIME",
      cls: "from-indigo-300 via-indigo-800 to-slate-950",
    },
  ];
  return (
    <Screen>
      <TopBar
        onBack={onBack}
        stars={stars}
        middle={
          <div className={`font-black ${c0 ? "text-xl" : "text-4xl"}`}>
            Star sky ✨
          </div>
        }
      />
      <div className="relative flex flex-1 items-center justify-center overflow-y-auto p-3">
        <FaintStars />
        <div
          className={`relative grid ${L.portrait || c0 ? "grid-cols-2" : "grid-cols-4"} ${c0 ? "gap-2" : "gap-5"}`}
        >
          {cards.map((k) => (
            <button
              key={k.s}
              data-testid={`sky-${k.s}`}
              onClick={() => {
                playPop();
                onPick(k.s);
              }}
              className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[2rem] border-2 border-white/20 bg-gradient-to-b text-center shadow-2xl active:scale-95 ${k.cls} ${c0 ? "h-36 w-40 gap-1 p-2" : "h-64 w-56 gap-2 p-4"}`}
            >
              <span
                className={`absolute rounded-full bg-amber-300 font-black text-slate-900 ${c0 ? "right-2 top-2 px-1.5 text-[9px]" : "right-3 top-3 px-2 text-xs"}`}
              >
                {k.tag}
              </span>
              <span className={`animate-float ${c0 ? "text-5xl" : "text-8xl"}`}>
                {k.icon}
              </span>
              <b className={`font-black ${c0 ? "text-base" : "text-2xl"}`}>
                {k.en}
              </b>
              <small
                className={`font-semibold text-sky-100 ${c0 ? "text-[10px] leading-tight" : "text-sm"}`}
              >
                {k.vi}
              </small>
            </button>
          ))}
        </div>
      </div>
    </Screen>
  );
}
