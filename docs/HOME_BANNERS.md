# Chọn banner Home

Triển khai backend có migration `20261205_home_featured_scholarships.sql` trước khi dùng form mới.

1. Mở Quản lý học bổng → Xem / sửa một học bổng đã duyệt, có hạn nộp và còn hạn.
2. Chọn Banner trên Home → Vị trí 1..5 → Lưu.
3. Android hiển thị đúng thứ tự vị trí, bấm banner mở chi tiết học bổng đó. Không có thẻ Xem tất cả trong banner.
4. Gỡ: chọn Không chọn banner → Lưu. Thay bài: gỡ bài đang giữ vị trí trước, rồi gán bài mới. Nếu hai admin chọn cùng vị trí, backend trả lỗi và không ghi đè bài cũ.

Bộ lọc Banner Home giúp tìm bài đang giữ vị trí, kể cả bài đã hết hạn. Bài hết hạn tự ngừng hiển thị trên app khi API được gọi lại; vị trí đã giữ không tự chuyển sang bài khác.

Hai hàng bên dưới lấy tối đa 5 học bổng sắp đến hạn và 5 mentor đủ tiêu chí. Thẻ cuối của từng hàng dẫn tới danh sách đầy đủ, không do admin gán banner điều khiển.
