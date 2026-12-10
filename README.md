# Global Success — Web Admin

Giao diện quản trị hệ thống học bổng và mentoring (đồ án NT118).

## Công nghệ

React, Vite, CoreUI, React Router, Chart.js. Dự án sử dụng CoreUI Free React Admin Template làm nền giao diện; giữ giấy phép MIT trong [LICENSE](LICENSE). Các chức năng quản trị Global Success được tích hợp với [Backend](https://github.com/ThanhLen-IT/schoolarship-backend-app), không phải các màn demo của template.

## Chức năng tích hợp

- Đăng nhập admin bằng email/username, quản lý phiên, hồ sơ, avatar, đổi/đặt lại mật khẩu.
- Quản lý học bổng: tìm kiếm, bộ lọc, xem/sửa nội dung, trang chính thức, kiểm tra trùng, duyệt/từ chối/lưu trữ, dọn bài crawl chưa duyệt có xác nhận và chọn banner Home.
- Crawler: chọn nguồn, theo dõi tiến độ và lịch sử.
- AI: phân tích từng bài hoặc theo bộ lọc, hàng đợi, xem đề xuất/dẫn chứng, áp dụng trường được chọn; không tự duyệt.
- Xét duyệt hồ sơ mentor và kết quả mentoring; quản lý tài khoản, kiểm duyệt cộng đồng, hỗ trợ và nhật ký.
- Tổng quan thống kê và giám sát API, tài nguyên máy chủ.

Dữ liệu và quyền truy cập do Backend quyết định. Không có mật khẩu admin mặc định trong frontend; không lưu DB password, JWT secret hay Gemini key trong biến VITE_*.

## Chạy local

Yêu cầu Node.js 24, npm và Backend đã khởi tạo DB/migration.

~~~bash
git clone -b main https://github.com/ThanhLen-IT/scholarship-webadmin-coreui.git
cd scholarship-webadmin-coreui
npm ci
npm start
~~~

Mở http://localhost:3000/#/authentication/login . Vite mặc định proxy /api sang http://localhost:5000. Để kết nối API khác, tạo .env.local trước khi khởi động/build:

~~~dotenv
VITE_API_BASE_URL=https://YOUR_API_DOMAIN/api
~~~

Đăng nhập bằng tài khoản admin active đã được tạo ở Backend. Không dùng dữ liệu mẫu giao diện thay cho dữ liệu API.

## Build và triển khai

~~~bash
npm run build
ls -la build/
~~~

Thư mục đầu ra là build/ (không phải dist/), theo vite.config.mjs. Trên EC2, sao chép bản build đến thư mục NGINX đang phục vụ Web Admin, ví dụ:

~~~bash
sudo mkdir -p /var/www/scholarship-admin
sudo cp -a build/. /var/www/scholarship-admin/
~~~

Ví dụ server block trước khi bật HTTPS:

~~~nginx
server {
    listen 80;
    server_name YOUR_ADMIN_DOMAIN;
    root /var/www/scholarship-admin;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
~~~

Trỏ DNS về EC2, bật server block, chạy nginx -t, reload và cấp TLS bằng Certbot. HashRouter dùng đường dẫn /#/... . Với hai domain tách biệt, đặt VITE_API_BASE_URL trỏ domain API HTTPS như trên trước khi build. Vite proxy chỉ dùng lúc phát triển; nếu triển khai chung origin và dùng /api tương đối thì NGINX phải proxy /api/ tới Backend, giữ tiền tố /api/.

Cấu hình ADMIN_PASSWORD_RESET_URL trong .env Backend trỏ đến https://YOUR_ADMIN_DOMAIN/#/authentication/reset-password (đặt trong dấu ngoặc kép).

## Kiểm thử

~~~bash
npm run lint
npm run build
npm run test:mentoring:dom
npm run test:scholarships:dom
npm run test:publication:dom
npm run test:moderation:dom
~~~

Kiểm tra trình duyệt thực: đăng nhập, lấy dữ liệu, lọc học bổng, thao tác quản trị trên dữ liệu thử và kiểm tra log Backend. Test DOM không chứng minh đã gọi Gemini/email thật hay đã deploy thành công. Chỉ công bố kết quả thực sự chạy.

## Repository liên quan

- [Backend](https://github.com/ThanhLen-IT/schoolarship-backend-app) — cấu hình DB, API và triển khai.
- [Android](https://github.com/ThanhLen-IT/schoolarship-android-app) — nhánh develop.

## Deployment

- [Web Admin](https://scholarship-admin-uit.duckdns.org)
- [Backend API](https://scholarship-uit.duckdns.org)
