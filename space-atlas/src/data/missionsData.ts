/**
 * MISSIONS on the Solar System screen: blast off from Vietnam, pilot a spaceship to a planet,
 * land softly on the Moon, ride with the Sun around the Milky Way, look inside the Earth and up
 * through its sky.
 * Numbers are real (rounded for children); every English line has a recorded clip.
 */
export type L = { en: string; vi: string }

export type MissionId = 'launch' | 'pilot' | 'moon' | 'galaxy' | 'inside'

export const MISSION_CARDS: { id: MissionId; icon: string; name: L; age: string }[] = [
  { id: 'launch', icon: '🛫', name: { en: 'Blast off!', vi: 'Phóng tên lửa' }, age: '3+' },
  { id: 'pilot', icon: '🚀', name: { en: 'Fly my ship!', vi: 'Lái tàu tới hành tinh' }, age: '4+' },
  { id: 'moon', icon: '🌙', name: { en: 'Land on the Moon!', vi: 'Đáp xuống Mặt Trăng' }, age: '4+' },
  { id: 'galaxy', icon: '🌌', name: { en: 'Galaxy ride!', vi: 'Bay trong Ngân Hà' }, age: '4+' },
  { id: 'inside', icon: '🌍', name: { en: 'Inside the Earth!', vi: 'Bên trong Trái Đất' }, age: '4+' },
]

export const MISSION_LINES = {
  pick: { en: 'Pick a mission!', vi: 'Chọn một nhiệm vụ nhé!' },
  // launch
  pad: { en: 'Press the red button to launch!', vi: 'Bấm nút đỏ để phóng tên lửa!' },
  ten: { en: 'Ten!', vi: 'Mười!' },
  blast: { en: 'Blast off!', vi: 'Phóng!' },
  boost: { en: 'Hold BOOST to go faster!', vi: 'Giữ nút BOOST để bay nhanh hơn!' },
  clouds: { en: 'We are above the clouds!', vi: 'Mình bay qua mây rồi!' },
  plane: { en: 'Bye bye, airplane!', vi: 'Tạm biệt máy bay!' },
  stage: { en: 'The big booster falls away!', vi: 'Tầng đẩy lớn tách ra rơi xuống!' },
  space: { en: 'This is space! It starts one hundred kilometers up.', vi: 'Đây là vũ trụ! Vũ trụ bắt đầu ở độ cao một trăm ki-lô-mét.' },
  curve: { en: 'Look! The Earth is round!', vi: 'Nhìn kìa! Trái Đất tròn đấy!' },
  orbit: { en: 'We are in orbit, next to the space station!', vi: 'Mình đã bay vòng quanh Trái Đất, cạnh trạm vũ trụ!' },
  vietnam: { en: 'There is Vietnam, our home!', vi: 'Kia là Việt Nam, nhà của mình!' },
  // pilot
  where: { en: 'Where shall we fly?', vi: 'Mình bay đi đâu nhỉ?' },
  holdGo: { en: 'Hold GO to fly!', vi: 'Giữ nút GO để bay!' },
  warp: { en: 'Warp speed!', vi: 'Siêu tốc!' },
  halfway: { en: 'Halfway there!', vi: 'Được nửa đường rồi!' },
  rocks: { en: 'Watch out, the asteroid belt!', vi: 'Cẩn thận, vành đai tiểu hành tinh!' },
  arrived: { en: 'We are here!', vi: 'Mình tới nơi rồi!' },
  // galaxy
  galaxy: { en: 'The Sun takes all its planets on a trip around the Milky Way!', vi: 'Mặt Trời kéo cả gia đình hành tinh bay vòng quanh dải Ngân Hà!' },
  fast: { en: 'Two hundred thirty kilometers every second!', vi: 'Hai trăm ba mươi ki-lô-mét mỗi giây!' },
  spiral: { en: 'Each planet draws a spiral!', vi: 'Mỗi hành tinh vẽ một đường xoắn ốc!' },
  // inside
  inside: { en: 'Let us look inside the Earth!', vi: 'Cùng xem bên trong Trái Đất nhé!' },
  sky: { en: 'Now let us fly up through the sky!', vi: 'Giờ cùng bay lên qua các tầng trời nhé!' },
}

export type TripId = 'moon' | 'venus' | 'mars' | 'mercury' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'
/**
 * Destinations of the pilot mission, nearest first: real distance from Earth at its closest, how
 * long a car (100 km/h, never stopping) and a real spacecraft took (Mariner 10 to Mercury,
 * Voyager 2 to Uranus and Neptune, Juno to Jupiter, Cassini to Saturn).
 */
