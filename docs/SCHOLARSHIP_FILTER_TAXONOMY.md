# Danh mục học bổng

Form quản lý và form chỉnh sửa tách Mức tài trợ (type) khỏi Chương trình (program_type), dùng select có mã chuẩn và nhãn tiếng Việt. Quốc gia/châu lục trong editor cũng có danh mục; giá trị cũ chưa khớp danh mục được giữ làm một lựa chọn riêng để admin đối chiếu, không bị âm thầm xóa.

Cần backend có migration 20261204_scholarship_filter_taxonomy.sql trước khi dùng bản này. Cột chương trình của dữ liệu cũ có thể chưa được phân loại; không tự lấy bậc other làm trao đổi. Có thể chọn chương trình trong webadmin; AI hiện vẫn đề xuất mức tài trợ, không tự điền trường chương trình mới.

Backend có npm run normalize:scholarships (xem trước) và tùy chọn --apply. Trong lúc đang duyệt, giữ nguyên dữ liệu; chỉ chạy áp dụng sau khi xem báo cáo và sao lưu.

Danh mục JSON hiển thị được sinh từ cùng bộ danh mục backend tại thời điểm PR. Nếu đổi mã/nhãn trong tương lai, cập nhật đồng bộ JSON frontend và API.
