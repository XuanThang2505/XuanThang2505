/**
 * Star sky: constellations to connect, bright named stars, the Sun's family links and the lines
 * the app speaks. Star positions (RA hours, Dec degrees, J2000) and magnitudes are the
 * public-domain values of the Yale Bright Star Catalogue, rounded.
 */
import { useSyncExternalStore } from "react";

export type L = { en: string; vi: string };

export interface SkyStar {
  id: string;
  ra: number;
  dec: number;
  mag: number;
  /** CSS colour for the few clearly coloured stars */
  color?: string;
}

export interface Constellation {
  id: string;
  /** kid name, spoken */
  name: L;
  /** the real name, shown small */
  real: string;
  figure: string;
  stars: SkyStar[];
  /** the order to connect, null = lift the pen */
  path: (string | null)[];
  hint: L;
  done: L;
  story: L;
}

const s = (
  id: string,
  ra: number,
  dec: number,
  mag: number,
  color?: string,
): SkyStar => ({ id, ra, dec, mag, color });

export const CONSTELLATIONS: Constellation[] = [
  {
    id: "dolphin",
    name: { en: "Dolphin!", vi: "Chòm Cá Heo" },
    real: "Delphinus",
    figure: "🐬",
    stars: [
      s("eps", 20.5536, 11.3, 4.0),
      s("bet", 20.6258, 14.6, 3.6),
      s("alp", 20.6606, 15.91, 3.8),
      s("gam", 20.7775, 16.12, 4.3),
      s("del", 20.7244, 15.07, 4.4),
    ],
    path: ["eps", "bet", "del", "gam", "alp", "bet"],
    hint: { en: "Let's make a dolphin!", vi: "Cùng nối sao thành chú cá heo!" },
    done: { en: "A dolphin in the sky!", vi: "Một chú cá heo trên bầu trời!" },
    story: {
      en: "The star dolphin jumps across the summer sky.",
      vi: "Chú cá heo bằng sao nhảy qua bầu trời mùa hè.",
    },
  },
  {
    id: "crux",
    name: { en: "Southern Cross!", vi: "Chòm Nam Thập Tự" },
    real: "Crux",
    figure: "🪁",
    stars: [
      s("gac", 12.519, -57.11, 1.6, "#fca5a5"),
      s("acr", 12.443, -63.1, 0.8),
      s("del", 12.252, -58.75, 2.8),
      s("mim", 12.795, -59.69, 1.3),
    ],
    path: ["gac", "acr", null, "del", "mim"],
    hint: { en: "Let's make a kite!", vi: "Cùng nối sao thành con diều!" },
    done: {
      en: "The Southern Cross! It looks like a kite.",
      vi: "Chòm Nam Thập Tự! Trông như một con diều.",
    },
    story: {
      en: "The star kite flies low in the south, over the sea.",
      vi: "Con diều sao bay thấp ở phía nam, trên mặt biển.",
    },
  },
  {
    id: "crown",
    name: { en: "Queen’s crown!", vi: "Chòm Tiên Hậu" },
    real: "Cassiopeia",
    figure: "👑",
    stars: [
      s("cap", 0.153, 59.15, 2.3),
      s("sch", 0.675, 56.54, 2.2, "#fdba74"),
      s("nav", 0.945, 60.72, 2.2),
      s("ruc", 1.43, 60.24, 2.7),
      s("seg", 1.907, 63.67, 3.4),
    ],
    path: ["cap", "sch", "nav", "ruc", "seg"],
    hint: { en: "Let's make a crown!", vi: "Cùng nối sao thành vương miện!" },
    done: {
      en: "A shiny crown! It looks like a W.",
      vi: "Một chiếc vương miện! Trông như chữ W.",
    },
    story: {
      en: "The queen’s crown shines high in the north.",
      vi: "Vương miện của bà hoàng sáng lấp lánh ở phía bắc.",
    },
  },
  {
    id: "swan",
    name: { en: "Swan!", vi: "Chòm Thiên Nga" },
    real: "Cygnus",
    figure: "🦢",
    stars: [
      s("den", 20.69, 45.28, 1.25),
      s("sad", 20.37, 40.26, 2.2),
      s("alb", 19.512, 27.96, 3.1, "#fcd34d"),
      s("del", 19.75, 45.13, 2.9),
      s("gie", 20.77, 33.97, 2.5),
    ],
    path: ["den", "sad", "alb", null, "del", "sad", "gie"],
    hint: { en: "Let's make a swan!", vi: "Cùng nối sao thành con thiên nga!" },
    done: {
      en: "A swan with big wings!",
      vi: "Một con thiên nga dang rộng cánh!",
    },
    story: {
      en: "The star swan flies along the Milky Way river.",
      vi: "Thiên nga sao bay dọc theo dòng sông Ngân Hà.",
    },
  },
  {
    id: "dipper",
    name: { en: "Big Dipper!", vi: "Chòm Bắc Đẩu" },
    real: "Ursa Major",
    figure: "🥄",
    stars: [
      s("alk", 13.792, 49.31, 1.9),
      s("miz", 13.399, 54.93, 2.2),
      s("ali", 12.9, 55.96, 1.8),
      s("meg", 12.257, 57.03, 3.3),
      s("phe", 11.897, 53.69, 2.4),
      s("mer", 11.031, 56.38, 2.4),
      s("dub", 11.062, 61.75, 1.8, "#fdba74"),
    ],
    path: ["alk", "miz", "ali", "meg", "phe", "mer", "dub", "meg"],
    hint: {
      en: "Let's make a big spoon!",
      vi: "Cùng nối sao thành cái muôi lớn!",
    },
    done: {
      en: "A big spoon in the sky!",
      vi: "Một cái muôi thật to trên trời!",
    },
    story: {
      en: "The big spoon points to the North Star.",
      vi: "Cái muôi lớn chỉ đường tới sao Bắc Cực.",
    },
  },
  {
    id: "lion",
    name: { en: "Lion!", vi: "Chòm Sư Tử" },
    real: "Leo",
    figure: "🦁",
    stars: [
      s("eps", 9.764, 23.77, 3.0),
      s("zet", 10.278, 23.42, 3.4),
      s("gam", 10.333, 19.84, 2.0, "#fdba74"),
      s("eta", 10.122, 16.76, 3.5),
      s("reg", 10.14, 11.97, 1.35),
      s("the", 11.237, 15.43, 3.3),
      s("den", 11.818, 14.57, 2.1),
      s("del", 11.235, 20.52, 2.6),
    ],
    path: ["eps", "zet", "gam", "eta", "reg", "the", "den", "del", "gam"],
    hint: { en: "Let's make a lion!", vi: "Cùng nối sao thành chú sư tử!" },
    done: { en: "A big lion! Roar!", vi: "Một chú sư tử thật to! Gầm gừ!" },
    story: {
      en: "The star lion sleeps in the spring sky.",
      vi: "Chú sư tử sao nằm ngủ trên bầu trời mùa xuân.",
    },
  },
  {
    id: "hunter",
    name: { en: "Hunter!", vi: "Chòm Thợ Săn" },
    real: "Orion",
    figure: "🏹",
    stars: [
      s("sai", 5.796, -9.67, 2.1),
      s("alt", 5.679, -1.94, 1.8),
      s("bet", 5.919, 7.41, 0.5, "#fb923c"),
      s("mei", 5.585, 9.93, 3.5),
      s("bel", 5.419, 6.35, 1.6),
      s("min", 5.533, -0.3, 2.2),
      s("rig", 5.242, -8.2, 0.1, "#93c5fd"),
      s("aln", 5.604, -1.2, 1.7),
    ],
    path: [
      "sai",
      "alt",
      "bet",
      "mei",
      "bel",
      "min",
      "rig",
      null,
      "min",
      "aln",
      "alt",
    ],
    hint: { en: "Let's make a hunter!", vi: "Cùng nối sao thành chú thợ săn!" },
    done: {
      en: "The hunter with a shiny belt!",
      vi: "Chú thợ săn với chiếc thắt lưng ba ngôi sao!",
    },
    story: {
      en: "The hunter has three stars on his belt, all in a row.",
      vi: "Chú thợ săn có ba ngôi sao xếp hàng trên thắt lưng.",
    },
  },
  {
    id: "scorpion",
    name: { en: "Scorpion!", vi: "Chòm Bọ Cạp" },
    real: "Scorpius",
    figure: "🦂",
    stars: [
      s("bet", 16.091, -19.81, 2.6),
      s("del", 16.006, -22.62, 2.3),
      s("pi", 15.981, -26.11, 2.9),
      s("sig", 16.353, -25.59, 2.9),
      s("ant", 16.49, -26.43, 1.0, "#f87171"),
      s("tau", 16.598, -28.22, 2.8),
      s("eps", 16.836, -34.29, 2.3),
      s("mu", 16.864, -38.05, 3.0),
      s("zet", 16.91, -42.36, 3.6),
      s("eta", 17.203, -43.24, 3.3),
      s("the", 17.622, -43.0, 1.9),
      s("iot", 17.793, -40.13, 3.0),
      s("kap", 17.708, -39.03, 2.4),
      s("lam", 17.56, -37.1, 1.6),
    ],
    path: [
      "bet",
      "del",
      "pi",
      null,
      "del",
      "sig",
      "ant",
      "tau",
      "eps",
      "mu",
      "zet",
      "eta",
      "the",
      "iot",
      "kap",
      "lam",
    ],
    hint: {
      en: "Let's make a scorpion!",
      vi: "Cùng nối sao thành con bọ cạp!",
    },
    done: {
      en: "A scorpion with a red heart!",
      vi: "Con bọ cạp có trái tim màu đỏ!",
    },
    story: {
      en: "The scorpion has a big red star called Antares.",
      vi: "Bọ cạp có một ngôi sao đỏ thật to tên là Antares.",
    },
  },
];

