/**
 * FLY MY SHIP: a cockpit view. Pick a destination, hold GO to fly (let go and the ship coasts
 * slowly, so a little child always arrives), WARP for hyperspeed (stars stretch into lines).
 * The ship flies a curved path from Earth; the real distance left and "by car it would take…"
 * are shown; the asteroid belt rushes past on the way to the outer planets.
 * At the planet: LAND opens the surface world.
 *
 * Its own small three.js scene (the big Solar System scene is hidden meanwhile).
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { MISSION_LINES, TRIPS, TRIP_LINES } from '../data/missionsData'
import { TopBar, type Say } from '../games/ui'
import { PlanetBall2D } from '../games/PlanetBall2D'
import { playPop, playSparkle, playWhoosh } from '../utils/soundEffects'
import { speak, stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

type Trip = (typeof TRIPS)[number]
const TEX: Record<string, string> = {
  earth: './textures/md/earth_atmos_2048.jpg',
  moon: './textures/md/moon.jpg',
  venus: './textures/md/venus.jpg',
  mars: './textures/md/mars.jpg',
  mercury: './textures/md/mercury.jpg',
  uranus: './textures/md/uranus.jpg',
  jupiter: './textures/md/jupiter.jpg',
  saturn: './textures/md/saturn.jpg',
  neptune: './textures/md/neptune.jpg',
}
const D = 400 // scene distance from Earth to any destination (the real distance is shown in words)
/** the ship's path: a gentle curve from Earth to the destination */
const PATH = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(60, 25, -D * 0.5), new THREE.Vector3(0, 0, -D))

/** shared state between the scene loop and the HUD (no React render per frame) */
interface Flight {
  t: number // 0 → 1 along the path
  v: number // speed, path fraction per second
  go: boolean
  warp: boolean
}

function Stars({ f }: { f: React.MutableRefObject<Flight> }) {
  // stars as short line segments: they stretch into streaks at warp speed
  const N = 900
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(N * 6)
    for (let i = 0; i < N; i++) {
      const r = 60 + Math.random() * 260
      const a = Math.random() * Math.PI * 2
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      const z = -Math.random() * 900 + 100
      pos.set([x, y, z, x, y, z], i * 6)
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])
  const ref = useRef<THREE.LineSegments>(null)
  useFrame(({ camera }, dt) => {
    // the star field travels with the ship; only the stars inside it move
    ref.current?.position.copy(camera.position)
    const p = geo.attributes.position as THREE.BufferAttribute
    const arr = p.array as Float32Array
    const speed = f.current.v * D * (f.current.warp ? 2.2 : 1)
    const len = Math.min(60, 0.5 + speed * (f.current.warp ? 0.25 : 0.06))
    for (let i = 0; i < N; i++) {
      let z = arr[i * 6 + 2] + speed * dt * 0.9
      if (z > 120) z -= 900
      arr[i * 6 + 2] = z
      arr[i * 6 + 5] = z - len
    }
    p.needsUpdate = true
  })
  return (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color="#e0f2fe" transparent opacity={0.85} />
    </lineSegments>
  )
}

function Planet({ id, radius, position, ring }: { id: string; radius: number; position: [number, number, number]; ring?: boolean }) {
  const tex = useLoader(THREE.TextureLoader, TEX[id])
  tex.colorSpace = THREE.SRGBColorSpace
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.06
  })
  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[radius, 48, 32]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {ring && (
        <mesh rotation={[-1.2, 0, 0.3]}>
          <ringGeometry args={[radius * 1.3, radius * 2.2, 64]} />
          <meshBasicMaterial color="#e8d3a0" side={THREE.DoubleSide} transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  )
}

/** asteroid belt: rocks rushing past in the middle of the trip to the outer planets */
function Rocks({ f }: { f: React.MutableRefObject<Flight> }) {
  const N = 140
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => Array.from({ length: N }, () => ({ a: Math.random() * Math.PI * 2, r: 6 + Math.random() * 26, z: Math.random(), s: 0.3 + Math.random() * 1.1, spin: Math.random() * 3 })), [])
  const m = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = f.current.t
    const show = t > 0.3 && t < 0.55
    mesh.visible = show
    if (!show) return
    // rocks spread along the path between 0.32 and 0.52, around the ship's route
    data.forEach((d, i) => {
      const c = PATH.getPoint(0.32 + d.z * 0.2)
      m.position.set(c.x + Math.cos(d.a) * d.r, c.y + Math.sin(d.a) * d.r * 0.6, c.z)
      m.rotation.set(clock.elapsedTime * d.spin, d.spin, 0)
      m.scale.setScalar(d.s)
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#8b7d6b" roughness={1} flatShading />
    </instancedMesh>
  )
}

