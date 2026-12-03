/**
 * Frame-rate probe for grown-ups: open the app with `?fps=1` and a small box in the corner shows
 * frames per second, the slowest frame, draw calls and how many textures/geometries are on the GPU.
 * Read it on the real iPad to compare before/after a change. Nothing is drawn without `?fps=1`.
 */
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'

export const FPS_PROBE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fps')

export interface FpsSample {
  fps: number
  worstMs: number
  calls: number
  textures: number
  geometries: number
}

declare global {
  interface Window {
    /** last one-second sample, read by the Playwright tests */
    __atlasFps?: FpsSample
  }
}

export function FpsProbe() {
  const gl = useThree((s) => s.gl)
  const box = useRef<HTMLDivElement | null>(null)
  const win = useRef({ start: 0, frames: 0, last: 0, worst: 0 })

  useEffect(() => {
    const el = document.createElement('div')
    el.setAttribute('data-testid', 'fps-probe')
    el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;border-radius:8px;background:rgba(0,0,0,.7);color:#7CFC00;font:600 12px/1.3 ui-monospace,monospace;pointer-events:none;white-space:pre'
    el.textContent = 'fps …'
    document.body.appendChild(el)
    box.current = el
    // count every pass of a frame (bloom, tone mapping…), not only the last one
    gl.info.autoReset = false
    return () => {
      gl.info.autoReset = true
      el.remove()
    }
  }, [gl])

  useFrame(() => {
    // useFrame runs before the frame is drawn: what info holds now is the whole previous frame
    const calls = gl.info.render.calls
    gl.info.reset()
    const t = performance.now()
    const w = win.current
    if (w.last) w.worst = Math.max(w.worst, t - w.last)
    w.last = t
    if (!w.start) w.start = t
    w.frames++
    if (t - w.start < 1000) return
    const s: FpsSample = {
      fps: Math.round((w.frames * 1000) / (t - w.start)),
      worstMs: Math.round(w.worst),
      calls,
      textures: gl.info.memory.textures,
      geometries: gl.info.memory.geometries,
    }
    window.__atlasFps = s
    if (box.current) box.current.textContent = `${s.fps} fps · worst ${s.worstMs} ms\n${s.calls} draws · ${s.textures} tex · ${s.geometries} geo`
    win.current = { start: t, frames: 0, last: t, worst: 0 }
  })
  return null
}
