/**
 * Home screen lines, "WHY?" questions (Cosmo answers a child's questions about each world)
 * and the numbers for "VS" (put two planets side by side).
 */
import type { PlanetId } from './planetsData'

export type L = { en: string; vi: string }

export const HOME_LINES = {
  where: { en: 'Where shall we go?', vi: 'Mình đi đâu nhỉ?' },
  play: { en: "Let's play!", vi: 'Cùng chơi nào!' },
  me: { en: 'This is me!', vi: 'Đây là con!' },
  ocean: { en: "Splash's ocean!", vi: 'Đại dương của Splash!' },
  planets: { en: 'Planet games!', vi: 'Trò chơi hành tinh!' },
}

export const WHY: Partial<Record<PlanetId | 'moon', { q: L; a: L }[]>> = {
  sun: [
    { q: { en: 'Why is the Sun so hot?', vi: 'Vì sao Mặt Trời nóng thế?' }, a: { en: 'The Sun is a giant ball of glowing hot gas.', vi: 'Mặt Trời là một quả cầu khí khổng lồ, nóng rực và phát sáng.' } },
    { q: { en: 'Can we visit the Sun?', vi: 'Mình có bay tới Mặt Trời được không?' }, a: { en: 'No, it is much too hot! We look at it from far away.', vi: 'Không được, nóng quá! Mình chỉ ngắm từ thật xa thôi.' } },
  ],
  mercury: [
    { q: { en: 'Why is Mercury so fast?', vi: 'Vì sao Sao Thủy chạy nhanh thế?' }, a: { en: 'It is closest to the Sun, so it races around it.', vi: 'Sao Thủy ở gần Mặt Trời nhất nên chạy vòng quanh thật nhanh.' } },
    { q: { en: 'Is Mercury hot or cold?', vi: 'Sao Thủy nóng hay lạnh?' }, a: { en: 'Hot in the day, and freezing at night!', vi: 'Ban ngày rất nóng, ban đêm lại lạnh cóng!' } },
  ],
  venus: [
    { q: { en: 'Why is Venus so bright?', vi: 'Vì sao Sao Kim sáng thế?' }, a: { en: 'Its thick white clouds shine in the sunlight.', vi: 'Những đám mây trắng dày của nó phản chiếu ánh nắng.' } },
    { q: { en: 'Can we breathe on Venus?', vi: 'Mình thở được trên Sao Kim không?' }, a: { en: 'No! Its air is thick and very, very hot.', vi: 'Không! Không khí ở đó rất dày và nóng khủng khiếp.' } },
  ],
  earth: [
    { q: { en: 'Why is Earth blue?', vi: 'Vì sao Trái Đất màu xanh?' }, a: { en: 'Earth has lots of water. Oceans are blue!', vi: 'Trái Đất có rất nhiều nước. Biển màu xanh mà!' } },
    { q: { en: 'Why do we have day and night?', vi: 'Vì sao có ngày và đêm?' }, a: { en: 'Earth spins around, like a spinning top.', vi: 'Trái Đất tự xoay vòng, giống như con quay.' } },
  ],
  moon: [
    { q: { en: 'Why does the Moon change shape?', vi: 'Vì sao Mặt Trăng đổi hình?' }, a: { en: 'The Sun lights up a different part of the Moon each night.', vi: 'Mỗi đêm Mặt Trời chiếu sáng một phần khác của Mặt Trăng.' } },
    { q: { en: 'Who walked on the Moon?', vi: 'Ai đã đi trên Mặt Trăng?' }, a: { en: 'Astronauts! The first ones landed in 1969.', vi: 'Các phi hành gia! Những người đầu tiên đáp xuống năm 1969.' } },
  ],
  mars: [
    { q: { en: 'Why is Mars red?', vi: 'Vì sao Sao Hỏa màu đỏ?' }, a: { en: 'Mars is covered in red, rusty dust.', vi: 'Sao Hỏa phủ đầy bụi đỏ như gỉ sắt.' } },
    { q: { en: 'Who lives on Mars?', vi: 'Ai sống trên Sao Hỏa?' }, a: { en: 'No people yet. But robot rovers drive there!', vi: 'Chưa có người nào. Nhưng có xe robot đang chạy ở đó!' } },
  ],
  jupiter: [
    { q: { en: 'How big is Jupiter?', vi: 'Sao Mộc to cỡ nào?' }, a: { en: 'Super big! More than a thousand Earths could fit inside.', vi: 'To khổng lồ! Hơn một nghìn Trái Đất mới lấp đầy được.' } },
    { q: { en: 'What is the red spot?', vi: 'Vết đỏ là gì?' }, a: { en: 'It is a giant storm, bigger than Earth!', vi: 'Đó là một cơn bão khổng lồ, to hơn cả Trái Đất!' } },
  ],
  saturn: [
    { q: { en: "What are Saturn's rings?", vi: 'Vành đai Sao Thổ là gì?' }, a: { en: 'Lots and lots of ice and rocks, going round and round.', vi: 'Rất nhiều băng và đá, cứ quay vòng vòng.' } },
    { q: { en: 'Could Saturn float?', vi: 'Sao Thổ có nổi được không?' }, a: { en: 'Saturn is so light, it could float in a giant bathtub!', vi: 'Sao Thổ nhẹ lắm, nó có thể nổi trong một bồn tắm khổng lồ!' } },
  ],
  uranus: [
    { q: { en: 'Why does Uranus roll?', vi: 'Vì sao Sao Thiên Vương lăn?' }, a: { en: 'It is tipped over on its side, so it rolls like a ball.', vi: 'Nó bị nghiêng nằm ngang nên lăn như quả bóng.' } },
    { q: { en: 'Why is Uranus blue-green?', vi: 'Vì sao Sao Thiên Vương xanh lục?' }, a: { en: 'A gas called methane makes it look blue-green.', vi: 'Một loại khí tên là mê-tan làm nó có màu xanh lục.' } },
  ],
  neptune: [
    { q: { en: 'Is Neptune windy?', vi: 'Sao Hải Vương có gió không?' }, a: { en: 'Yes! Neptune has the fastest winds of all the planets.', vi: 'Có! Sao Hải Vương có gió mạnh nhất trong các hành tinh.' } },
    { q: { en: 'Why is Neptune so cold?', vi: 'Vì sao Sao Hải Vương lạnh thế?' }, a: { en: 'It is very, very far from the Sun.', vi: 'Vì nó ở rất, rất xa Mặt Trời.' } },
  ],
}

