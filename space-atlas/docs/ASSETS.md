# Bảng kê tài sản và giấy phép

_Cập nhật 4/12/2026. Mỗi tệp đi kèm ứng dụng, nguồn, giấy phép, và việc phải làm khi dùng thương mại._
Khi thêm hình, âm thanh, giọng hay thư viện mới: thêm một dòng vào đây trong cùng PR.

## Hình ảnh

| Tệp | Nguồn | Giấy phép | Dùng thương mại | Việc phải làm |
|---|---|---|---|---|
| `public/textures/{mercury,venus,mars,jupiter,saturn,uranus,neptune,moon}.jpg` và bản `md/`, `sm/` | [Solar System Scope](https://www.solarsystemscope.com/textures/) | CC BY 4.0 | Được | Ghi công (đã có trong cài đặt phụ huynh › Quyền riêng tư & ghi công) |
| `public/textures/earth_*` và bản `md/`, `sm/` | three.js examples | MIT | Được | Giữ thông báo MIT |
| `public/photos/*` trừ ảnh Sao Mộc | NASA, images.nasa.gov (mã ảnh trong `src/data/photosData.ts`) | Phạm vi công cộng | Được | Không dùng logo NASA, không ngụ ý NASA xác nhận (đã ghi) |
| `public/photos/jupiter-juno.jpg` | NASA/JPL-Caltech/SwRI/MSSS, xử lý Kevin M. Gill (PIA21984) | CC BY | Được | Ghi công Kevin M. Gill (đã có) |
| `public/icon*.png`, `icon.svg`, `apple-touch-icon.png` | Tự làm cho dự án | Của dự án | Được | |
| Nhân vật Cosmo, Splash, Captain Star, mọi hình SVG trong `src/` | Vẽ bằng code trong dự án | Của dự án | Được | Tra trùng nhãn hiệu trước khi dùng tên làm thương hiệu |
| Emoji (🚀 🪐 …) | Phông emoji của thiết bị, không đi kèm ứng dụng | Thuộc hệ điều hành | Được hiển thị | Không đưa emoji vào ảnh quảng cáo hay biểu tượng ứng dụng |

## Âm thanh và giọng đọc

| Tệp | Nguồn | Giấy phép | Dùng thương mại | Việc phải làm |
|---|---|---|---|---|
| `public/audio/en/*.mp3` (567 clip) | Tạo bằng Kokoro-82M, giọng `af_heart` (`scripts/make_voice.py`) | Apache-2.0 | Được | Ghi công (đã có) |
| `public/audio/vi/*.mp3` | Chưa có. Chỉ nhập giọng của chính gia đình hoặc người lồng tiếng có thoả thuận bằng văn bản (`scripts/import_vi.py`) | Theo thoả thuận | Tuỳ thoả thuận | Lưu bản thoả thuận cùng dự án |
| Nhạc nền và hiệu ứng | Tổng hợp bằng code lúc chạy (`src/utils/soundEffects.ts`), không có tệp | Của dự án | Được | |
| Giọng của iPad (Linh, Samantha…) | Hệ điều hành, chỉ dùng khi thiếu clip | Thuộc hệ điều hành | Được dùng lúc chạy | Không thu lại để phát hành |

## Dữ liệu

| Dữ liệu | Nguồn | Giấy phép | Việc phải làm |
|---|---|---|---|
| Vị trí sao, Ngân Hà (`src/data/skyCatalog.ts`) | d3-celestial của Olaf Frohn, từ danh mục Hipparcos (ESA) | BSD-3-Clause | Ghi công (đã có) |
| Tên và vị trí sao sáng | Yale Bright Star Catalogue | Phạm vi công cộng | |
| Vị trí hành tinh theo thời gian | astronomy-engine, Don Cross | MIT | Giữ thông báo MIT |

## Thư viện chạy trong ứng dụng

| Gói | Giấy phép |
|---|---|
| react, react-dom, three, @react-three/fiber, @react-three/drei, @react-three/postprocessing, astronomy-engine | MIT |
| postprocessing | Zlib |
| @fontsource/nunito (phông Nunito) | SIL OFL 1.1 |
| gsap | GSAP Standard License: miễn phí, kể cả dùng thương mại |

Kiểm lại: `node -e "const l=require('./package-lock.json').packages;for(const k in require('./package.json').dependencies)console.log(k,l['node_modules/'+k].license)"`.