export const TRIPS: { id: TripId; name: L; km: number; kmLabel: L; car: L; ship: L; color: string; size: number; rocks?: boolean }[] = [
  { id: 'moon', name: { en: 'The Moon!', vi: 'Mặt Trăng' }, km: 384_400, kmLabel: { en: '384 thousand km', vi: '384 nghìn km' }, car: { en: 'about 160 days', vi: 'khoảng 160 ngày' }, ship: { en: '3 days', vi: '3 ngày' }, color: '#e7e5e4', size: 1 },
  { id: 'venus', name: { en: 'Venus!', vi: 'Sao Kim' }, km: 38_000_000, kmLabel: { en: '38 million km', vi: '38 triệu km' }, car: { en: 'about 43 years', vi: 'khoảng 43 năm' }, ship: { en: '4 months', vi: '4 tháng' }, color: '#fcd34d', size: 1.6 },
  { id: 'mars', name: { en: 'Mars!', vi: 'Sao Hỏa' }, km: 55_000_000, kmLabel: { en: '55 million km', vi: '55 triệu km' }, car: { en: 'about 63 years', vi: 'khoảng 63 năm' }, ship: { en: '7 months', vi: '7 tháng' }, color: '#f97316', size: 1.3 },
  { id: 'mercury', name: { en: 'Mercury!', vi: 'Sao Thủy' }, km: 77_000_000, kmLabel: { en: '77 million km', vi: '77 triệu km' }, car: { en: 'about 88 years', vi: 'khoảng 88 năm' }, ship: { en: '5 months', vi: '5 tháng' }, color: '#a8a29e', size: 1 },
  { id: 'jupiter', name: { en: 'Jupiter!', vi: 'Sao Mộc' }, km: 588_000_000, kmLabel: { en: '588 million km', vi: '588 triệu km' }, car: { en: 'about 670 years', vi: 'khoảng 670 năm' }, ship: { en: '5 years', vi: '5 năm' }, color: '#d6a46b', size: 3.4, rocks: true },
  { id: 'saturn', name: { en: 'Saturn!', vi: 'Sao Thổ' }, km: 1_200_000_000, kmLabel: { en: '1.2 billion km', vi: '1,2 tỉ km' }, car: { en: 'about 1,400 years', vi: 'khoảng 1.400 năm' }, ship: { en: '7 years', vi: '7 năm' }, color: '#eab308', size: 3, rocks: true },
  { id: 'uranus', name: { en: 'Uranus!', vi: 'Sao Thiên Vương' }, km: 2_600_000_000, kmLabel: { en: '2.6 billion km', vi: '2,6 tỉ km' }, car: { en: 'about 3,000 years', vi: 'khoảng 3.000 năm' }, ship: { en: '8 and a half years', vi: '8 năm rưỡi' }, color: '#67e8f9', size: 2.5, rocks: true },
  { id: 'neptune', name: { en: 'Neptune!', vi: 'Sao Hải Vương' }, km: 4_300_000_000, kmLabel: { en: '4.3 billion km', vi: '4,3 tỉ km' }, car: { en: 'about 4,900 years', vi: 'khoảng 4.900 năm' }, ship: { en: '12 years', vi: '12 năm' }, color: '#3b82f6', size: 2.4, rocks: true },
]
export const TRIP_LINES = {
  car: { en: 'By car, it would take', vi: 'Đi ô tô thì mất' },
  ship: { en: 'A real spaceship takes', vi: 'Tàu vũ trụ thật mất' },
}

/** Altitude milestones of the launch (km), with what the child sees. */
export const LAUNCH_STEPS: { km: number; icon: string; line: keyof typeof MISSION_LINES; label: L }[] = [
  { km: 2, icon: '☁️', line: 'clouds', label: { en: 'Clouds', vi: 'Mây' } },
  { km: 11, icon: '✈️', line: 'plane', label: { en: 'Airplanes', vi: 'Máy bay' } },
  { km: 65, icon: '🔩', line: 'stage', label: { en: 'Booster falls', vi: 'Tách tầng' } },
  { km: 100, icon: '✨', line: 'space', label: { en: 'Space!', vi: 'Vũ trụ!' } },
  { km: 180, icon: '🌏', line: 'curve', label: { en: 'Round Earth', vi: 'Trái Đất tròn' } },
  { km: 400, icon: '🛰️', line: 'orbit', label: { en: 'Space station', vi: 'Trạm vũ trụ' } },
]

