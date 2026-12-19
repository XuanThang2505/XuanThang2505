/**
 * INSIDE THE EARTH: a globe with one corner cut away, so the layers show: crust, mantle, outer core
 * and the glowing inner core (sizes to scale, the crust drawn thicker so it can be seen).
 * Tap a layer: its name and one sentence. A red pin marks Vietnam.
 * SKY: fly up through the sky layers – clouds, airplanes, balloons, shooting stars, the start of
 * space at 100 km and the space station at 400 km.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { EARTH_LAYERS, MISSION_LINES, SKY_LAYERS } from '../data/missionsData'
import { TopBar, type Say } from '../games/ui'
import { playPop } from '../utils/soundEffects'
import { stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

const R = 3
// keep everything except the corner where x, y and z are all positive
const BASE = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]
/** clipping planes live in world space: they follow the globe as it turns (updated every frame) */
const CUT = BASE.map((p) => p.clone())

/** position on the globe for a latitude / longitude (matches three's sphere texture mapping) */
function onGlobe(lat: number, lon: number, r: number) {
  const u = (lon + 180) / 360
  const v = (90 - lat) / 180
  return new THREE.Vector3(-r * Math.cos(u * 2 * Math.PI) * Math.sin(v * Math.PI), r * Math.cos(v * Math.PI), r * Math.sin(u * 2 * Math.PI) * Math.sin(v * Math.PI))
}

function Globe({ onLayer, spin }: { onLayer: (i: number) => void; spin: boolean }) {
  const tex = useLoader(THREE.TextureLoader, './textures/md/earth_atmos_2048.jpg')
  tex.colorSpace = THREE.SRGBColorSpace
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (!g.current) return
    if (spin) g.current.rotation.y += dt * 0.12
    g.current.updateMatrixWorld()
    BASE.forEach((p, i) => CUT[i].copy(p).applyMatrix4(g.current!.matrixWorld))
  })
  const vn = useMemo(() => onGlobe(16, 108, R), [])
  const vnDir = useMemo(() => vn.clone().normalize(), [vn])
  const pinQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vnDir), [vnDir])
  const tap = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onLayer(i)
  }
  // the three flat faces of the cut, one quarter ring per layer on each face
  const faces: { rot: [number, number, number] }[] = [
    { rot: [0, -Math.PI / 2, 0] }, // x = 0 face (y-z quarter)
    { rot: [Math.PI / 2, 0, 0] }, // y = 0 face (x-z quarter)
    { rot: [0, 0, 0] }, // z = 0 face (x-y quarter)
  ]
  return (
    <group ref={g} rotation={[0.35, -0.6, 0]}>
      {/* the surface (crust) with the cut */}
      <mesh onPointerDown={tap(0)}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshStandardMaterial map={tex} clippingPlanes={CUT} clipIntersection side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {/* the inside shells (seen only through the cut) */}
      {EARTH_LAYERS.slice(1).map((l, k) => (
        <mesh key={l.id}>
          <sphereGeometry args={[R * l.r, 48, 32]} />
          <meshStandardMaterial color={l.color} emissive={l.color} emissiveIntensity={k >= 1 ? 0.6 : 0.25} clippingPlanes={CUT} clipIntersection side={THREE.BackSide} />
        </mesh>
      ))}
      {/* coloured quarter rings on the cut faces */}
      {faces.map((f, fi) => (
        <group key={fi} rotation={f.rot}>
          {EARTH_LAYERS.map((l, i) => {
            const outer = R * l.r
            const inner = i < EARTH_LAYERS.length - 1 ? R * EARTH_LAYERS[i + 1].r : 0
            return (
              <mesh key={l.id} onPointerDown={tap(i)} position={[0, 0, 0.001 * (fi + 1)]}>
                <ringGeometry args={[inner, outer, 48, 1, 0, Math.PI / 2]} />
                <meshStandardMaterial color={l.color} emissive={l.color} emissiveIntensity={i >= 2 ? 0.7 : 0.2} side={THREE.DoubleSide} />
              </mesh>
            )
          })}
        </group>
      ))}
      {/* Vietnam */}
      <group position={vn} quaternion={pinQuat}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.44, 8]} />
          <meshBasicMaterial color="#e5e7eb" />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>
    </group>
  )
}

