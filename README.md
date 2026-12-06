# Liberal · A Day with Quan

Web mô phỏng 3D (three.js + Vite) dùng cho gian trưng bày iSchoolBus / SchoolCare. Phim 201 giây được quay từ chính web này.

## Các trang
| Trang | Dùng để |
|---|---|
| `/` | Bản xem trên trình duyệt: tự chạy cả ngày, bấm qua từng bước |
| `/display` | Màn TV ở gian trưng bày (toàn màn hình) |
| `/control` | Bảng điều khiển cho người đứng gian. Mở cùng trình duyệt, cùng máy với `/display` (đồng bộ qua BroadcastChannel) |

## Chạy trên máy
```
npm ci
npm run dev        # http://localhost:5173
npm run build      # xuất ra dist/
```

## Deploy
- Link: https://liberal-a-day-with-quan.vercel.app (có header `noindex`).
- Repo: https://github.com/baquan3q-hub/liberal-a-day-with-quan (private).
- Mỗi lần push lên nhánh `main`, Vercel tự build (`npm run build`, thư mục `dist`) và cập nhật link.

## Lưu ý nội dung
- Mọi mốc thời gian và chữ trên màn hình nằm trong `src/data/day.js`.
- Ảnh app trong `public/screens/` là ảnh đã che dữ liệu. Không thêm ảnh gốc chưa che.
- Nhân vật và trường trong mô phỏng là hư cấu.