/** The Earth from the outside in (km thick), and the layers of the sky (km up). */
export const EARTH_LAYERS: { id: string; name: L; fact: L; color: string; r: number }[] = [
  { id: 'crust', name: { en: 'Crust!', vi: 'Vỏ Trái Đất' }, fact: { en: 'We live on the crust. It is thin, like the skin of an apple.', vi: 'Mình sống trên lớp vỏ. Nó mỏng như vỏ quả táo.' }, color: '#a16207', r: 1 },
  { id: 'mantle', name: { en: 'Mantle!', vi: 'Lớp phủ' }, fact: { en: 'The mantle is hot rock that moves very, very slowly.', vi: 'Lớp phủ là đá nóng, chảy rất rất chậm.' }, color: '#ea580c', r: 0.96 },
  { id: 'outer', name: { en: 'Outer core!', vi: 'Lõi ngoài' }, fact: { en: 'The outer core is hot, liquid metal.', vi: 'Lõi ngoài là kim loại nóng chảy lỏng.' }, color: '#f59e0b', r: 0.55 },
  { id: 'inner', name: { en: 'Inner core!', vi: 'Lõi trong' }, fact: { en: 'The inner core is as hot as the surface of the Sun!', vi: 'Lõi trong nóng như bề mặt Mặt Trời!' }, color: '#fde68a', r: 0.19 },
]
export const SKY_LAYERS: { id: string; km: number; icon: string; name: L }[] = [
  { id: 'clouds', km: 10, icon: '☁️', name: { en: 'Clouds live here.', vi: 'Mây ở đây.' } },
  { id: 'plane', km: 12, icon: '✈️', name: { en: 'Airplanes fly here.', vi: 'Máy bay bay ở đây.' } },
  { id: 'balloon', km: 35, icon: '🎈', name: { en: 'Weather balloons float here.', vi: 'Bóng thám không bay ở đây.' } },
  { id: 'meteor', km: 80, icon: '🌠', name: { en: 'Shooting stars burn up here.', vi: 'Sao băng cháy ở đây.' } },
  { id: 'space', km: 100, icon: '✨', name: { en: 'Space starts here!', vi: 'Vũ trụ bắt đầu từ đây!' } },
  { id: 'station', km: 400, icon: '🛰️', name: { en: 'The space station flies here.', vi: 'Trạm vũ trụ bay ở đây.' } },
]

/** LAND ON THE MOON: hold THRUST to slow the rocket down and touch the pad gently. */
export const MOON_LINES = {
  intro: { en: "Let's land on the Moon!", vi: 'Cùng đáp xuống Mặt Trăng nhé!' },
  hold: { en: 'Hold THRUST to slow down!', vi: 'Giữ nút THRUST để tên lửa chậm lại!' },
  slow: { en: 'Slow down! Slow down!', vi: 'Chậm lại! Chậm lại!' },
  good: { en: 'Good! Nice and slow.', vi: 'Giỏi lắm! Chậm và nhẹ nhàng.' },
  bump: { en: 'Bump! A bit too fast. Try again, softer!', vi: 'Bịch! Hơi nhanh quá. Thử lại nhẹ hơn nhé!' },
  touchdown: { en: 'Touchdown! A soft landing on the Moon!', vi: 'Chạm đất! Mình đáp xuống Mặt Trăng thật nhẹ nhàng!' },
  tapFlag: { en: 'Tap the flag!', vi: 'Chạm vào lá cờ nhé!' },
  flag: { en: 'Our flag is on the Moon!', vi: 'Cờ của mình đã cắm trên Mặt Trăng!' },
  jump: { en: 'On the Moon, you can jump six times higher!', vi: 'Trên Mặt Trăng, con nhảy cao gấp sáu lần ở nhà đấy!' },
}

export const COUNTDOWN = ['Ten!', 'Nine!', 'Eight!', 'Seven!', 'Six!', 'Five!', 'Four!', 'Three!', 'Two!', 'One!']

export function missionTexts(): { en: string[]; vi: string[] } {
  const en: string[] = []
  const vi: string[] = []
  const add = (l: L) => (en.push(l.en), vi.push(l.vi))
  MISSION_CARDS.forEach((c) => add(c.name))
  Object.values(MISSION_LINES).forEach(add)
  TRIPS.forEach((t) => (add(t.name), add(t.kmLabel), add(t.car), add(t.ship)))
  Object.values(TRIP_LINES).forEach(add)
  Object.values(MOON_LINES).forEach(add)
  LAUNCH_STEPS.forEach((s) => add(s.label))
  EARTH_LAYERS.forEach((l) => (add(l.name), add(l.fact)))
  SKY_LAYERS.forEach((l) => add(l.name))
  en.push(...COUNTDOWN)
  return { en, vi }
}
