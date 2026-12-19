/**
 * GALAXY RIDE: the Sun is not standing still – it carries all its planets around the Milky Way
 * (about 230 km every second). Here the Sun flies forward and each planet, going round it, draws a
 * spiral behind it. Tap a planet to hear its name; FAST makes the planets spin faster; drag to turn.
 * The planet plane is tilted to the direction of travel (about 60°), as in reality.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { MISSION_LINES } from '../data/missionsData'
import { PLANET_MAP, PLANET_ORDER, type PlanetId } from '../data/planetsData'
import { TopBar, type Say } from '../games/ui'
import { playPop } from '../utils/soundEffects'
import { speak, stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

type Pid = Exclude<PlanetId, 'sun'>
const IDS = PLANET_ORDER as Pid[]
// drawing sizes, not to scale: orbit radius, ball size, seconds per orbit at normal speed
const P: Record<Pid, { r: number; s: number; T: number; c: string }> = {
  mercury: { r: 2.2, s: 0.18, T: 2.4, c: '#a8a29e' },
  venus: { r: 3.1, s: 0.3, T: 4, c: '#fcd34d' },
  earth: { r: 4, s: 0.32, T: 5.5, c: '#3b82f6' },
  mars: { r: 5, s: 0.24, T: 8, c: '#f97316' },
  jupiter: { r: 7, s: 0.7, T: 14, c: '#d6a46b' },
  saturn: { r: 8.8, s: 0.6, T: 20, c: '#eab308' },
  uranus: { r: 10.4, s: 0.45, T: 28, c: '#67e8f9' },
  neptune: { r: 11.8, s: 0.44, T: 36, c: '#60a5fa' },
}
const TRAIL = 260 // points per spiral
const TILT = THREE.MathUtils.degToRad(60)
const FORWARD = 3.2 // Sun's speed in scene units per second

interface Clock {
  t: number
  speed: number
}

function planetPos(id: Pid, t: number, out: THREE.Vector3) {
  const p = P[id]
  const a = (t / p.T) * Math.PI * 2 + IDS.indexOf(id) * 0.9
  // circle in a plane tilted by TILT around the x axis, Sun moving along +z
  const x = Math.cos(a) * p.r
  const y0 = Math.sin(a) * p.r
  out.set(x, y0 * Math.cos(TILT), y0 * Math.sin(TILT) + t * FORWARD)
  return out
}

function Ride({ clock, trails, onTap, lookZ }: { clock: React.MutableRefObject<Clock>; trails: boolean; onTap: (id: Pid | 'sun') => void; lookZ: number }) {
  const group = useRef<THREE.Group>(null)
  const sun = useRef<THREE.Mesh>(null)
  const balls = useRef<Record<string, THREE.Mesh | null>>({})
  // one line per planet, the points shift along as time goes on
  const lines = useMemo(
    () =>
      IDS.map((id) => {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3))
        const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: P[id].c, transparent: true, opacity: 0.85 }))
        l.frustumCulled = false
        return l
      }),
    [],
  )
  const sunLine = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3), 3))
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#fde047', dashSize: 0.6, gapSize: 0.4 }))
    l.frustumCulled = false
    return l
  }, [])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }, dt) => {
    const c = clock.current
    c.t += dt * c.speed
    const t = c.t
    // keep everything near the origin: draw relative to the Sun (big numbers make lines jitter)
    const sz = t * FORWARD
    if (sun.current) sun.current.position.set(0, 0, 0)
    IDS.forEach((id, k) => {
      planetPos(id, t, v)
      balls.current[id]?.position.set(v.x, v.y, v.z - sz)
      const arr = (lines[k].geometry.attributes.position as THREE.BufferAttribute).array as Float32Array
      // the spiral: where the planet was over the last few orbits of Neptune-time
      const span = Math.min(t, P.neptune.T * 0.55)
      for (let i = 0; i < TRAIL; i++) {
        const ti = t - (span * i) / (TRAIL - 1)
        planetPos(id, ti, v)
        arr[i * 3] = v.x
        arr[i * 3 + 1] = v.y
        arr[i * 3 + 2] = v.z - sz
      }
      lines[k].geometry.attributes.position.needsUpdate = true
      lines[k].visible = trails
    })
    const sarr = (sunLine.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array
    sarr.set([0, 0, 0, 0, 0, -Math.min(t, P.neptune.T * 0.55) * FORWARD])
    sunLine.geometry.attributes.position.needsUpdate = true
    sunLine.computeLineDistances()
    sunLine.visible = trails
    camera.lookAt(0, 0, lookZ)
  })
  const tap = (id: Pid | 'sun') => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onTap(id)
  }
  return (
    <group ref={group}>
      <mesh ref={sun} onPointerDown={tap('sun')}>
        <sphereGeometry args={[0.9, 32, 24]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.5, 24, 16]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.25} />
      </mesh>
      <pointLight intensity={60} distance={60} />
      {lines.map((l, i) => (
        <primitive key={IDS[i]} object={l} />
      ))}
      <primitive object={sunLine} />
      {IDS.map((id) => (
        <mesh key={id} ref={(m: THREE.Mesh | null) => (balls.current[id] = m)} onPointerDown={tap(id)}>
          <sphereGeometry args={[Math.max(P[id].s * 0.8, 0.2), 24, 16]} />
          <meshStandardMaterial color={P[id].c} emissive={P[id].c} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  )
}

/** the Milky Way far away: a flat spiral of faint dots */
function MilkyWay() {
  const geo = useMemo(() => {
    const N = 4000
    const pos = new Float32Array(N * 3)
    const col = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const arm = i % 4
      const d = Math.pow(Math.random(), 0.6) * 120
      const a = d * 0.05 + (arm * Math.PI) / 2 + (Math.random() - 0.5) * 0.5
      pos.set([Math.cos(a) * d, (Math.random() - 0.5) * 4, Math.sin(a) * d], i * 3)
      const w = 1 - d / 130
      col.set([0.7 + w * 0.3, 0.7 + w * 0.2, 1], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [])
  return (
    <points geometry={geo} position={[-60, -70, -160]} rotation={[0.5, 0, 0.3]}>
      <pointsMaterial size={0.9} vertexColors transparent opacity={0.7} sizeAttenuation />
    </points>
  )
}

export function Galaxy({ stars, onBack, onSay }: { stars: number; onBack: () => void; onSay: Say }) {
  const L = useLayout()
  const c = L.compact
  const clock = useRef<Clock>({ t: 0, speed: 1 })
  const [fast, setFast] = useState(false)
  const [trails, setTrails] = useState(true)
  const [label, setLabel] = useState<string | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [view, setView] = useState({ yaw: -1.25, pitch: 0.3 })

  useEffect(() => {
    let alive = true
    void (async () => {
      await new Promise((r) => setTimeout(r, 500))
      await onSay(MISSION_LINES.galaxy.en, MISSION_LINES.galaxy.vi)
      if (alive) await onSay(MISSION_LINES.fast.en, MISSION_LINES.fast.vi)
      if (alive) await onSay(MISSION_LINES.spiral.en, MISSION_LINES.spiral.vi)
    })()
    return () => {
      alive = false
      stopSpeaking()
    }
  }, [onSay])

  const tap = (id: Pid | 'sun') => {
    playPop()
    const name = id === 'sun' ? 'SUN!' : PLANET_MAP[id].englishName + '!'
    setLabel(id === 'sun' ? 'SUN · Mặt Trời' : `${PLANET_MAP[id].englishName} · ${PLANET_MAP[id].vietnameseName}`)
    void speak(name)
  }
  // the camera circles a point a little behind the Sun, from the side by default; an upright
  // screen is narrow, so it looks closer to the Sun from further away
  const R = L.portrait ? 50 : 38
  const lookZ = L.portrait ? -4 : -12
  const cam: [number, number, number] = [Math.sin(view.yaw) * Math.cos(view.pitch) * R, Math.sin(view.pitch) * R, Math.cos(view.yaw) * Math.cos(view.pitch) * R + lookZ]

  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-black font-nunito text-white" data-testid="galaxy">
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY })}
        onPointerMove={(e) => {
          if (!drag.current) return
          const dx = e.clientX - drag.current.x
          const dy = e.clientY - drag.current.y
          drag.current = { x: e.clientX, y: e.clientY }
          setView((v) => ({ yaw: v.yaw - dx * 0.006, pitch: Math.max(-1.2, Math.min(1.2, v.pitch + dy * 0.006)) }))
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <Canvas dpr={[1, 1.5]} camera={{ fov: 50, position: cam }} gl={{ antialias: true, powerPreference: 'low-power' }}>
          <color attach="background" args={['#020617']} />
          <ambientLight intensity={0.4} />
          <CameraAt pos={cam} />
          <MilkyWay />
          <Ride clock={clock} trails={trails} onTap={tap} lookZ={lookZ} />
        </Canvas>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="pointer-events-auto">
          <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black ${c ? 'text-lg' : 'text-4xl'}`}>Galaxy ride 🌌</div>} />
        </div>
      </div>
      {label && (
        <div data-testid="galaxy-label" className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-2xl bg-slate-900/85 font-black shadow-xl ${c ? 'top-16 px-3 py-1 text-sm' : 'top-28 px-5 py-2 text-2xl'}`}>
          {label}
        </div>
      )}
      <div className={`pointer-events-none absolute left-3 max-w-md rounded-3xl bg-slate-900/80 shadow-xl ${c ? 'bottom-20 p-2 text-xs' : 'bottom-28 p-4 text-base'}`}>
        <b className="block text-amber-200">☀️ {MISSION_LINES.fast.en}</b>
        <span className="text-sky-100">Mặt Trời kéo cả gia đình hành tinh bay quanh dải Ngân Hà, 230 km mỗi giây. Một vòng mất 230 triệu năm! Vì thế mỗi hành tinh vẽ một đường xoắn ốc.</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-3 p-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        <button
          data-testid="galaxy-fast"
          onClick={() => {
            playPop()
            const f = !fast
            setFast(f)
            clock.current.speed = f ? 3 : 1
          }}
          className={`rounded-full border-2 font-black shadow-xl active:scale-95 ${fast ? 'border-amber-200 bg-amber-500 text-slate-900' : 'border-white/30 bg-slate-800/90'} ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}
        >
          ⏩ {fast ? 'FAST' : 'SLOW'}
        </button>
        <button
          data-testid="galaxy-trails"
          onClick={() => (playPop(), setTrails((t) => !t))}
          className={`rounded-full border-2 font-black shadow-xl active:scale-95 ${trails ? 'border-sky-200 bg-sky-500' : 'border-white/30 bg-slate-800/90'} ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}
        >
          〰️ SPIRALS
        </button>
      </div>
    </div>
  )
}

function CameraAt({ pos }: { pos: [number, number, number] }) {
  useFrame(({ camera }) => {
    camera.position.lerp(new THREE.Vector3(...pos), 0.2)
  })
  return null
}
