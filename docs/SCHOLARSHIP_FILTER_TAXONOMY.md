# Danh mục học bổng

Form quản lý và form chỉnh sửa tách Mức tài trợ (type) khỏi Chương trình (program_type), dùng select có mã chuẩn và nhãn tiếng Việt. Quốc gia/châu lục trong editor cũng có danh mục; giá trị cũ chưa khớp danh mục được giữ làm một lựa chọn riêng để admin đối chiếu, không bị âm thầm xóa.

Cần backend có migration 20261204_scholarship_filter_taxonomy.sql trước khi dùng bản này. Cột chương trình của dữ liệu cũ có thể chưa được phân loại; không tự lấy bậc other làm trao đổi. Có thể chọn chương trình trong webadmin; AI hiện vẫn đề xuất mức tài trợ, không tự điền trường chương trình mới.

Backend có npm run normalize:scholarships (xem trước) và tùy chọn --apply. Trong lúc đang duyệt, giữ nguyên dữ liệu; chỉ chạy áp dụng sau khi xem báo cáo và sao lưu.

Danh mục JSON hiển thị được sinh từ cùng bộ danh mục backend tại thời điểm PR. Nếu đổi mã/nhãn trong tương lai, cập nhật đồng bộ JSON frontend và API.

## Chuẩn hóa ngành

Ô lọc Ngành học có gợi ý tên Việt, vẫn cho nhập tên Anh/Việt hoặc ngành ngoài danh mục. Backend nhận alias, lọc được cả dữ liệu cũ. Chọn Tất cả/bỏ trống là bỏ lọc; Mọi ngành chỉ là bài xác nhận áp dụng mọi ngành. Bài chưa có ngành không tự trở thành Mọi ngành.

Giữ textarea nhập nhiều ngành trong form sửa hiện có; mã lưu được hiển thị thành tên Việt. Khi lưu, gom alias trùng (IT/CNTT), giữ nguyên ngành chưa nhận diện. Bảng AI cũng hiển thị nhãn Việt và vẫn giữ dẫn chứng gốc. Không gộp CNTT với Khoa học máy tính hay mở rộng các phạm vi tổng hợp sang ngành con.

Danh mục `src/data/scholarshipMajors.json` đồng bộ với backend. Cập nhật backend/migration trước; chạy báo cáo `npm run normalize:scholarships` trên backend để xem trước. Chưa cần backfill để lọc alias. Chỉ dùng `--apply` sau khi xem báo cáo và sao lưu; không xóa bài đang duyệt.
