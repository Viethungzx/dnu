# DNU Chat · Khách hàng và Người bán

Ứng dụng chat hai chiều có máy chủ thật, dùng React + Vite + Express + Socket.IO. Tin nhắn được lưu xuống `server/data/messages.json` trên máy chủ.

## Chạy trên Windows

1. Cài Node.js LTS (bao gồm npm).
2. Tải repository này về máy hoặc clone:

```powershell
git clone https://github.com/Viethungzx/dnu.git
cd dnu
```

3. Mở Terminal trong thư mục dự án và chạy:

```powershell
npm install
npm run dev
```

4. Mở địa chỉ `http://localhost:5173`.

Hoặc nhấp đúp `run-demo.bat` để cài dependency và chạy ứng dụng.

## Thử chat hai phía

- Cửa sổ 1: chọn vai trò **Khách hàng**, nhập tên và vào hộp thư.
- Cửa sổ 2: mở cửa sổ ẩn danh hoặc trình duyệt khác, truy cập cùng URL, chọn **Người bán**.
- Hai phía chọn cùng một đơn hàng/hội thoại.
- Gửi tin nhắn. Tin nhắn mới sẽ xuất hiện trực tiếp ở cửa sổ còn lại.
- Tải lại trang: lịch sử vẫn còn vì máy chủ lưu tin nhắn trong file JSON.

Mỗi tab dùng session riêng để có thể thử hai vai trò trên cùng máy tính. Với hai thiết bị khác nhau, chạy máy chủ trên máy có địa chỉ IP mà hai thiết bị truy cập được, mở cổng phù hợp và cấu hình mạng/firewall.

## Chạy production

```powershell
npm run build
npm start
```

Ứng dụng được phục vụ qua Express tại cổng 3001. Khi triển khai hosting cần cấu hình HTTPS, domain và reverse proxy WebSocket.

## API và sự kiện thời gian thực

- `GET /api/health`: kiểm tra máy chủ.
- `GET /api/conversations`: danh sách hội thoại mẫu.
- `GET /api/conversations/:id/messages`: lịch sử tin nhắn.
- Socket.IO: `conversation:join`, `message:send`, `message:new`, `typing:update`, `presence:update`.

## Giới hạn và yêu cầu trước khi vận hành kinh doanh

Đây là bản demo có chat realtime và lưu lịch sử, chưa phải hệ thống thương mại hoàn chỉnh. Tên hiển thị và vai trò do người dùng tự chọn, chưa có xác thực tài khoản; máy chủ hiện chưa phân quyền theo chủ đơn hàng. Trước khi mở cho khách hàng thật cần bổ sung đăng nhập bảo mật, phân quyền theo đơn hàng, HTTPS, giới hạn tốc độ, chống spam, cơ sở dữ liệu bền vững (PostgreSQL/MySQL), sao lưu và nhật ký kiểm toán. Tệp đính kèm, gọi thoại, thanh toán và thông báo push chưa được triển khai.