export function InsideEarth({ stars, onBack, onSay }: { stars: number; onBack: () => void; onSay: Say }) {
  const L = useLayout()
  const c = L.compact
  const [tab, setTab] = useState<'inside' | 'sky'>('inside')
  const [layer, setLayer] = useState<number | null>(null)
  const [sky, setSky] = useState<number | null>(null)

  useEffect(() => {
    const t = setTimeout(() => void onSay(MISSION_LINES.inside.en, MISSION_LINES.inside.vi), 400)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [onSay])

  const pickLayer = (i: number) => {
    playPop()
    setLayer(i)
    const l = EARTH_LAYERS[i]
    void (async () => {
      await onSay(l.name.en, l.name.vi)
      await onSay(l.fact.en, l.fact.vi)
    })()
  }
  const pickSky = (i: number) => {
    playPop()
    setSky(i)
    void onSay(SKY_LAYERS[i].name.en, SKY_LAYERS[i].name.vi)
  }
  const tabBtn = (id: 'inside' | 'sky', label: string) => (
    <button
      data-testid={`earth-tab-${id}`}
      onClick={() => {
        playPop()
        setTab(id)
        if (id === 'sky') void onSay(MISSION_LINES.sky.en, MISSION_LINES.sky.vi)
      }}
      className={`rounded-full font-black shadow ${tab === id ? 'bg-amber-400 text-slate-900' : 'bg-slate-800/90 text-white'} ${c ? 'px-3 py-1.5 text-sm' : 'px-5 py-2 text-lg'}`}
    >
      {label}
    </button>
  )

  return (
    <div className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#1e293b_0%,#020617_75%)] font-nunito text-white" data-testid="inside-earth">
      <TopBar onBack={onBack} stars={stars} middle={<div className="flex gap-2">{tabBtn('inside', '🌋 INSIDE')}{tabBtn('sky', '☁️ SKY')}</div>} />
      {tab === 'inside' ? (
        <div className={`relative flex flex-1 ${L.portrait ? 'flex-col' : 'flex-row'}`}>
          <div className="relative flex-1">
            <Canvas dpr={[1, 1.5]} camera={{ fov: 40, position: [6.5, 5.2, 9.5] }} gl={{ antialias: true, localClippingEnabled: true, powerPreference: 'low-power' }} onCreated={({ gl, camera }) => ((gl.localClippingEnabled = true), camera.lookAt(0, 0, 0))}>
              <ambientLight intensity={0.6} />
              <directionalLight position={[8, 6, 10]} intensity={2} />
              <Suspense fallback={null}>
                <Globe onLayer={pickLayer} spin={layer === null} />
              </Suspense>
            </Canvas>
          </div>
          <div className={`flex flex-col justify-center gap-2 p-3 ${L.portrait ? '' : 'w-[34%]'}`}>
            {EARTH_LAYERS.map((l, i) => (
              <button key={l.id} data-testid={`layer-${l.id}`} onClick={() => pickLayer(i)} className={`flex items-center gap-3 rounded-2xl text-left shadow-lg active:scale-[0.98] ${layer === i ? 'bg-white/20 ring-2 ring-amber-300' : 'bg-slate-900/80'} ${c ? 'p-2' : 'p-3'}`}>
                <span className="h-8 w-8 shrink-0 rounded-full" style={{ background: l.color, boxShadow: `0 0 14px ${l.color}` }} />
                <span>
                  <b className={`block font-black ${c ? 'text-sm' : 'text-xl'}`}>{l.name.en.replace('!', '')}</b>
                  <small className={`block font-semibold text-sky-200 ${c ? 'text-[10px]' : 'text-sm'}`}>{layer === i ? l.fact.vi : l.name.vi}</small>
                </span>
              </button>
            ))}
            <div className={`font-semibold text-slate-300 ${c ? 'text-[10px]' : 'text-sm'}`}>📍 Ghim đỏ là Việt Nam. Chạm vào một lớp để nghe tên; Trái Đất đứng yên để con xem kỹ.</div>
          </div>
        </div>
      ) : (
        <SkyLayers compact={c} picked={sky} onPick={pickSky} />
      )}
    </div>
  )
}

/** the sky from the ground (bottom) to the space station (top); the height scale is stretched low down */
function SkyLayers({ compact, picked, onPick }: { compact: boolean; picked: number | null; onPick: (i: number) => void }) {
  const pos = (km: number) => Math.sqrt(km / 400) // 0 = ground, 1 = space station
  return (
    <div className="relative flex-1 overflow-hidden" data-testid="sky-layers">
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, #7dd3fc 0%, #2563eb 32%, #1e1b4b 52%, #020617 70%)' }} />
      <div className="absolute inset-x-0 bottom-0 h-[6%] bg-gradient-to-t from-emerald-800 to-emerald-600" />
      {/* the start of space */}
      <div className="absolute inset-x-0 border-t-2 border-dashed border-amber-300/80" style={{ bottom: `${6 + pos(100) * 86}%` }}>
        <span className={`absolute left-3 -top-7 font-black text-amber-200 ${compact ? 'text-xs' : 'text-base'}`}>✨ 100 km · Vũ trụ bắt đầu</span>
      </div>
      {SKY_LAYERS.map((s, i) => (
        <button
          key={s.id}
          data-testid={`sky-layer-${s.id}`}
          onClick={() => onPick(i)}
          className={`absolute flex items-center gap-2 rounded-full shadow-xl active:scale-95 ${picked === i ? 'bg-amber-400 text-slate-900' : 'bg-slate-900/80'} ${compact ? 'px-2 py-1 text-xs' : 'px-4 py-2 text-lg'}`}
          style={{ bottom: `calc(${6 + pos(s.km) * 86}% - ${compact ? 16 : 24}px)`, left: `${30 + (i % 2) * 34}%` }}
        >
          <span className={compact ? 'text-2xl' : 'text-4xl'}>{s.icon}</span>
          <span className="text-left">
            <b className="block font-black">{s.km} km</b>
            <small className={`block font-semibold ${picked === i ? '' : 'text-sky-200'}`}>{picked === i ? s.name.vi : s.name.en}</small>
          </span>
        </button>
      ))}
      <span className={`absolute bottom-[1%] left-3 font-black text-white ${compact ? 'text-xs' : 'text-base'}`}>🏠 0 km · Mặt đất</span>
    </div>
  )
}