export const WHY_LINES = {
  ask: { en: 'Ask me a question!', vi: 'Hỏi Cosmo một câu nhé!' },
}

/** VS numbers. size: diameter (Earth = 1) · temp: average °C · far: distance from the Sun (Earth = 1) · moons */
export const VS_DATA: Record<Exclude<PlanetId, 'sun'>, { size: number; temp: number; far: number; moons: number }> = {
  mercury: { size: 0.38, temp: 167, far: 0.39, moons: 0 },
  venus: { size: 0.95, temp: 464, far: 0.72, moons: 0 },
  earth: { size: 1, temp: 15, far: 1, moons: 1 },
  mars: { size: 0.53, temp: -65, far: 1.52, moons: 2 },
  jupiter: { size: 11.2, temp: -110, far: 5.2, moons: 95 },
  saturn: { size: 9.45, temp: -140, far: 9.58, moons: 274 },
  uranus: { size: 4.0, temp: -195, far: 19.2, moons: 28 },
  neptune: { size: 3.88, temp: -200, far: 30.1, moons: 16 },
}

export const VS_LINES = {
  pick: { en: 'Pick two planets!', vi: 'Chọn hai hành tinh nhé!' },
  bigger: { en: 'Bigger!', vi: 'To hơn!' },
  hotter: { en: 'Hotter!', vi: 'Nóng hơn!' },
  farther: { en: 'Farther!', vi: 'Xa hơn!' },
  moons: { en: 'More moons!', vi: 'Nhiều mặt trăng hơn!' },
  same: { en: 'The same!', vi: 'Bằng nhau!' },
}

export function homeTexts(): { en: string[]; vi: string[] } {
  const en: string[] = []
  const vi: string[] = []
  const add = (l: L) => (en.push(l.en), vi.push(l.vi))
  ;[HOME_LINES, WHY_LINES, VS_LINES].forEach((g) => Object.values(g).forEach(add))
  Object.values(WHY).forEach((list) => list?.forEach((x) => (add(x.q), add(x.a))))
  return { en, vi }
}
