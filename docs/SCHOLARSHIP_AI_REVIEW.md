# AI hỗ trợ kiểm duyệt học bổng

Yêu cầu backend cùng nhánh `feat/ai-scholarship-review`, đã chạy `npm run migrate:mobile` và cấu hình `SCHOLARSHIP_AI_ENABLED=true`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
Không đặt API key AI trong biến `VITE_*` hoặc mã frontend.

## Sử dụng

1. Mở **Quản lý học bổng**, lọc trạng thái **Chờ duyệt**.
2. Bấm **Phân tích … bài chờ duyệt trên trang này** để đưa các bài trên trang vào hàng đợi. Các trang khác xử lý bằng lượt tiếp theo.
3. Trạng thái AI trên từng dòng tự cập nhật. Hoặc mở **Xem / sửa → Phân tích bằng AI** để xử lý một bài.
   Chọn bộ lọc **Kiểm duyệt AI → Có vấn đề cần kiểm tra**, rồi bấm **Tìm kiếm / lọc** để chỉ xem các ngoại lệ trên toàn bộ dữ liệu.
4. Khi có kết quả, xem giá trị hiện tại, đề xuất, dẫn chứng và thông tin thiếu. Trường không hợp lệ hoặc không có dẫn chứng không được chọn.
5. Chọn từng trường hoặc chọn tất cả đề xuất hợp lệ rồi **Áp dụng … trường đã chọn**. Thao tác này lưu các trường được chọn trên server; học bổng vẫn chờ duyệt.
6. Chỉnh thêm nếu cần, lưu rồi dùng thao tác **Duyệt và công khai** hiện có.

Nếu form có chỉnh sửa chưa lưu, cần lưu và mở lại trước khi phân tích/áp dụng AI để tránh mất công chỉnh sửa.
Kết quả AI cũ bị chặn nếu dữ liệu đã thay đổi. Hãy tải lại dữ liệu và phân tích lại.
Lỗi AI hiển thị riêng; có thể thử lại. Đề xuất chỉ đối chiếu với bài nguồn đã crawl, không bảo đảm thông tin nguồn là đúng.

## Kiểm tra

```bash
npm ci
npx eslint src/views/admin/ScholarshipAiReview.jsx src/views/admin/Scholarships.jsx
npm run build
```

Các request dùng `src/services/api.js` và phiên admin hiện có. Không thêm dependency.
