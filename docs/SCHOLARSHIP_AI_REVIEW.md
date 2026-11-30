# AI hỗ trợ kiểm duyệt học bổng

Yêu cầu backend nhánh `feat/admin-console-completion`, đã chạy `npm run migrate:mobile` và cấu hình `SCHOLARSHIP_AI_ENABLED=true`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
Không đặt API key AI trong biến `VITE_*` hoặc mã frontend.

## Sử dụng

1. Mở **Quản lý học bổng**, chọn **Nguồn học bổng → YBOX / UIT Forum / nguồn khác**, trạng thái **Chờ duyệt** và các điều kiện cần thiết, rồi bấm **Tìm kiếm / lọc**. Tên nguồn lấy từ dữ liệu trong DB; số bên cạnh tên nguồn là tổng bài của nguồn ở mọi trạng thái. Bài trong bảng hiển thị nguồn ngay dưới tên/tổ chức.
2. Chọn 20/50/100 **Số bài mỗi trang** để thay đổi lượng hiển thị; nút **Phân tích … bài chờ duyệt trên trang này** vẫn chỉ lấy các bài đang hiện. Để phân tích nhiều hơn một trang, chọn **Số bài AI tối đa/lượt** (50/100/200/500, mặc định 200), rồi **Phân tích theo bộ lọc**. Nút này chỉ xét bài chờ duyệt trên mọi trang theo bộ lọc đã áp dụng, không dựa vào kích thước/trang đang xem. Khi chưa chọn bộ lọc AI, batch chỉ lấy bài chưa phân tích; bấm lượt sau để lấy phần còn lại. Chọn Lỗi / cần phân tích lại để thử lại các bài lỗi. Đổi sang trạng thái công khai/từ chối/lưu trữ sẽ khóa nút batch.
3. Trạng thái AI trên từng dòng tự cập nhật. Hoặc mở **Xem / sửa → Phân tích bằng AI** để xử lý một bài.
   Chọn bộ lọc **Kiểm duyệt AI → Có vấn đề cần kiểm tra**, rồi bấm **Tìm kiếm / lọc** để chỉ xem các ngoại lệ trên toàn bộ dữ liệu.
4. Khi có kết quả, xem giá trị hiện tại, đề xuất, dẫn chứng và thông tin thiếu. Trường không hợp lệ hoặc không có dẫn chứng không được chọn.
5. Chọn từng trường hoặc chọn tất cả đề xuất hợp lệ rồi **Áp dụng … trường đã chọn**. Thao tác này lưu các trường được chọn trên server; học bổng vẫn chờ duyệt.
6. Chỉnh thêm nếu cần, lưu rồi dùng thao tác **Duyệt và công khai** hiện có.

Nếu form có chỉnh sửa chưa lưu, cần lưu và mở lại trước khi phân tích/áp dụng AI để tránh mất công chỉnh sửa.
Kết quả AI cũ bị chặn nếu dữ liệu đã thay đổi. Hãy tải lại dữ liệu và phân tích lại.
Lỗi AI hiển thị riêng; có thể thử lại. Hết bài khớp bộ lọc thì hiển thị thông báo, không tạo job.
Batch báo số bài tiếp nhận/bỏ qua; bài có kết quả phù hợp được dùng lại, không đồng nghĩa gọi Gemini thêm cho từng bài.
Lọc nguồn và batch cần backend mới; nếu tải danh sách nguồn lỗi, webadmin hiển thị lỗi và nút tải lại. Đề xuất chỉ đối chiếu với bài nguồn đã crawl, không bảo đảm thông tin nguồn là đúng.

## Kiểm tra

```bash
npm ci
npx eslint src/views/admin/ScholarshipAiReview.jsx src/views/admin/Scholarships.jsx
npm run build
```

Các request dùng `src/services/api.js` và phiên admin hiện có. Không thêm dependency.

Không đổi dependency; cần chạy migration backend cho tiến độ lô AI/giám sát mới. Sau khi pull nhánh `feat/admin-console-completion` ở cả backend và webadmin, restart hai ứng dụng. Không cần tạo lại database.
