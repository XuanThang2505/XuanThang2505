/**
 * Planet name tags float over the 3D scene. When a tag slides under a panel, button or the dock,
 * or under another tag, it is hidden until it comes out again, so no name is ever half covered.
 * Where two tags overlap, the more important one stays (the Sun first, then planets from the Sun).
 */

/** tag element → priority (smaller = more important) */
const tags = new Map<HTMLElement, number>()
let timer = 0

/** Use as a ref callback: `ref={guardLabel(3)}`. */
export function guardLabel(priority: number) {
  return (el: HTMLElement | null) => {
    if (el) {
      tags.set(el, priority)
      el.dataset.labelGuard = 'on'
      if (!timer) timer = window.setInterval(check, 250)
    } else {
      for (const k of tags.keys()) if (!k.isConnected) tags.delete(k)
      if (!tags.size && timer) {
        window.clearInterval(timer)
        timer = 0
      }
    }
  }
}

function ownerOf(node: Element): HTMLElement | undefined {
  for (const t of tags.keys()) if (t.contains(node)) return t
  return undefined
}

function check() {
  const all = [...tags.entries()].filter(([el]) => el.isConnected).sort((a, b) => a[1] - b[1])
  // every tag takes part in the hit test again; hidden ones are skipped by elementFromPoint
  for (const [el] of all) el.style.pointerEvents = ''
  const hidden = new Set<HTMLElement>()
  for (const [el, prio] of all) {
    if (hidden.has(el)) continue
    const r = el.getBoundingClientRect()
    if (!r.width) continue
    let blocked = false
    for (const fx of [0.15, 0.5, 0.85]) {
      const top = document.elementFromPoint(r.left + r.width * fx, r.top + r.height / 2)
      if (!top || el.contains(top) || top.tagName === 'CANVAS') continue
      const other = ownerOf(top)
      if (other && (tags.get(other) ?? 0) > prio) {
        // a less important tag lies on top of this one: that one gives way
        hidden.add(other)
        other.style.pointerEvents = 'none'
        continue
      }
      // a wrapper around the tags of the 3D scene does not count as covering it
      if (top.contains(el)) continue
      blocked = true
      break
    }
    if (blocked) {
      hidden.add(el)
      el.style.pointerEvents = 'none'
    }
  }
  for (const [el] of all) {
    const h = hidden.has(el)
    el.style.opacity = h ? '0' : '1'
    el.dataset.labelHidden = h ? 'yes' : 'no'
  }
}