/** the ship's flight: a gentle curve from Earth to the target, camera looks ahead and at the target */
function Ship({ trip, f, onArrive }: { trip: Trip; f: React.MutableRefObject<Flight>; onArrive: () => void }) {
  const { camera } = useThree()
  const curve = PATH
  const arrived = useRef(false)
  const look = useMemo(() => new THREE.Vector3(), [])
  const target = useMemo(() => new THREE.Vector3(0, 0, -D - trip.size * 8), [trip])
  useFrame((_, dt) => {
    const s = f.current
    const vmax = s.warp ? 0.09 : 0.03
    const vmin = 0.006 // coasting: never stuck
    const want = s.go || s.warp ? vmax : vmin
    s.v += (want - s.v) * Math.min(1, dt * (s.go ? 1.4 : 0.8))
    if (!arrived.current) {
      s.t = Math.min(0.985, s.t + s.v * dt)
      if (s.t >= 0.985) {
        arrived.current = true
        s.v = 0
        onArrive()
      }
    }
    const p = curve.getPoint(s.t)
    camera.position.copy(p)
    const ahead = curve.getPoint(Math.min(1, s.t + 0.05))
    look.copy(ahead).lerp(target, Math.min(1, 0.35 + s.t * 0.65))
    camera.lookAt(look)
    // wider view at warp
    const cam = camera as THREE.PerspectiveCamera
    const fov = s.warp ? 85 : 60
    if (Math.abs(cam.fov - fov) > 0.1) {
      cam.fov += (fov - cam.fov) * Math.min(1, dt * 2)
      cam.updateProjectionMatrix()
    }
  })
  return null
}

