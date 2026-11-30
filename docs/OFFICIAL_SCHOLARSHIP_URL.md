# Trang chính thức học bổng

Bản này đi cùng backend `feat/official-scholarship-url` và DB schema v2.

- Form học bổng và bảng đề xuất AI dùng `official_url`, tên hiển thị **Trang chính thức học bổng**.
- Giá trị là trang thông tin chương trình của đơn vị cấp học bổng/trường, không phải form đăng ký.
- `source_url` giữ nguyên ý nghĩa URL bài nguồn crawler.
- Nhập `scholarship_cycle` (Đợt/năm học bổng) từ nguồn xác nhận, ví dụ 2027 hoặc 2027-dot-1; dùng nút kiểm tra trùng để xem các bài cần đối chiếu theo URL và đợt.
- Backend chặn cùng URL/cùng đợt và chặn duyệt các trường hợp chưa rõ đợt; thông báo nêu ID bài cần đối chiếu. Không tự gộp hoặc ghi đè.
- Khi nguồn chỉ có form hoặc chưa xác định rõ trang chính thức, AI báo thiếu; admin đối chiếu và bổ sung trước khi công khai.
- Khối dẫn chứng dài được cuộn trong ô bảng để URL chuyển hướng không kéo dài toàn bộ bảng.

Sau khi chuyển DB mới, đăng xuất và đăng nhập admin mới. Backend cần JWT_SECRET mới để vô hiệu hóa token DB cũ.
Hướng dẫn khởi tạo DB trong repo backend: `docs/FRESH_DATABASE_OFFICIAL_URL.md`.

Validation: `npm run lint`, `npm run build`; kiểm tra DOM cho nhãn trường mới và thao tác áp dụng đề xuất có chọn lọc.