/** Bright stars with a name, shown in Sky view (and two Vietnamese folk-tale stars). */
export const BRIGHT_STARS: (SkyStar & { name: L })[] = [
  {
    ...s("polaris", 2.53, 89.26, 2.0),
    name: { en: "The North Star!", vi: "Sao Bắc Cực" },
  },
  {
    ...s("sirius", 6.752, -16.72, -1.46, "#bfdbfe"),
    name: {
      en: "Sirius, the brightest star!",
      vi: "Sao Thiên Lang, ngôi sao sáng nhất",
    },
  },
  {
    ...s("vega", 18.616, 38.78, 0.03, "#dbeafe"),
    name: { en: "Vega!", vi: "Sao Chức Nữ" },
  },
  {
    ...s("altair", 19.846, 8.87, 0.77),
    name: { en: "Altair!", vi: "Sao Ngưu Lang" },
  },
  {
    ...s("arcturus", 14.261, 19.18, -0.05, "#fdba74"),
    name: { en: "Arcturus!", vi: "Sao Đại Giác" },
  },
  {
    ...s("pleiades", 3.79, 24.12, 1.6, "#bfdbfe"),
    name: { en: "Seven Sisters!", vi: "Sao Tua Rua" },
  },
  {
    ...s("capella", 5.278, 46.0, 0.08, "#fef08a"),
    name: { en: "Capella!", vi: "Sao Năm Xe" },
  },
  {
    ...s("canopus", 6.399, -52.7, -0.74),
    name: { en: "Canopus!", vi: "Sao Lão Nhân" },
  },
];