export function Pilot({ stars, onBack, onStar, onSay, onLand, first }: { stars: number; onBack: () => void; onStar: () => void; onSay: Say; onLand: (id: Trip['id']) => void; first?: Trip['id'] }) {
  const L = useLayout()
  const c = L.compact
  const [trip, setTrip] = useState<Trip | null>(first ? TRIPS.find((t) => t.id === first) ?? null : null)
  const [arrived, setArrived] = useState(false)
  const [warp, setWarp] = useState(false)
  const [hud, setHud] = useState({ t: 0, v: 0 })
  const f = useRef<Flight>({ t: 0, v: 0, go: false, warp: false })
  const said = useRef(new Set<string>())

  useEffect(() => {
    const t = setTimeout(() => void onSay(MISSION_LINES.where.en, MISSION_LINES.where.vi), 400)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [onSay])

  // HUD numbers 5×/s, and the spoken milestones
  useEffect(() => {
    if (!trip) return
    const iv = window.setInterval(() => {
      const s = f.current
      setHud({ t: s.t, v: s.v })
      const once = (k: string, l: { en: string; vi: string }) => {
        if (said.current.has(k)) return
        said.current.add(k)
        void onSay(l.en, l.vi)
      }
      if (s.t > 0.45) once('half', MISSION_LINES.halfway)
      if (trip.rocks && s.t > 0.31) once('rocks', MISSION_LINES.rocks)
    }, 200)
    return () => window.clearInterval(iv)
  }, [trip, onSay])

  const pick = (t: Trip) => {
    playPop()
    f.current = { t: 0, v: 0, go: false, warp: false }
    said.current = new Set()
    setArrived(false)
    setWarp(false)
    setTrip(t)
    void (async () => {
      await speak(t.name.en)
      void onSay(MISSION_LINES.holdGo.en, MISSION_LINES.holdGo.vi)
    })()
  }
  const arrive = () => {
    setArrived(true)
    playSparkle()
    onStar()
    onStar()
    void (async () => {
      await onSay(MISSION_LINES.arrived.en, MISSION_LINES.arrived.vi)
      if (trip) await speak(trip.name.en)
    })()
  }
  const hold = (on: boolean) => () => {
    f.current.go = on
  }
  const toggleWarp = () => {
    const w = !f.current.warp
    f.current.warp = w
    setWarp(w)
    if (w) {
      playWhoosh()
      void onSay(MISSION_LINES.warp.en, MISSION_LINES.warp.vi)
    }
  }

  // ---------------------------------------------------------------- destination picker
  if (!trip)
    return (
      <div className="absolute inset-0 z-40 flex flex-col bg-[radial-gradient(ellipse_at_50%_30%,#1e3a8a_0%,#050818_70%)] font-nunito text-white" data-testid="pilot-pick">
        <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black ${c ? 'text-lg' : 'text-4xl'}`}>Fly my ship! 🚀</div>} />
        <div className={`flex flex-1 flex-wrap content-center items-center justify-center overflow-y-auto p-3 ${c ? 'gap-2' : 'gap-5'}`}>
          {TRIPS.map((t) => (
            <button
              key={t.id}
              data-testid={`trip-${t.id}`}
              onClick={() => pick(t)}
              className={`flex flex-col items-center rounded-[28px] border border-white/20 bg-gradient-to-b from-indigo-700/80 to-slate-950/90 shadow-2xl active:scale-95 ${c ? 'w-[46%] gap-1 p-2' : 'w-56 gap-2 p-4'}`}
            >
              {t.id === 'moon' ? (
                <span className="rounded-full bg-[radial-gradient(circle_at_35%_35%,#f5f5f4,#a8a29e_55%,#57534e)]" style={{ width: c ? 52 : 96, height: c ? 52 : 96 }} />
              ) : (
                <PlanetBall2D id={t.id} size={c ? 52 : 96} />
              )}
              <b className={`font-black ${c ? 'text-base' : 'text-2xl'}`}>{t.name.en.replace('!', '')}</b>
              <small className={`font-semibold text-sky-200 ${c ? 'text-[10px]' : 'text-sm'}`}>
                {t.name.vi} · {t.kmLabel.vi}
              </small>
            </button>
          ))}
        </div>
      </div>
    )

  // ---------------------------------------------------------------- the flight
  const left = Math.max(0, 1 - hud.t / 0.985)
  const kmLeft = trip.km * left
  const fmt = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} tỉ km` : n >= 1e6 ? `${Math.round(n / 1e6)} triệu km` : `${Math.round(n / 1000)} nghìn km`)
  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-black font-nunito text-white" data-testid="pilot" data-arrived={arrived ? 'yes' : 'no'}>
      <Canvas dpr={[1, 1.5]} camera={{ fov: 60, near: 0.1, far: 2000, position: [0, 0, 0] }} gl={{ antialias: true, powerPreference: 'low-power' }}>
        <color attach="background" args={['#02030a']} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[80, 40, 60]} intensity={2.2} />
        <Stars f={f} />
        <Suspense fallback={null}>
          <Planet id="earth" radius={7} position={[-17, -10, -14]} />
          <Planet id={trip.id} radius={trip.size * 6} position={[0, 0, -D - trip.size * 8]} ring={trip.id === 'saturn'} />
        </Suspense>
        {trip.rocks && <Rocks f={f} />}
        <Ship trip={trip} f={f} onArrive={arrive} />
      </Canvas>

      <Cockpit compact={c} warp={warp} />

      <div className="absolute inset-x-0 top-0 z-10">
        <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black drop-shadow ${c ? 'text-base' : 'text-3xl'}`}>🚀 → {trip.name.en.replace('!', '')}</div>} />
      </div>

      {/* trip progress: Earth ── rocket ── target */}
      <div className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-900/80 shadow-xl ${c ? 'top-[62px] w-[80%] px-3 py-1' : 'top-[96px] w-[560px] px-5 py-2'}`}>
        <div className="relative flex items-center gap-2">
          <span>🌍</span>
          <div className="relative h-2 flex-1 rounded-full bg-white/20">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-400 to-amber-300" style={{ width: `${(1 - left) * 100}%` }} />
            <span className="absolute -top-3 -translate-x-1/2 text-xl" style={{ left: `${(1 - left) * 100}%` }}>
              🚀
            </span>
          </div>
          <span>{trip.id === 'moon' ? '🌕' : '🪐'}</span>
        </div>
        <div data-testid="pilot-left" className={`mt-1 text-center font-black ${c ? 'text-xs' : 'text-base'}`}>
          {arrived ? '✨ ' + trip.name.vi : `Còn ${fmt(kmLeft)}`}
        </div>
      </div>

      {/* controls on the dashboard */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-3 p-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        {!arrived ? (
          <>
            <button
              data-testid="pilot-warp"
              onClick={toggleWarp}
              className={`rounded-full border-4 font-black shadow-xl active:scale-95 ${warp ? 'border-fuchsia-200 bg-gradient-to-b from-fuchsia-500 to-violet-700' : 'border-white/40 bg-slate-800/90'} ${c ? 'h-20 w-20 text-sm' : 'h-28 w-28 text-xl'}`}
            >
              ⚡<br />
              WARP
            </button>
            <button
              data-testid="pilot-go"
              onPointerDown={hold(true)}
              onPointerUp={hold(false)}
              onPointerLeave={hold(false)}
              onPointerCancel={hold(false)}
              onContextMenu={(e) => e.preventDefault()}
              className={`select-none rounded-full border-4 border-emerald-200 bg-gradient-to-b from-emerald-400 to-teal-700 font-black shadow-[0_0_40px_rgba(52,211,153,0.6)] active:scale-95 ${c ? 'h-24 w-24 text-xl' : 'h-36 w-36 text-3xl'}`}
            >
              🔥
              <br />
              GO
            </button>
            <div className={`rounded-2xl bg-slate-900/85 text-center font-black ${c ? 'w-20 p-1 text-[10px]' : 'w-32 p-2 text-sm'}`}>
              SPEED
              <div className={`text-amber-300 ${c ? 'text-base' : 'text-2xl'}`}>{Math.round(hud.v * (warp ? 30000 : 10000))}</div>
              km/s
            </div>
          </>
        ) : (
          <div data-testid="pilot-done" className="flex animate-word-pop flex-wrap items-center justify-center gap-3 rounded-3xl bg-slate-900/90 p-3 text-center shadow-2xl">
            <div className={`text-left ${c ? 'text-xs' : 'text-base'}`}>
              <b className={`block text-amber-200 ${c ? 'text-base' : 'text-2xl'}`}>⭐⭐ {trip.name.en}</b>
              🚗 {TRIP_LINES.car.vi} <b>{trip.car.vi}</b>
              <br />
              🛰️ {TRIP_LINES.ship.vi} <b>{trip.ship.vi}</b>
            </div>
            <button data-testid="pilot-land" onClick={() => (playPop(), onLand(trip.id))} className={`rounded-full bg-gradient-to-r from-amber-400 to-orange-600 font-black shadow-xl active:scale-95 ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}>
              🚀 LAND
            </button>
            <button data-testid="pilot-again" onClick={() => (playPop(), setTrip(null))} className={`rounded-full bg-white/15 font-black active:scale-95 ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}>
              🗺️ NEW TRIP
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** The window frame and dashboard drawn over the scene (original artwork, plain SVG). */
function Cockpit({ compact, warp }: { compact: boolean; warp: boolean }) {
  return (
    <svg className="pointer-events-none absolute inset-0 z-[5] h-full w-full" viewBox="0 0 1000 700" preserveAspectRatio="none">
      <defs>
        <linearGradient id="ck-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset="1" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="ck-glow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={warp ? '#e879f9' : '#22d3ee'} stopOpacity="0" />
          <stop offset="0.5" stopColor={warp ? '#e879f9' : '#22d3ee'} stopOpacity="0.9" />
          <stop offset="1" stopColor={warp ? '#e879f9' : '#22d3ee'} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* window frame: thick rounded edges and two struts */}
      <path d="M0 0 H1000 V700 H0 Z M60 40 Q500 -10 940 40 L975 520 Q500 585 25 520 Z" fill="url(#ck-metal)" fillRule="evenodd" opacity="0.96" />
      <path d="M60 40 L25 520" stroke="#94a3b8" strokeWidth="10" opacity="0.5" />
      <path d="M940 40 L975 520" stroke="#94a3b8" strokeWidth="10" opacity="0.5" />
      <path d="M60 40 Q500 -10 940 40" stroke="#cbd5e1" strokeWidth="4" fill="none" opacity="0.4" />
      {/* dashboard */}
      <path d="M0 560 Q500 500 1000 560 V700 H0 Z" fill="#0f172a" />
      <path d="M40 565 Q500 510 960 565" stroke="url(#ck-glow)" strokeWidth="6" fill="none" />
      {[140, 230, 770, 860].map((x, i) => (
        <rect key={i} x={x} y={600} width={60} height={compact ? 22 : 26} rx={8} fill={['#22c55e', '#f59e0b', '#ef4444', '#3b82f6'][i]} opacity="0.75" />
      ))}
    </svg>
  )
}
