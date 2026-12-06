<div align="center">

# A Day with Quan

**Một ngày đi học kể bằng bản đồ 3D: web tương tác và phim 201 giây cho gian trưng bày iSchoolBus + SchoolCare (Liberal Technology).**

*A 3D interactive booth web and a 201-second film that walk visitors through one school day, from the bus stop at 06:30 to the parent's phone at 19:00.*

[**▶ Xem bản chạy thật**](https://liberal-a-day-with-quan.vercel.app) · [Màn TV](https://liberal-a-day-with-quan.vercel.app/display) · [Bảng điều khiển](https://liberal-a-day-with-quan.vercel.app/control)

![three.js](https://img.shields.io/badge/three.js-0.187-black?logo=threedotjs) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white) ![Blender](https://img.shields.io/badge/Blender-5.3-F5792A?logo=blender&logoColor=white) ![Web Audio](https://img.shields.io/badge/Web%20Audio-API-1A73E8) ![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel) ![Built with AI](https://img.shields.io/badge/built%20with-Claude%20Code-D97757)

<img src="docs/images/01_intro.jpg" alt="Màn mở đầu A Day with Quan" width="100%">

</div>

---

## Bài toán

Ở một gian trưng bày giáo dục, khách đứng trước TV khoảng 1–3 phút. Họ cần hiểu được hai sản phẩm (xe đưa đón và quản lý trường học) **làm gì, cho ai, nối với nhau thế nào**, kể cả khi họ đến giữa chừng hoặc gian hàng quá ồn để nghe.

Thay vì liệt kê tính năng, tôi kể **một ngày của một học sinh lớp 4**. Mỗi sự việc trong ngày trả lời đúng 3 câu hỏi:

> **Chuyện gì xảy ra · Ai được báo · Ai làm tiếp**

<table>
<tr>
<td width="50%"><img src="docs/images/02_card_tap.jpg" alt="Quẹt thẻ lên xe"><br><sub><b>06:55 · Quẹt thẻ lên xe.</b> Giám sát xe cập nhật, phụ huynh và văn phòng trường thấy cùng lúc. Dải "Information flow" bên dưới cho thấy dữ liệu đi từ ai tới ai.</sub></td>
<td width="50%"><img src="docs/images/03_emotion_tv.jpg" alt="Check-in cảm xúc trên Smart TV"><br><sub><b>07:50 · Check-in cảm xúc trên Smart TV lớp.</b> Giáo viên, phòng tâm lý và nhà trường theo dõi. Ảnh app thật đã che dữ liệu.</sub></td>
</tr>
<tr>
<td><img src="docs/images/04_canteen_face.jpg" alt="Check-in căng tin bằng khuôn mặt"><br><sub><b>11:30 · Check-in căng tin.</b> Thiết bị IoT gửi dữ liệu về SchoolCare, phụ huynh xem được thực đơn và ảnh bữa ăn.</sub></td>
<td><img src="docs/images/05_announcements.jpg" alt="Thông báo kèm ảnh, file, link"><br><sub><b>14:30 · Thông báo kèm ảnh, file, link.</b> Mỗi phòng ban gửi đúng nhóm phụ huynh, nhà trường theo dõi ai đã đọc và phản hồi.</sub></td>
</tr>
<tr>
<td><img src="docs/images/06_dashboard.jpg" alt="Một dashboard cho cả ngày"><br><sub><b>15:00 · Một dashboard cho cả ngày.</b> Dữ liệu xe, lớp, căng tin, y tế gặp nhau ở một chỗ.</sub></td>
<td><img src="docs/images/07_summary.jpg" alt="Tổng kết một ngày"><br><sub><b>Tổng kết.</b> Mỗi bên (trường, giáo viên, phụ huynh, học sinh) nhận được gì, gói trong một câu.</sub></td>
</tr>
</table>

---

## Tôi đã làm gì

Tôi đi từ kịch bản tới bản deploy, với AI (Claude Code) làm cộng sự lập trình. Vai trò của tôi: **quyết định cái gì cần kể, kể theo thứ tự nào, cái gì không được phép nói, và duyệt từng vòng sửa**. AI giúp tôi biến mỗi quyết định thành bản chạy được ngay trong ngày, để có thể xem, góp ý và sửa tiếp.

### 1. Tư duy sản phẩm: kể giá trị, không kể tính năng
- **17 bước, 8 chương, 8 vai trò.** Mỗi bước ghi rõ *ai cập nhật*, *ai được báo*, *bước tiếp theo*. Đây cũng là cách tôi viết user story, chỉ khác là khách đọc được trong 5 giây.
- **Xem giữa chừng, tắt tiếng vẫn hiểu.** Thanh chương ở trên, đồng hồ ở góc, cột "Quan's day" đánh dấu từng mốc đã xong. Khách đến lúc nào cũng biết mình đang ở đâu trong ngày.
- **Không nói quá năng lực sản phẩm.** Mỗi con số trên màn kết được đối chiếu với bộ claim nội bộ của công ty. Tính năng còn trong roadmap không xuất hiện như tính năng đang chạy. Bước nào cần đội sản phẩm xác nhận thì gắn cờ ⚑ trên bảng điều khiển, kèm câu nhắc người đứng gian nói trung tính.
- **Dữ liệu hư cấu, ảnh app đã che.** Không có học sinh, trường hay số liệu khách hàng thật.

### 2. Tư duy hệ thống: một nguồn dữ liệu, hai sản phẩm đầu ra
Toàn bộ kịch bản nằm trong **một file** [`src/data/day.js`](src/data/day.js). Mọi thứ trên màn hình là hàm của thời gian `t` (0–201 s), nên **web tương tác và phim MP4 được dựng từ cùng một nguồn** và không bao giờ lệch nhau.

```mermaid
flowchart LR
  subgraph Source["Một nguồn sự thật"]
    D["day.js<br/>17 bước · 8 vai trò<br/>mốc thời gian · claim"]
  end
  D --> S["Cảnh 3D<br/>three.js"]
  D --> H["HUD<br/>thẻ sự kiện · luồng thông tin"]
  D --> A["Âm thanh<br/>Web Audio"]
  S & H & A --> TV["/display<br/>màn TV"]
  C["/control<br/>laptop người đứng gian"] <-- "BroadcastChannel<br/>lệnh ↔ trạng thái" --> TV
  TV -- "?mode=film<br/>chụp từng khung" --> P["Puppeteer + ffmpeg"] --> F["Phim 201 s<br/>chiếu lặp"]
  B["Blender (Python headless)"] -- "props.glb + texture" --> S
```

- **Hai màn hình, một trình duyệt.** TV và laptop đồng bộ qua `BroadcastChannel`, không cần server hay mạng ở gian hàng.
- **Tự chạy khi vắng người.** Không ai bấm trong 60 giây thì TV tự chạy lại cả ngày như phim.
- **Tất định.** Không dùng `Math.random()` hay giờ hệ thống trong cảnh, nên khung hình giây 74 hôm nay và tuần sau giống hệt nhau. Nhờ vậy chụp phim, so ảnh trước/sau và review từng khung đều đáng tin.

### 3. Viết kịch bản và storyboard
Trước khi viết dòng code nào, tôi viết [kịch bản 17 bước](#kịch-bản-17-bước) và storyboard theo từng giây: cảnh nào, camera đi đâu, thẻ nào hiện, nhạc vào lúc nào. Kịch bản có một nhân vật để khán giả bám theo (Quan, lớp 4A), một tình huống nhỏ để tạo nhịp (bạn Ben nghỉ học, xe trễ một chút vì kẹt đường) và một kết thúc ấm áp (buổi tối, mẹ và Quan nói chuyện về ngày đi học).

<img src="docs/images/00_storyboard.jpg" alt="Các khung hình chính theo dòng thời gian" width="100%">

### 4. Dùng AI và công nghệ để đi nhanh
| Việc | Công cụ | Ghi chú |
|---|---|---|
| Code web 3D, HUD, đồng bộ hai màn | Claude Code + three.js + Vite | Khoảng 2.800 dòng JS, không dùng framework UI |
| Dựng nhà, cây, đèn, khối trường | Blender 5.3 chạy bằng script Python (headless) | Duyệt ảnh mẫu trước/sau rồi mới dựng thật; xuất GLB nén meshopt |
| Tối ưu hiệu năng | `InstancedMesh` | Draw call mỗi khung **2.919 → 638**, fps **52 → 60** |
| Xuất phim | Puppeteer chụp từng khung + ffmpeg | 201 s × 30 fps, chuẩn hoá âm lượng −16 LUFS |
| Âm thanh trên web | Web Audio API | Nhạc theo dòng thời gian, tự nhỏ lại khi tạm dừng, hiệu ứng chỉ kêu khi phim chạy qua |
| Kiểm thử | Script Puppeteer | Tự bấm hơn 40 nút / phím trên bảng điều khiển và đối chiếu trạng thái TV |
| Deploy | GitHub → Vercel | Mỗi lần push `main` là có bản mới |

<img src="docs/images/10_blender_before_after.jpg" alt="Cảnh trước và sau khi dựng bằng Blender" width="100%">
<sub>Trái: khối hộp ban đầu. Phải: bản dựng bằng Blender (mái ngói, khung cửa sổ, lan can, cây nhiều tán) giữ nguyên vị trí và bảng màu.</sub>

---

## Bảng điều khiển cho người đứng gian

<img src="docs/images/09_control_panel.jpg" alt="Bảng điều khiển trên laptop" width="100%">

- Bấm từng bước (←/→): TV chạy hết bước đó rồi **tự dừng khi thẻ còn trên màn hình** để người đứng gian giải thích.
- Bay tới 8 khu (nhà Quan, tuyến xe, lớp học, căng tin, phòng y tế…), xoay và zoom bản đồ.
- Cột phải là **"phao" cho người thuyết minh**: bước đang chiếu, ai cập nhật, ai được báo, câu nói gợi ý và các điểm còn chờ đội sản phẩm xác nhận.
- Bật/tắt âm thanh (phím **M**), chỉnh riêng nhạc và hiệu ứng.

<img src="docs/images/08_end_card.jpg" alt="Màn kết" width="100%">

---

## Kịch bản 17 bước

| # | Giờ | Chương | Sự việc | Sản phẩm |
|---|---|---|---|---|
| 1 | 06:30 | Pick-up | Ben is not riding today | iSchoolBus |
| 2 | 06:45 | Pick-up | Bus departs | iSchoolBus |
| 3 | 06:55 | Pick-up | Quan taps his card to board | iSchoolBus |
| 4 | 07:00 | Ride | Live trip on the map | iSchoolBus |
| 5 | 07:12 | Ride | Short traffic delay | iSchoolBus |
| 6 | 07:25 | Arrive | Quan taps his card to get off | iSchoolBus |
| 7 | 07:27 | Arrive | End-of-trip check | iSchoolBus |
| 8 | 07:45 | Class | Class attendance | SchoolCare |
| 9 | 07:50 | Class | Emotion check-in on Smart TV | SchoolCare |
| 10 | 09:30 | Class | Comments & points | SchoolCare |
| 11 | 11:30 | Canteen & health | Canteen check-in by face | SchoolCare |
| 12 | 13:30 | Canteen & health | Health room visit recorded | SchoolCare |
| 13 | 14:30 | School office | Announcements with photos, files and links | SchoolCare |
| 14 | 14:45 | School office | Every department, the right families | SchoolCare |
| 15 | 15:00 | School office | One dashboard for the whole day | SchoolCare |
| 16 | 16:30 | Ride home | Card tap on, card tap off, handed over | iSchoolBus |
| 17 | 19:00 | Evening | Notes for tomorrow | SchoolCare |

---

## Chạy trên máy

```bash
npm ci
npm run dev          # http://localhost:5173  (/display và /control)
npm run build        # xuất ra dist/
npm run film         # dựng lại phim MP4 từ web (cần Edge + ffmpeg)
```

| Trang | Dùng để |
|---|---|
| `/` | Xem trên trình duyệt: tự chạy cả ngày, bấm qua từng bước |
| `/display` | Màn TV ở gian trưng bày (nhấn **F** để toàn màn hình) |
| `/control` | Bảng điều khiển. Mở cùng trình duyệt, cùng máy với `/display` |

<details>
<summary>Cấu trúc thư mục</summary>

```
src/
  data/day.js        kịch bản, mốc thời gian, vai trò, claim (một nguồn chung cho web và phim)
  display/main.js    màn TV: vòng lặp, chế độ chờ, chế độ quay phim
  display/audio.js   nhạc + hiệu ứng theo dòng thời gian (Web Audio)
  control/main.js    bảng điều khiển laptop
  scene/             bản đồ 3D: world, camera, props (GLB instanced), coverage
  ui/hud.js          thẻ sự kiện, luồng thông tin, intro, màn kết
  sync.js            BroadcastChannel giữa TV và laptop
public/models/       props.glb, coverage.glb, texture xuất từ Blender
public/screens/      ảnh app thật đã che dữ liệu
scripts/             capture.mjs (chụp phim), audio.mjs (ghép nhạc)
booth/               file .bat / .ps1 mở web offline ở gian hàng
```
</details>

---

## Lưu ý nội dung
- Nhân vật, trường và số liệu trong mô phỏng là **hư cấu**. Ảnh app trong `public/screens/` đã che dữ liệu, không thêm ảnh gốc chưa che.
- Thương hiệu iSchoolBus, SchoolCare và Liberal Technology thuộc Liberal Technology. Dự án dùng cho gian trưng bày và làm portfolio cá nhân.
- Mọi chữ và mốc thời gian trên màn hình nằm trong `src/data/day.js`.
