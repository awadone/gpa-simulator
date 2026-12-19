# Ứng dụng Tính GPA & Mô phỏng Tốt nghiệp Hệ 4.0

Ứng dụng web đơn giản viết bằng **HTML, CSS, JavaScript thuần** (không cần cài đặt package hay build), cho phép mở trực tiếp trên trình duyệt.

## Cấu trúc thư mục

- `index.html` — Giao diện chính (bố cục 2 cột responsive, hỗ trợ Light/Dark mode).
- `styles.css` — Kiểu dáng và màu sắc trạng thái (Khả thi / Đã đủ / Cảnh báo vượt trần).
- `gpa-core.js` — Module chứa toàn bộ hàm thuần tính toán, quy đổi điểm và mô phỏng.
- `app.js` — Xử lý tương tác giao diện, lưu tự động vào `localStorage`.
- `gpa-core.test.js` — Bộ Unit Test tự động cho Node.js (`node:test`).
- `tests.html` — Trang chạy Unit Test trực tiếp trên trình duyệt (không cần Node.js).

## Cách sử dụng

1. Mở trực tiếp file `index.html` bằng trình duyệt bất kỳ (Chrome, Edge, Firefox, Safari).
2. **Dữ liệu hiện tại**: chọn tab **Nhập nhanh** (tổng số tín chỉ tích lũy + GPA hiện tại) hoặc tab **Theo môn học** (hỗ trợ nhập hệ 10, điểm chữ, hệ 4 và bỏ tích "Tính GPA" cho môn như GDTC/QP-AN).
3. **Quét ảnh danh sách môn học (Gemini AI)**: nhập **Gemini API Key** của bạn (lấy tại Google AI Studio), nhấn **Chụp / Tải ảnh môn học** (hoặc **Mở Camera** trên điện thoại) để AI (`gemini-2.5-flash`) đọc thời khóa biểu/bảng đăng ký học phần, trích xuất `{ name, credits }` dạng JSON và tự động thêm vào bảng môn học (chọn được chế độ thêm nối tiếp hoặc thay thế).
4. **Chỉnh sửa trực tiếp & Duy trì GPA**: phía trên bảng có 3 ô nhập **GPA tích lũy hiện tại**, **Tổng tín chỉ đã tích lũy**, và **GPA mục tiêu cần duy trì**. Bấm trực tiếp vào từng ô trong bảng để sửa Tên môn, Số TC, Điểm dự kiến (hoặc thêm/xóa môn) — hệ thống tự động tính ngay mức điểm trung bình tối thiểu (hệ 4, điểm chữ tương ứng và quy đổi tham khảo hệ 10) cần đạt cho các môn còn lại chưa có điểm.
5. **Mô phỏng toàn khóa**: quan sát cột phải để xem điểm cần đạt trên toàn khóa, thanh biên độ GPA, và cảnh báo nếu mục tiêu vượt quá mức tối đa có thể đạt.

> **Bảo mật API Key:** Key chỉ được gửi trực tiếp từ trình duyệt của bạn tới `generativelanguage.googleapis.com` (`gemini-2.5-flash`) và chỉ lưu trong `localStorage` nếu bạn chủ động tích chọn **Lưu key trên trình duyệt**.

## Cách chạy Unit Test

- **Trên trình duyệt (khuyến nghị nếu chưa cài Node.js):** mở file `tests.html` hoặc nhấn nút **Unit Test** trên thanh tiêu đề của ứng dụng.
- **Bằng dòng lệnh (Node.js):**
  ```bash
  node --test gpa-core.test.js
  ```

## Bảng quy đổi tham khảo mặc định

| Điểm chữ | Khoảng hệ 10 | Điểm hệ 4.0 |
| :---: | :---: | :---: |
| A | 8.5 – 10.0 | 4.0 |
| B+ | 8.0 – 8.4 | 3.5 |
| B | 7.0 – 7.9 | 3.0 |
| C+ | 6.5 – 6.9 | 2.5 |
| C | 5.5 – 6.4 | 2.0 |
| D+ | 5.0 – 5.4 | 1.5 |
| D | 4.0 – 4.9 | 1.0 |
| F | < 4.0 | 0.0 |

> **Lưu ý:** Quy đổi ngược từ hệ 4.0 sang hệ 10 chỉ mang tính tham khảo vì mỗi mức điểm hệ 4 ứng với một khoảng điểm hệ 10.
