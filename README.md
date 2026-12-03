# Triển Lãm Ảnh Sự Kiện Biên Hòa – Đồng Nai | CLB Truyền Thông 12A5

Trang web triển lãm số giới thiệu trọn bộ **16 ảnh phóng sự tuyển chọn** từ **6 sự kiện nổi bật tại TP. Biên Hòa – Đồng Nai**, kết hợp hiệu ứng mở màn **Tanjiro Hơi Thở Mặt Trời (Hinokami Kagura)** chém rách đôi màn hình và **6 chiêu thức chuyển cảnh Kimetsu no Yaiba**.

## Tính năng nổi bật
- **Opening Intro Tanjiro Hơi Thở Mặt Trời**: Tanjiro rút kiếm Nhật Luân, tụ vòng lửa mặt trời, tung nhát chém lửa đa tầng xé đôi màn hình kèm hiệu ứng rung chấn, tia lửa và âm thanh tổng hợp bằng Web Audio API.
- **6 Chiêu Thức Chuyển Cảnh Kimetsu no Yaiba**: Chuyển giữa 6 sự kiện hoặc mở ảnh sẽ kích hoạt các kiểu nhát chém khác nhau (*Viên Vũ, Bích La Chi Thiên, Liệt Nhật Hồng Kính, Ảo Nhật Hồng, Hỏa Xa, Dương Hoa Đột*).
- **Trọn bộ 16 ảnh / 6 sự kiện tiêu biểu Biên Hòa – Đồng Nai**:
  1. Lễ hội Chùa Ông (Thất phủ Cổ miếu) — 4 ảnh
  2. Lễ hội Kỳ yên Đình Tân Lân hơn 300 năm — 3 ảnh
  3. Festival Gốm truyền thống Biên Hòa — 2 ảnh
  4. Con đường ánh sáng “Biên Hòa Đồng Nai 325 năm” — 2 ảnh
  5. Pháo hoa đêm Giao thừa trên cầu Hóa An – sông Đồng Nai — 2 ảnh
  6. Giải vô địch Đua thuyền truyền thống sông Đồng Nai — 3 ảnh
- **Chế độ Trình Chiếu Lớp 12A5 (Slideshow)**: Hộp ảnh toàn màn hình `<dialog>` có thanh tiến trình lửa tự động chạy, điều khiển phím tắt (`←`, `→`, `Space`, `Esc`), nút sao chép chú thích từng ảnh hoặc sao chép toàn bộ danh mục 16 ảnh kèm link nguồn báo chí.
- **Hiệu ứng tương tác cầu kì**: Tàn lửa bay theo hướng chuột, vệt lửa kiếm Nhật Luân theo con trỏ chuột (desktop), thẻ ảnh nghiêng 3D theo góc chuột, thanh tiến trình cuộn trang kiểu lưỡi kiếm nóng chảy.

## Cấu trúc thư mục
```text
bien-hoa-12a5-gallery/
├── index.html
├── vercel.json
├── README.md
├── assets/
│   ├── favicon.svg
│   ├── tanjiro-hinokami.jpg
│   └── photos/               (16 ảnh phóng sự gốc)
├── css/
│   ├── tokens.css            (Hệ màu Sumi Ink × Sunfire × Jade Haori)
│   ├── base.css              (Nền họa tiết Asanoha, dải ca-rô Ichimatsu)
│   ├── intro.css             (Sân khấu mở màn Tanjiro xé đôi màn hình)
│   ├── transitions.css       (Lớp phủ chuyển cảnh & hiệu ứng lộ diện Katana)
│   ├── layout.css            (Header, Hero, Bento Grid, Footer)
│   ├── components.css        (Nút bấm, thẻ ảnh 3D, Native Dialog Lightbox)
│   └── chronicles.css        (6 chương di sản, thanh trình chiếu, thanh cuộn kiếm)
└── js/
    ├── data.js               (Dữ liệu 16 ảnh, 6 sự kiện, link nguồn & Drive)
    ├── sfx.js                (Âm thanh kiếm Nhật Luân & lửa bằng Web Audio API)
    ├── particles.js          (Hệ thống tàn lửa Hinokami bay nền)
    ├── cursor-slash.js       (Vệt lửa kiếm & tia lửa khi di chuột / click)
    ├── intro.js              (Đạo diễn intro Tanjiro chém xé màn hình)
    ├── transitions.js        (6 chiêu thức chuyển cảnh Kimetsu no Yaiba)
    └── app.js                (Logic lọc, tìm kiếm tiếng Việt, slideshow, copy nguồn)
```

## Cách triển khai lên Vercel (Deploy trong 30 giây)

### Cách 1: Kéo thả hoặc import qua Vercel Dashboard
1. Đẩy thư mục `bien-hoa-12a5-gallery` lên GitHub (hoặc nén/chọn trực tiếp thư mục này).
2. Vào [vercel.com/new](https://vercel.com/new) → chọn repo → **Framework Preset: Other** → **Deploy** (không cần bước build).

### Cách 2: Dùng Vercel CLI
```bash
cd bien-hoa-12a5-gallery
npx vercel --prod
```

## Xem thử trên máy (Local Preview)
Vì dự án dùng ES Modules (`type="module"`), hãy mở qua máy chủ tĩnh cục bộ:
```bash
cd bien-hoa-12a5-gallery
npx serve .
# hoặc với Python:
python -m http.server 5500
```
Sau đó mở trình duyệt tại `http://localhost:5500`.
