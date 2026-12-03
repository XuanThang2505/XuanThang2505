/**
 * Everything the four Solar System games say: short English for the child, Vietnamese subtitle.
 * Each line has a recorded clip in public/audio/en/ (see scripts/phrases.ts and scripts/make_voice.py --only-new).
 */
export const HOME_LINES = {
  pick: { en: "Let's play! Pick a game.", vi: 'Mình chơi nhé! Chọn một trò.' },
  find: {
    name: { en: 'Find it!', vi: 'Tìm hành tinh' },
    ask: (planet: string) => ({ en: `Find ${planet}!`, vi: `Con tìm ${planet} nhé!` }),
    yes: [
      { en: 'Yes! Well done!', vi: 'Đúng rồi! Giỏi quá!' },
      { en: 'You found it!', vi: 'Con tìm ra rồi!' },
      { en: 'Super!', vi: 'Tuyệt vời!' },
    ],
    no: (tapped: string, planet: string) => ({ en: `That's ${tapped}. Find ${planet}!`, vi: `Đó là ${tapped}. Tìm ${planet} nhé!` }),
    done: { en: 'You found them all!', vi: 'Con tìm được hết rồi!' },
  },
  build: { name: { en: 'Build the Solar System', vi: 'Xếp hệ Mặt Trời' } },
  speed: {
    name: { en: 'Fast and slow', vi: 'Nhanh và chậm' },
    start: { en: 'Slide to make the planets go fast!', vi: 'Kéo nút để các hành tinh quay nhanh!' },
    slow: { en: 'Slow, like a turtle.', vi: 'Chậm như con rùa.' },
    fast: { en: 'Fast, like a rabbit!', vi: 'Nhanh như con thỏ!' },
    mercury: { en: 'Mercury is the fastest! It is closest to the Sun.', vi: 'Sao Thủy nhanh nhất! Nó ở gần Mặt Trời nhất.' },
    neptune: { en: 'Neptune is the slowest. It is far, far away.', vi: 'Sao Hải Vương chậm nhất. Nó ở rất xa.' },
  },
  dayNight: {
    name: { en: 'Day and night', vi: 'Ngày và đêm' },
    start: { en: 'Spin the Earth!', vi: 'Con xoay Trái Đất nhé!' },
    night: { en: 'Good night!', vi: 'Chúc ngủ ngon! Nhà mình quay vào chỗ tối.' },
    day: { en: 'Good morning!', vi: 'Chào buổi sáng! Mặt Trời chiếu vào nhà mình.' },
    why: { en: 'The Earth spins. When we face the Sun, it is day.', vi: 'Trái Đất quay. Phía nhìn về Mặt Trời là ban ngày.' },
  },
} as const

/** Every English line above, for scripts/phrases.ts (pre-recorded clips). */
export function homeGameTexts(planets: readonly string[]): string[] {
  const out: string[] = [HOME_LINES.pick.en]
  const walk = (v: unknown) => {
    if (typeof v !== 'object' || v === null) return
    if ('en' in v && typeof (v as { en: unknown }).en === 'string') out.push((v as { en: string }).en)
    else Object.values(v).forEach(walk)
  }
  walk(HOME_LINES)
  for (const p of planets) {
    out.push(HOME_LINES.find.ask(p).en)
    for (const q of planets) if (q !== p) out.push(HOME_LINES.find.no(q, p).en)
  }
  return out
}