export const SKY_LINES = {
  hub: { en: "Let's explore the stars!", vi: "Cùng khám phá các vì sao nhé!" },
  pick: { en: "Pick a star picture!", vi: "Chọn một bức tranh sao nhé!" },
  tap: { en: "Tap the shining star!", vi: "Chạm vào ngôi sao đang sáng!" },
  view: { en: "Look up at the sky!", vi: "Cùng ngắm bầu trời nào!" },
  move: {
    en: "Move the iPad to look around!",
    vi: "Di chuyển iPad để nhìn quanh bầu trời!",
  },
  day: {
    en: "The stars are hiding in the daytime.",
    vi: "Ban ngày các ngôi sao trốn đi rồi.",
  },
  road: {
    en: "The planets walk on the same road!",
    vi: "Các hành tinh cùng đi trên một con đường!",
  },
  family: { en: "The Sun and its family!", vi: "Mặt Trời và cả gia đình!" },
  sunPull: {
    en: "The Sun pulls all the planets.",
    vi: "Mặt Trời kéo tất cả các hành tinh đi vòng quanh.",
  },
  light: { en: "Sunlight takes a trip!", vi: "Ánh sáng Mặt Trời đi du lịch!" },
  manyMoons: {
    en: "It has many moons!",
    vi: "Hành tinh này có rất nhiều mặt trăng!",
  },
  storyStart: {
    en: "Let's watch the star stories.",
    vi: "Cùng xem chuyện các vì sao nhé.",
  },
  goodNight: {
    en: "Good night, little astronaut!",
    vi: "Chúc phi hành gia nhỏ ngủ ngon!",
  },
  allDone: {
    en: "You made every star picture!",
    vi: "Con đã nối xong tất cả các chòm sao!",
  },
};

