# GPA Planner 4.0 — Mô phỏng & Biểu đồ trực quan

Ứng dụng web tính GPA và mô phỏng điểm tốt nghiệp hệ 4.0 theo phong cách **Bento Grid (Trắng – Đen – Xanh dương)**, viết bằng **HTML, CSS, JavaScript thuần** kết hợp **Chart.js** qua CDN.

## Điểm nổi bật

- **Biểu đồ đường mô phỏng GPA (Chart.js):** Cập nhật mượt mà theo thời gian thực khi thay đổi điểm dự kiến hoặc số tín chỉ của bất kỳ môn nào. Đường nét liền thể hiện các môn đã chọn điểm, đường nét đứt xanh nhạt thể hiện dự phóng cho môn chưa chọn điểm, và đường nét đứt ngang màu đen đánh dấu **GPA mục tiêu**.
- **Giao diện Bento chuyên nghiệp & dễ thương:** Bảng màu `#F8FAFC` / `#FFFFFF` / `#0F172A` / `#2563EB` / `#38BDF8`, bo góc mềm `16px–20px`, font **Plus Jakarta Sans** & **Quicksand**, kèm các huy hiệu cảm xúc/động viên tự đổi theo phong độ GPA.
- **Chỉnh sửa trực tiếp & Tính điểm duy trì GPA:** Sửa ngay trên bảng Tên môn, Số TC, Điểm dự kiến (có thêm/xóa môn). Thanh 3 ô phía trên bảng (**GPA tích lũy hiện tại**, **Tổng TC đã tích lũy**, **GPA mục tiêu cần duy trì**) đồng bộ 2 chiều với phần cấu hình toàn khóa.
- **Tự động tính GPA hiện tại:** Hỗ trợ cả **Nhập nhanh** và nhập **Theo môn** (hệ 10, điểm chữ, hệ 4.0, checkbox tính GPA).

## Cấu trúc thư mục

- `index.html` — Giao diện Bento tích hợp Google Fonts & Chart.js CDN.
- `styles.css` — Hệ thống thiết kế Trắng – Đen – Xanh dương responsive.
- `gpa-core.js` — Các hàm thuần quy đổi, tính GPA, duy trì GPA, mô phỏng toàn khóa & sinh chuỗi dữ liệu biểu đồ (`buildGpaTrajectory`).
- `app.js` — Xử lý DOM, lưu `localStorage`, đồng bộ 2 chiều và cập nhật Chart.js realtime.
- `gpa-core.test.js` — Bộ Unit Test cho Node.js (`node --test gpa-core.test.js`).
- `tests.html` — Trang chạy Unit Test trực tiếp trên trình duyệt.

## Cách sử dụng

1. Mở trực tiếp file `index.html` bằng trình duyệt bất kỳ.
2. Chỉnh sửa điểm hoặc số tín chỉ trực tiếp trong bảng môn học để xem **Biểu đồ biến động GPA**, huy hiệu cảm xúc và điểm tối thiểu cần đạt cập nhật ngay lập tức.
3. Mở `tests.html` (hoặc nhấn **Unit Test** trên thanh tiêu đề) để kiểm chứng công thức tính toán.
