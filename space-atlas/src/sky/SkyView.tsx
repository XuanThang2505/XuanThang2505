/**
 * Sky view: the real sky over Vietnam, now or tonight. Hold the iPad up and move it around
 * (motion sensor), or drag with a finger. Shows the constellations (gold when the child has
 * made the star picture), bright stars, planets, the Moon and the "planet road" (ecliptic).
 *
 * Light on the battery: one 2D canvas, drawn only when something changes (no animation loop),
 * positions computed once a minute with astronomy-engine (offline).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as A from "astronomy-engine";
import { MILKY_WAY, STARS } from "../data/skyCatalog";
import {
  BRIGHT_STARS,
  CONSTELLATIONS,
  SKY_LINES,
  skyStore,
  type L,
} from "../data/skyData";
import { PLANET_MAP, type PlanetId } from "../data/planetsData";
import { TopBar, type Say } from "../games/ui";
import { playPop } from "../utils/soundEffects";
import { stopSpeaking } from "../utils/speech";
import { useLayout } from "../utils/useLayout";

const CITIES = [
  { id: "hn", name: "Hà Nội", lat: 21.03, lon: 105.85 },
  { id: "dn", name: "Đà Nẵng", lat: 16.05, lon: 108.2 },
  { id: "hcm", name: "TP.HCM", lat: 10.78, lon: 106.7 },
];
type When = "now" | "evening" | "morning";
const PLANETS: { id: PlanetId; body: A.Body; color: string }[] = [
  { id: "mercury", body: A.Body.Mercury, color: "#cbd5e1" },
  { id: "venus", body: A.Body.Venus, color: "#fef3c7" },
  { id: "mars", body: A.Body.Mars, color: "#fb923c" },
  { id: "jupiter", body: A.Body.Jupiter, color: "#fde68a" },
  { id: "saturn", body: A.Body.Saturn, color: "#fcd34d" },
  { id: "uranus", body: A.Body.Uranus, color: "#a5f3fc" },
  { id: "neptune", body: A.Body.Neptune, color: "#93c5fd" },
];
const D = Math.PI / 180;
const DIRS = [
  { az: 0, en: "N", vi: "Bắc" },
  { az: 90, en: "E", vi: "Đông" },
  { az: 180, en: "S", vi: "Nam" },
  { az: 270, en: "W", vi: "Tây" },
];

function dateFor(w: When) {
  if (w === "now") return new Date();
  const vn = new Date(Date.now() + 7 * 3600e3);
  const y = vn.getUTCFullYear();
  const m = vn.getUTCMonth();
  const d = vn.getUTCDate();
  return w === "evening"
    ? new Date(Date.UTC(y, m, d, 20 - 7))
    : new Date(Date.UTC(y, m, d + 1, 5 - 7));
}

interface Pt {
  az: number;
  alt: number;
}
interface SkyData {
  sunAlt: number;
  stars: {
    id: string;
    con?: string;
    mag: number;
    color?: string;
    p: Pt;
    name?: L;
  }[];
  lines: { con: string; a: Pt; b: Pt }[];
  planets: { id: PlanetId; color: string; mag: number; p: Pt }[];
  moon: Pt & { phase: number };
  sun: Pt;
  road: Pt[];
  /** every star to magnitude 5 (about 1,600) */
  cat: { p: Pt; mag: number; bv: number }[];
  /** Milky Way outlines: [layer][ring][points] */
  mw: Pt[][][];
}

