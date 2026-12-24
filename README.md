# DNU Marketplace + Real-time Chat

Ứng dụng React + Vite + Express + Socket.IO có hai khu vực: chat khách hàng/người bán và gian hàng sản phẩm.

## Chạy trên Windows

1. Cài Node.js LTS.
2. Clone repository:

```powershell
git clone https://github.com/Viethungzx/dnu.git
cd dnu
```

3. Cài đặt và chạy:

```powershell
npm install
npm run dev
```

4. Mở `http://localhost:5173`.

Hoặc chạy file `run-demo.bat`.

## Danh mục bán hàng

Giao diện cửa hàng có ba danh mục:
- **Xe** (`vehicles`)
- **Sách** (`books`)
- **Đồ điện tử** (`electronics`)

Người đăng nhập vai trò **Người bán** có nút **Đăng sản phẩm**. Form nhận danh mục, tên sản phẩm, giá, mô tả và link ảnh (tùy chọn). Khách hàng có thể xem danh sách, lọc danh mục và tìm theo tên sản phẩm/người bán.

**Không có sản phẩm demo được seed.** Khi khởi động lần đầu, máy chủ tạo `server/data/products.json` với nội dung `[]`. Nếu chưa ai đăng xe, danh mục Xe sẽ hiển thị trạng thái trống. Khi người bán đăng sản phẩm thật, sản phẩm được lưu vào JSON và phát sự kiện Socket.IO `product:new` tới các trình duyệt đang mở.

## Thử đăng và xem sản phẩm

1. Cửa sổ Chrome: đăng nhập vai trò **Người bán**.
2. Nhấn biểu tượng **Cửa hàng** ở thanh bên.
3. Chọn **Đăng sản phẩm**, nhập thông tin và lưu.
4. Cửa sổ ẩn danh/Edge: đăng nhập vai trò **Khách hàng** rồi mở **Cửa hàng**.
5. Sản phẩm vừa đăng sẽ được hiển thị trong danh mục tương ứng. Tải lại trang vẫn còn dữ liệu vì máy chủ đã lưu tin đăng.

## Chat hai chiều

- Hai trình duyệt đăng nhập hai vai trò khác nhau.
- Chọn cùng một hội thoại.
- Tin nhắn được đồng bộ bằng Socket.IO và lưu tại `server/data/messages.json`.

## API

- `GET /api/health`
- `GET /api/conversations`
- `GET /api/conversations/:id/messages`
- `GET /api/products` (hỗ trợ query `?category=vehicles|books|electronics`)
- `POST /api/products` (chỉ chấp nhận payload có vai trò seller trong bản demo)

## Production

```powershell
npm run build
npm start
```

## Lưu ý bảo mật

Đây là bản demo chức năng. Vai trò người dùng hiện do client gửi lên, chưa có hệ thống xác thực/ủy quyền thực sự. Không mở công khai cho khách hàng thật trước khi bổ sung đăng nhập bảo mật, phân quyền người bán theo tài khoản, quyền sở hữu sản phẩm, kiểm duyệt nội dung, giới hạn tần suất đăng, HTTPS, cơ sở dữ liệu bền vững (PostgreSQL/MySQL), sao lưu và nhật ký kiểm toán. Link ảnh hiện là URL ngoài; chưa hỗ trợ tải tệp lên.