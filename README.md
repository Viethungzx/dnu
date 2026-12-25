# VIETHUNG Student Market · Marketplace + Real-time Chat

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
- **Sách & giáo trình** (`books`)
- **Đồ dùng học tập** (`study`)
- **Đồ điện tử** (`electronics`)
- **Đồ ký túc xá** (`dorm`)
- **Đồ cá nhân** (`personal`)
- **Phương tiện cá nhân** (`vehicles`)

Người đăng nhập vai trò **Người bán** có nút **Đăng sản phẩm**. Trang đăng bán được thiết kế lại theo phong cách Apple glass: nền sáng nhiều lớp, thẻ kính mờ, chuyển động nhẹ, bố cục thích ứng điện thoại và xem trước tin đăng trực tiếp. Form có hai bước, gồm ảnh/video kéo-thả, tên sản phẩm, danh mục phân cấp, tình trạng, mô tả, giá, địa chỉ/hình thức giao hàng và liên hệ. Hỗ trợ tối đa 30 tệp, mỗi ảnh tối đa 10 MB, mỗi video tối đa 150 MB và tổng dung lượng một lần tải tối đa 250 MB. Ảnh/video được tải lên máy chủ qua `POST /api/uploads`; thông tin tin đăng được lưu cùng danh sách media trong `server/data/products.json`.

**Không có sản phẩm demo được seed.** Khi khởi động lần đầu, máy chủ tạo `server/data/products.json` với nội dung `[]`. Nếu chưa ai đăng xe, danh mục Xe sẽ hiển thị trạng thái trống. Khi người bán đăng sản phẩm thật, sản phẩm được lưu vào JSON và phát sự kiện Socket.IO `product:new` tới các trình duyệt đang mở.

## Thử đăng và xem sản phẩm

1. Cửa sổ Chrome: đăng nhập vai trò **Người bán**.
2. Nhấn biểu tượng **Cửa hàng** ở thanh bên.
3. Chọn **Đăng sản phẩm**, hoàn tất hai bước, chọn ảnh/video và nhấn **Đăng tin**.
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
- `POST /api/uploads` (multipart/form-data, field `files`, bản demo kiểm tra header vai trò seller)
- `POST /api/products` (lưu thông tin tin đăng và các đường dẫn media đã tải lên)

## Production

```powershell
npm run build
npm start
```

## Lưu ý bảo mật

Đây là bản demo chức năng. Vai trò người dùng hiện do client gửi lên, chưa có hệ thống xác thực/ủy quyền thực sự. Không mở công khai cho khách hàng thật trước khi bổ sung đăng nhập bảo mật, phân quyền người bán theo tài khoản, quyền sở hữu sản phẩm, kiểm duyệt nội dung, giới hạn tần suất đăng, HTTPS, cơ sở dữ liệu bền vững (PostgreSQL/MySQL), sao lưu và nhật ký kiểm toán. Vai trò người dùng vẫn do client gửi lên nên chưa phải xác thực an toàn. Tệp tải lên đang lưu trong thư mục `uploads/` trên máy chủ; khi triển khai production cần gắn ổ đĩa bền vững hoặc chuyển sang object storage (S3/R2), có chính sách xóa tệp mồ côi, quét tệp, giới hạn dung lượng và sao lưu.