/** "Earth goes around the Sun." for each planet, "The Moon goes around Earth." for moons */
export const ORBIT_LINES: Record<string, L> = {
  mercury: {
    en: "Mercury goes around the Sun.",
    vi: "Sao Thủy đi vòng quanh Mặt Trời.",
  },
  venus: {
    en: "Venus goes around the Sun.",
    vi: "Sao Kim đi vòng quanh Mặt Trời.",
  },
  earth: {
    en: "Earth goes around the Sun.",
    vi: "Trái Đất đi vòng quanh Mặt Trời.",
  },
  mars: {
    en: "Mars goes around the Sun.",
    vi: "Sao Hỏa đi vòng quanh Mặt Trời.",
  },
  jupiter: {
    en: "Jupiter goes around the Sun.",
    vi: "Sao Mộc đi vòng quanh Mặt Trời.",
  },
  saturn: {
    en: "Saturn goes around the Sun.",
    vi: "Sao Thổ đi vòng quanh Mặt Trời.",
  },
  uranus: {
    en: "Uranus goes around the Sun.",
    vi: "Sao Thiên Vương đi vòng quanh Mặt Trời.",
  },
  neptune: {
    en: "Neptune goes around the Sun.",
    vi: "Sao Hải Vương đi vòng quanh Mặt Trời.",
  },
  moon: {
    en: "The Moon goes around Earth.",
    vi: "Mặt Trăng đi vòng quanh Trái Đất.",
  },
};

/** Real time for sunlight to reach each planet */
export const LIGHT_TIME: Record<string, L> = {
  mercury: { en: "3 minutes", vi: "3 phút" },
  venus: { en: "6 minutes", vi: "6 phút" },
  earth: { en: "8 minutes", vi: "8 phút" },
  mars: { en: "13 minutes", vi: "13 phút" },
  jupiter: { en: "43 minutes", vi: "43 phút" },
  saturn: { en: "1 hour 20 minutes", vi: "1 giờ 20 phút" },
  uranus: { en: "2 hours 40 minutes", vi: "2 giờ 40 phút" },
  neptune: { en: "4 hours", vi: "4 giờ" },
};

export const NUMBER_WORDS = [
  "One!",
  "Two!",
  "Three!",
  "Four!",
  "Five!",
  "Six!",
  "Seven!",
  "Eight!",
  "Nine!",
  "Ten!",
  "Eleven!",
  "Twelve!",
  "Thirteen!",
  "Fourteen!",
  "Fifteen!",
];

export function skyTexts(): { en: string[]; vi: string[] } {
  const en: string[] = [];
  const vi: string[] = [];
  const add = (l: L) => (en.push(l.en), vi.push(l.vi));
  CONSTELLATIONS.forEach((c) => [c.name, c.hint, c.done, c.story].forEach(add));
  BRIGHT_STARS.forEach((b) => add(b.name));
  [SKY_LINES, ORBIT_LINES].forEach((g) => Object.values(g).forEach(add));
  Object.values(LIGHT_TIME).forEach((l) => en.push(l.en + "!"));
  en.push(...NUMBER_WORDS, "Sun!", "Moon!");
  return { en, vi };
}

// ---------------------------------------------------------------- saved progress
const KEY = "space-atlas-sky";
let done: string[] = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}").done ?? [];
  } catch {
    return [];
  }
})();
const listeners = new Set<() => void>();
export const skyStore = {
  get: () => done,
  add(id: string) {
    if (done.includes(id)) return;
    done = [...done, id];
    try {
      localStorage.setItem(KEY, JSON.stringify({ done }));
    } catch {
      /* private mode */
    }
    listeners.forEach((l) => l());
  },
  use(): string[] {
    return useSyncExternalStore(
      (l) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
      () => done,
    );
  },
};

/** Flat projection of a constellation's stars into a 0..1 box (east to the left, as in the sky). */
export function projectConstellation(c: Constellation) {
  const ra0 = c.stars.reduce((a, st) => a + st.ra, 0) / c.stars.length;
  const dec0 = c.stars.reduce((a, st) => a + st.dec, 0) / c.stars.length;
  const d = Math.PI / 180;
  const pts = c.stars.map((st) => {
    // gnomonic projection around the centre
    const a = (st.ra - ra0) * 15 * d;
    const dd = st.dec * d;
    const d0 = dec0 * d;
    const cosc =
      Math.sin(d0) * Math.sin(dd) + Math.cos(d0) * Math.cos(dd) * Math.cos(a);
    const x = -(Math.cos(dd) * Math.sin(a)) / cosc;
    const y =
      (Math.cos(d0) * Math.sin(dd) -
        Math.sin(d0) * Math.cos(dd) * Math.cos(a)) /
      cosc;
    return { id: st.id, x, y };
  });
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const out: Record<string, { x: number; y: number }> = {};
  for (const p of pts)
    out[p.id] = {
      x: 0.5 + (p.x - (minX + maxX) / 2) / span,
      y: 0.5 - (p.y - (minY + maxY) / 2) / span,
    };
  return out;
}