function computeSky(date: Date, lat: number, lon: number): SkyData {
  const obs = new A.Observer(lat, lon, 10);
  // one rotation for every fixed star (fast: ~4,000 points in about a millisecond)
  const m = A.Rotation_EQJ_HOR(date, obs).rot;
  const hz = (ra: number, dec: number): Pt => {
    const a = ra * 15 * D;
    const d = dec * D;
    const x = Math.cos(d) * Math.cos(a);
    const y = Math.cos(d) * Math.sin(a);
    const z = Math.sin(d);
    const hx = m[0][0] * x + m[1][0] * y + m[2][0] * z; // north
    const hy = m[0][1] * x + m[1][1] * y + m[2][1] * z; // west
    const hzz = m[0][2] * x + m[1][2] * y + m[2][2] * z; // up
    return {
      az: (Math.atan2(-hy, hx) / D + 360) % 360,
      alt: Math.asin(Math.max(-1, Math.min(1, hzz))) / D,
    };
  };
  const sol = (ra: number, dec: number): Pt => {
    const h = A.Horizon(date, obs, ra, dec, "normal");
    return { az: h.azimuth, alt: h.altitude };
  };
  const body = (b: A.Body): Pt => {
    const eq = A.Equator(b, date, obs, true, true);
    return sol(eq.ra, eq.dec);
  };
  const stars: SkyData["stars"] = [];
  const lines: SkyData["lines"] = [];
  for (const c of CONSTELLATIONS) {
    const map: Record<string, Pt> = {};
    for (const s of c.stars) {
      map[s.id] = hz(s.ra, s.dec);
      stars.push({
        id: c.id + "." + s.id,
        con: c.id,
        mag: s.mag,
        color: s.color,
        p: map[s.id],
      });
    }
    for (let i = 1; i < c.path.length; i++) {
      const a = c.path[i - 1];
      const b = c.path[i];
      if (a && b) lines.push({ con: c.id, a: map[a], b: map[b] });
    }
  }
  for (const b of BRIGHT_STARS)
    stars.push({
      id: b.id,
      mag: b.mag,
      color: b.color,
      p: hz(b.ra, b.dec),
      name: b.name,
    });
  const planets = PLANETS.map((p) => ({
    id: p.id,
    color: p.color,
    mag: A.Illumination(p.body, date).mag,
    p: body(p.body),
  }));
  const road: Pt[] = [];
  const eps = 23.44 * D;
  for (let l = 0; l <= 360; l += 6) {
    const lam = l * D;
    const ra =
      Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam)) / D / 15;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam)) / D;
    road.push(hz((ra + 24) % 24, dec));
  }
  const cat: SkyData["cat"] = [];
  for (let i = 0; i < STARS.length; i += 4)
    cat.push({
      p: hz(STARS[i] / 1000, STARS[i + 1] / 100),
      mag: STARS[i + 2] / 10,
      bv: STARS[i + 3] / 10,
    });
  const mw = MILKY_WAY.map((layer) =>
    layer.map((ring) => {
      const out: Pt[] = [];
      for (let i = 0; i < ring.length; i += 2)
        out.push(hz(ring[i] / 100, ring[i + 1] / 10));
      return out;
    }),
  );
  return {
    cat,
    mw,
    sunAlt: body(A.Body.Sun).alt,
    sun: body(A.Body.Sun),
    moon: { ...body(A.Body.Moon), phase: A.MoonPhase(date) },
    stars,
    lines,
    planets,
    road,
  };
}

/** camera looking at (az0, alt0) with a horizontal field of view; stereographic projection */
function projector(
  az0: number,
  alt0: number,
  fov: number,
  w: number,
  h: number,
) {
  const ca = Math.cos(az0 * D);
  const sa = Math.sin(az0 * D);
  const ce = Math.cos(alt0 * D);
  const se = Math.sin(alt0 * D);
  const f = [sa * ce, ca * ce, se];
  const r = [ca, -sa, 0];
  const u = [
    r[1] * f[2] - r[2] * f[1],
    r[2] * f[0] - r[0] * f[2],
    r[0] * f[1] - r[1] * f[0],
  ];
  const scale = w / 2 / (2 * Math.tan((fov * D) / 4));
  return (p: Pt, always = false): { x: number; y: number } | null => {
    const cA = Math.cos(p.alt * D);
    const v = [
      Math.sin(p.az * D) * cA,
      Math.cos(p.az * D) * cA,
      Math.sin(p.alt * D),
    ];
    let z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
    if (z < -0.3) {
      if (!always) return null;
      z = Math.max(z, -0.9);
    }
    const k = 2 / (1 + z);
    const x = (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) * k;
    const y = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) * k;
    return { x: w / 2 + x * scale, y: h / 2 - y * scale };
  };
}

