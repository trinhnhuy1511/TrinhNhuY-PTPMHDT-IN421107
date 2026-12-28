# NavyStay — Đặt phòng Homestay

Ứng dụng React/Vite sử dụng backend Node.js/Express và PostgreSQL.

## Chạy toàn bộ bằng Docker

Cần Docker Desktop có hỗ trợ Docker Compose. Tại thư mục dự án:

```powershell
docker compose up --build
```

Sau khi các container khởi động, mở `http://localhost:5173`; API chạy tại
`http://localhost:3001` và PostgreSQL được mở cục bộ ở cổng `5433`.
Compose tự khởi tạo schema và dữ liệu demo trước khi chạy API.

Để dừng, chạy `docker compose down`. Dữ liệu PostgreSQL được lưu trong volume
`navystay_postgres_data`; chỉ chạy `docker compose down -v` nếu muốn xóa toàn bộ
dữ liệu trong volume đó. Có thể đặt `POSTGRES_PASSWORD`, `JWT_SECRET` và các
biến cấu hình Compose trong file `.env` ở thư mục dự án.

Đây là cấu hình demo phát triển, không dùng để triển khai công khai. Tài khoản
mẫu dùng chung mật khẩu `123456`; các cổng Docker mặc định chỉ bind vào localhost.

## Chạy thủ công

Backend cần Node.js 22.5 trở lên và PostgreSQL. Frontend cần Node.js 18 trở lên.

```powershell
cd backend
if (!(Test-Path config\\.env)) { Copy-Item config\\.env.example config\\.env }
# Điền DATABASE_URL, JWT_SECRET và thông tin admin trong config\\.env; không thay .env đang có.
npm install
npm run db:init
npm run db:migrate:sqlite-users
npm run db:seed
npm start
```

Trước đó, tạo database PostgreSQL `navystay` (hoặc chọn tên khác và cập nhật `DATABASE_URL`).
Lệnh `db:seed` tạo các tài khoản demo chỉ khi email chưa tồn tại và không thay đổi
mật khẩu của tài khoản đã có. Không chạy seed dữ liệu demo trên database production.
Nếu không muốn có dữ liệu demo, bỏ qua lệnh này và tạo tài khoản quản trị riêng bằng
cách đặt `ADMIN_EMAIL` và `ADMIN_PASSWORD` (ít nhất 12 ký tự) trong `config/.env`, rồi chạy
`npm run db:create-admin`.

Mở terminal khác để chạy giao diện:

```powershell
cd frontend
npm install
npm run dev
```

Ứng dụng chạy tại `http://localhost:5173`.

Express API chạy tại `http://localhost:3001`; `GET /api/health` kiểm tra kết nối PostgreSQL.
Mặc định, frontend gọi API tại địa chỉ này; có thể đổi bằng `VITE_API_URL`.

## Build production

```powershell
cd frontend
npm run build
```

## Cấu trúc backend

- `backend/src/`: Express server, route API, middleware, tiện ích và các lệnh khởi tạo/seed/migrate.
- `backend/data/`: schema PostgreSQL, fixture JSON và SQLite nguồn được giữ lại.
- `backend/config/`: cấu hình môi trường local và bộ nạp cấu hình.
- `backend/docker/`: Dockerfile và quy tắc loại trừ build context.
- `backend/test/`: kiểm thử tích hợp API và seed.
- Các module chạy được đặt trong `backend/src/`; schema dùng tại `backend/data/schema.sql`.
- `backend/data/navystay.db` vẫn được giữ nguyên làm nguồn SQLite cũ; không dùng khi chạy Docker/PostgreSQL.

`backend/data/navystay.db` được giữ làm nguồn nhập tài khoản cũ; sau khi chuyển đổi, ứng dụng không dùng SQLite nữa. Script nhập chỉ chuyển tài khoản và bỏ các reset token cũ. Không xóa database nguồn cho đến khi xác nhận PostgreSQL đã có đủ tài khoản.

Không có dữ liệu homestay/đặt phòng trong SQLite nguồn; PostgreSQL bắt đầu các bảng này ở trạng thái trống. Các API phòng, đặt phòng, đánh giá, yêu thích và quản trị đều chạy qua Express và dùng chung PostgreSQL với API xác thực. Cấu hình bí mật chỉ lưu trong `backend/config/.env`, không đưa vào mã nguồn.

Liên kết đặt lại mật khẩu chỉ được trả về trong môi trường phát triển để kiểm thử giao diện; endpoint này trả `503` ở production cho đến khi cấu hình dịch vụ gửi email.

## Tài khoản và dữ liệu demo

| Vai trò | Email |
|---|---|
| Chủ homestay | `host@navystay.vn` |
| Chủ homestay | `nam.host@navystay.vn` |
| Khách | `guest@navystay.vn` |
| Khách | `bao.guest@navystay.vn` |
| Quản trị viên | `admin@navystay.vn` |

Mật khẩu demo: `123456`. Seed tạo 3 homestay, 4 phòng, 2 lượt đặt, 1 đánh giá
và 2 mục yêu thích; có thể chạy lại mà không nhân bản các bản ghi demo.