type Hit = { x: number; y: number; en: string; vi: string };

export function SkyView({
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
  const done = skyStore.use();
  const [city, setCity] = useState(0);
  const [when, setWhen] = useState<When>(() => {
    const now = computeSky(new Date(), CITIES[0].lat, CITIES[0].lon);
    return now.sunAlt < -6 ? "now" : "evening";
  });
  const [road, setRoad] = useState(true);
  const [sensor, setSensor] = useState<"off" | "on" | "denied">("off");
  const [bubble, setBubble] = useState<Hit | null>(null);
  const [tick, setTick] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ az: 180, alt: 22, fov: 80 });
  const hits = useRef<Hit[]>([])
  const mwCanvas = useRef<HTMLCanvasElement | null>(null);
  const raf = useRef(0);

  const sky = useMemo(
    () => computeSky(dateFor(when), CITIES[city].lat, CITIES[city].lon),
    [city, when, tick],
  );

  // "now" moves with the clock: recompute once a minute
  useEffect(() => {
    if (when !== "now") return;
    const t = window.setInterval(() => setTick((n) => n + 1), 60_000);
    return () => window.clearInterval(t);
  }, [when]);

  useEffect(() => {
    const t = setTimeout(
      () => void onSay(SKY_LINES.view.en, SKY_LINES.view.vi),
      400,
    );
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [onSay]);

  const draw = useCallback(() => {
    raf.current = 0;
    const cv = canvas.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { az, alt, fov } = view.current;
    const P = projector(az, alt, fov, w, h);
    const night = Math.max(0, Math.min(1, (-sky.sunAlt - 0) / 12)); // 0 = day, 1 = dark
    const out: Hit[] = [];

    // sky colour: day blue → twilight → night
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const mix = (a: number[], b: number[]) =>
      `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * night)).join(",")})`;
    g.addColorStop(0, mix([56, 132, 220], [2, 6, 23]));
    g.addColorStop(1, mix([147, 197, 253], [23, 37, 84]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const seg = (a: Pt, b: Pt) => {
      if (a.alt < -2 && b.alt < -2) return;
      const pa = P(a);
      const pb = P(b);
      if (!pa || !pb || Math.hypot(pa.x - pb.x, pa.y - pb.y) > w) return;
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    };

    // planet road
    if (road) {
      ctx.save();
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = "rgba(251,191,36,0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 1; i < sky.road.length; i++)
        seg(sky.road[i - 1], sky.road[i]);
      ctx.stroke();
      ctx.restore();
    }

    if (night > 0.35) {
      ctx.globalAlpha = Math.min(1, (night - 0.35) * 2);
      // the Milky Way: drawn small, then stretched, so its edges are soft (and it costs little)
      {
        const s = 0.2
        const mwc = (mwCanvas.current ??= document.createElement('canvas'))
        mwc.width = Math.ceil(w * s)
        mwc.height = Math.ceil(h * s)
        const m = mwc.getContext('2d')!
        m.setTransform(s, 0, 0, s, 0, 0)
        sky.mw.forEach((layer, li) => {
          m.fillStyle = li === 0 ? 'rgba(165,180,252,0.10)' : 'rgba(199,210,254,0.10)'
          m.beginPath()
          for (const ring of layer) {
            ring.forEach((pt, i) => {
              const q = P(pt, true)!
              if (i === 0) m.moveTo(q.x, q.y)
              else m.lineTo(q.x, q.y)
            })
            m.closePath()
          }
          m.fill('evenodd')
        })
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(mwc, 0, 0, w, h)
      }
      // ~1,600 real stars, coloured by temperature
      for (const s of sky.cat) {
        if (s.p.alt < 0) continue;
        const q = P(s.p);
        if (!q || q.x < 0 || q.y < 0 || q.x > w || q.y > h) continue;
        const r = Math.max(0.6, (5.4 - s.mag) * 0.55);
        ctx.fillStyle =
          s.bv < 0
            ? "#bfdbfe"
            : s.bv < 0.5
              ? "#f8fafc"
              : s.bv < 1.1
                ? "#fef3c7"
                : "#fed7aa";
        ctx.globalAlpha =
          Math.min(1, (night - 0.35) * 2) * (s.mag > 4 ? 0.6 : 0.9);
        ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = Math.min(1, (night - 0.35) * 2);
      // constellation lines
      for (const con of CONSTELLATIONS) {
        const gold = done.includes(con.id);
        ctx.strokeStyle = gold
          ? "rgba(252,211,77,0.9)"
          : "rgba(125,211,252,0.45)";
        ctx.lineWidth = gold ? 3 : 2;
        ctx.beginPath();
        for (const l of sky.lines) if (l.con === con.id) seg(l.a, l.b);
        ctx.stroke();
      }
      // stars
      for (const s of sky.stars) {
        if (s.p.alt < 0) continue;
        const q = P(s.p);
        if (!q || q.x < -20 || q.y < -20 || q.x > w + 20 || q.y > h + 20)
          continue;
        const r = Math.max(1.4, (4.6 - s.mag) * 1.15);
        ctx.fillStyle = s.color ?? "#fff";
        ctx.shadowColor = s.color ?? "#bae6fd";
        ctx.shadowBlur = r * 3;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, 6.283);
        ctx.fill();
        if (s.name) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = "rgba(224,242,254,0.85)";
          ctx.font = `700 ${c0 ? 11 : 13}px Nunito, system-ui`;
          ctx.textAlign = "center";
          ctx.fillText(s.name.en.replace(/[,!].*$/, ""), q.x, q.y + r + 14);
          out.push({ x: q.x, y: q.y, en: s.name.en, vi: s.name.vi });
        }
      }
      ctx.shadowBlur = 0;
      // constellation names + figures
      for (const con of CONSTELLATIONS) {
        const pts = sky.stars
          .filter((s) => s.con === con.id && s.p.alt > 0)
          .map((s) => P(s.p))
          .filter((p): p is { x: number; y: number } => !!p);
        if (pts.length < 2) continue;
        const x = pts.reduce((a, p) => a + p.x, 0) / pts.length;
        const y = pts.reduce((a, p) => a + p.y, 0) / pts.length;
        if (x < 0 || y < 0 || x > w || y > h) continue;
        const gold = done.includes(con.id);
        const ext = Math.max(...pts.map((p) => Math.hypot(p.x - x, p.y - y)));
        if (gold && ext > 20) {
          ctx.globalAlpha *= 0.3;
          ctx.font = `${Math.min(220, ext * 1.6)}px system-ui`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(con.figure, x, y);
          ctx.globalAlpha /= 0.3;
          ctx.textBaseline = "alphabetic";
        }
        ctx.fillStyle = gold ? "#fde68a" : "rgba(186,230,253,0.9)";
        ctx.font = `900 ${c0 ? 12 : 15}px Nunito, system-ui`;
        ctx.textAlign = "center";
        ctx.fillText(
          `${gold ? con.figure + " " : ""}${con.name.en.replace("!", "")}`,
          x,
          y - ext - 8,
        );
        out.push({ x, y, en: con.name.en, vi: con.name.vi });
      }
      ctx.globalAlpha = 1;
    }

    // Moon and planets (seen even at dusk)
    const moonQ = sky.moon.alt > -1 ? P(sky.moon) : null;
    if (moonQ) {
      const r = c0 ? 14 : 20;
      // dark disc, then the lit part: phase 0 = new, 180 = full; waxing = lit on the right
      const ph = sky.moon.phase;
      const lit = (1 - Math.cos(ph * D)) / 2;
      const s = ph < 180 ? 1 : -1;
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(moonQ.x, moonQ.y, r, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = "#f5f5f4";
      ctx.shadowColor = "#fef9c3";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(moonQ.x, moonQ.y, r, -Math.PI / 2, Math.PI / 2, s < 0);
      ctx.ellipse(
        moonQ.x,
        moonQ.y,
        Math.max(0.01, r * Math.abs(1 - 2 * lit)),
        r,
        0,
        Math.PI / 2,
        -Math.PI / 2,
        lit < 0.5 ? s > 0 : s < 0,
      );
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.font = `900 ${c0 ? 12 : 15}px Nunito, system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("MOON", moonQ.x, moonQ.y + r + 16);
      out.push({ x: moonQ.x, y: moonQ.y, en: "Moon!", vi: "Mặt Trăng" });
    }
    for (const p of sky.planets) {
      if (p.p.alt < -1) continue;
      const q = P(p.p);
      if (!q) continue;
      const r = Math.max(3.5, (2 - p.mag) * 1.6 + 4) * (c0 ? 0.9 : 1.1);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fde68a";
      ctx.font = `900 ${c0 ? 12 : 15}px Nunito, system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(PLANET_MAP[p.id].englishName, q.x, q.y - r - 6);
      out.push({
        x: q.x,
        y: q.y,
        en: PLANET_MAP[p.id].englishName + "!",
        vi: PLANET_MAP[p.id].vietnameseName,
      });
    }
    if (sky.sun.alt > -1) {
      const q = P(sky.sun);
      if (q) {
        ctx.fillStyle = "#fde047";
        ctx.shadowColor = "#fef08a";
        ctx.shadowBlur = 50;
        ctx.beginPath();
        ctx.arc(q.x, q.y, c0 ? 22 : 30, 0, 6.283);
        ctx.fill();
        ctx.shadowBlur = 0;
        out.push({ x: q.x, y: q.y, en: "Sun!", vi: "Mặt Trời" });
      }
    }

    // the ground, with a soft glow on the horizon
    ctx.beginPath();
    let first = true;
    for (let a = az - 120; a <= az + 120; a += 3) {
      const q = P({ az: (a + 360) % 360, alt: 0 });
      if (!q) continue;
      if (first) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
      first = false;
    }
    if (!first) {
      ctx.lineTo(w + 50, h + 50);
      ctx.lineTo(-50, h + 50);
      ctx.closePath();
      const gg = ctx.createLinearGradient(0, h * 0.5, 0, h);
      gg.addColorStop(0, night > 0.5 ? "#052e2b" : "#166534");
      gg.addColorStop(1, night > 0.5 ? "#020617" : "#14532d");
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.strokeStyle = "rgba(125,211,252,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // compass letters on the horizon
    for (const d of DIRS) {
      const q = P({ az: d.az, alt: 0 });
      if (!q || q.x < -40 || q.x > w + 40 || q.y > h + 10) continue;
      ctx.fillStyle = "#fbbf24";
      ctx.font = `900 ${c0 ? 16 : 22}px Nunito, system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(d.en, q.x, q.y + (c0 ? 20 : 26));
      ctx.font = `700 ${c0 ? 10 : 13}px Nunito, system-ui`;
      ctx.fillText(d.vi, q.x, q.y + (c0 ? 33 : 44));
    }
    hits.current = out;
  }, [sky, road, done, c0]);

  const requestDraw = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(draw);
  }, [draw]);
  useEffect(() => {
    requestDraw();
  }, [requestDraw, L.w, L.h]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // ---- motion sensor: where the back of the iPad points
  const offset = useRef<number | null>(null);
  useEffect(() => {
    if (sensor !== "on") return;
    const on = (
      e: DeviceOrientationEvent & { webkitCompassHeading?: number },
    ) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      const a = e.alpha * D;
      const b = e.beta * D;
      const g = e.gamma * D;
      const x =
        Math.cos(a) * -Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
      const y =
        Math.sin(a) * -Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
      const z = -Math.cos(b) * Math.cos(g);
      // iPad: alpha starts at a random direction, the compass says where north is
      if (e.webkitCompassHeading != null && offset.current == null)
        offset.current = (e.webkitCompassHeading + e.alpha) % 360;
      const north =
        e.absolute || e.webkitCompassHeading == null
          ? 0
          : (offset.current ?? 0);
      const az = (((Math.atan2(x, y) / D + north) % 360) + 360) % 360;
      const alt = Math.asin(Math.max(-1, Math.min(1, z))) / D;
      const v = view.current;
      let dAz = az - v.az;
      if (dAz > 180) dAz -= 360;
      if (dAz < -180) dAz += 360;
      v.az = (v.az + dAz * 0.25 + 360) % 360;
      v.alt = Math.max(-10, Math.min(88, v.alt + (alt - v.alt) * 0.25));
      requestDraw();
    };
    const evt =
      "ondeviceorientationabsolute" in window
        ? "deviceorientationabsolute"
        : "deviceorientation";
    window.addEventListener(evt, on as EventListener);
    return () => window.removeEventListener(evt, on as EventListener);
  }, [sensor, requestDraw]);

  const startSensor = async () => {
    playPop();
    if (sensor === "on") {
      setSensor("off");
      return;
    }
    const DOE = (
      window as unknown as {
        DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
      }
    ).DeviceOrientationEvent;
    try {
      if (DOE?.requestPermission) {
        const r = await DOE.requestPermission();
        if (r !== "granted") {
          setSensor("denied");
          return;
        }
      }
      offset.current = null;
      setSensor("on");
      void onSay(SKY_LINES.move.en, SKY_LINES.move.vi);
    } catch {
      setSensor("denied");
    }
  };

  // ---- finger: drag to look around, tap to hear a name
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    const v = view.current;
    const k = v.fov / (canvas.current?.clientWidth || 800);
    v.az = (v.az - dx * k + 360) % 360;
    v.alt = Math.max(-10, Math.min(88, v.alt + dy * k));
    requestDraw();
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved > 12) return;
    const r = canvas.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best: Hit | null = null;
    let bd = c0 ? 40 : 48;
    for (const h of hits.current) {
      const dd = Math.hypot(h.x - x, h.y - y);
      if (dd < bd) {
        bd = dd;
        best = h;
      }
    }
    if (best) {
      playPop();
      setBubble(best);
      void onSay(best.en, best.vi);
    } else setBubble(null);
  };
  const look = (az: number) => {
    playPop();
    view.current.az = az;
    view.current.alt = 22;
    setBubble(null);
    requestDraw();
  };
  const zoom = (f: number) => {
    playPop();
    view.current.fov = Math.max(35, Math.min(130, view.current.fov * f));
    setBubble(null);
    requestDraw();
  };

  const pill = (on: boolean) =>
    `rounded-full font-black shadow ${on ? "bg-amber-400 text-slate-900" : "bg-slate-900/80 text-white"} ${c0 ? "px-2.5 text-[11px]" : "px-4 text-base"}`;
  const visiblePlanets = sky.planets.filter((p) => p.p.alt > 0);

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col overflow-hidden bg-slate-950 font-nunito text-white"
      style={{
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <canvas
        ref={canvas}
        data-testid="sky-canvas"
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      />
      <div className="relative">
        <TopBar
          onBack={onBack}
          stars={stars}
          middle={
            <div
              className={`font-black drop-shadow ${c0 ? "text-lg" : "text-4xl"}`}
            >
              Sky view 🔭
            </div>
          }
        />
      </div>
      <div className={`relative flex flex-wrap justify-center gap-1.5 px-2`}>
        {CITIES.map((ct, i) => (
          <button
            key={ct.id}
            onClick={() => (playPop(), setCity(i))}
            className={pill(city === i)}
            style={{ minHeight: 36 }}
          >
            📍 {ct.name}
          </button>
        ))}
        {(["now", "evening", "morning"] as When[]).map((w) => (
          <button
            key={w}
            data-testid={`sky-when-${w}`}
            onClick={() => (playPop(), setWhen(w))}
            className={pill(when === w)}
            style={{ minHeight: 36 }}
          >
            {w === "now"
              ? "⏱ Bây giờ"
              : w === "evening"
                ? "🌙 8 giờ tối"
                : "🌅 5 giờ sáng"}
          </button>
        ))}
      </div>

      {sky.sunAlt > -3 && (
        <div
          data-testid="sky-day"
          className={`relative mx-auto mt-2 rounded-2xl bg-sky-900/80 text-center font-bold ${c0 ? "px-3 py-1 text-xs" : "px-5 py-2 text-lg"}`}
        >
          ☀️ {SKY_LINES.day.en}{" "}
          <span className="text-sky-200">{SKY_LINES.day.vi}</span>{" "}
          <button
            onClick={() => (playPop(), setWhen("evening"))}
            className="ml-1 rounded-full bg-indigo-500 px-3 font-black"
          >
            🌙 8 PM
          </button>
        </div>
      )}

      {bubble && (
        <div
          data-testid="sky-bubble"
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-2xl bg-slate-900/90 px-3 py-1.5 text-center shadow-xl"
          style={{
            left: bubble.x,
            top: Math.max(8, bubble.y - (c0 ? 70 : 84)),
          }}
        >
          <b className={c0 ? "text-sm" : "text-lg"}>{bubble.en}</b>
          <small className="block text-sky-200">{bubble.vi}</small>
        </div>
      )}

      {/* bottom controls */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-center gap-2 p-2"
        style={{ paddingBottom: `max(8px, env(safe-area-inset-bottom))` }}
      >
        <button
          data-testid="sky-sensor"
          onClick={() => void startSensor()}
          className={`pointer-events-auto ${pill(sensor === "on")}`}
          style={{ minHeight: 48 }}
        >
          {sensor === "on"
            ? "📱 MOVE ON"
            : sensor === "denied"
              ? "📱 Không có cảm biến – kéo bằng tay"
              : "📱 MOVE THE iPAD"}
        </button>
        {DIRS.map((d) => (
          <button
            key={d.en}
            data-testid={`sky-look-${d.en}`}
            onClick={() => look(d.az)}
            className={`pointer-events-auto ${pill(false)}`}
            style={{ minHeight: 48, minWidth: 48 }}
          >
            {d.en}
          </button>
        ))}
        <button
          onClick={() => zoom(0.8)}
          className={`pointer-events-auto ${pill(false)}`}
          style={{ minHeight: 48, minWidth: 48 }}
          aria-label="Zoom in"
        >
          ➕
        </button>
        <button
          onClick={() => zoom(1.25)}
          className={`pointer-events-auto ${pill(false)}`}
          style={{ minHeight: 48, minWidth: 48 }}
          aria-label="Zoom out"
        >
          ➖
        </button>
        <button
          data-testid="sky-road"
          onClick={() => {
            playPop();
            setRoad(!road);
            if (!road) void onSay(SKY_LINES.road.en, SKY_LINES.road.vi);
          }}
          className={`pointer-events-auto ${pill(road)}`}
          style={{ minHeight: 48 }}
        >
          🛣️ PLANET ROAD
        </button>
      </div>
      {!c0 && (
        <div className="pointer-events-none absolute bottom-20 left-3 max-w-xs rounded-2xl bg-slate-900/70 p-3 text-sm font-semibold text-sky-100">
          {visiblePlanets.length
            ? `🪐 Đang ở trên trời: ${visiblePlanets.map((p) => PLANET_MAP[p.id].vietnameseName).join(", ")}`
            : "🪐 Lúc này không có hành tinh nào trên trời."}
          <div className="mt-1 text-xs text-sky-300">
            Đường vàng là "đường của các hành tinh": hành tinh và Mặt Trăng luôn
            đi gần con đường này.
          </div>
        </div>
      )}
    </div>
  );
}
