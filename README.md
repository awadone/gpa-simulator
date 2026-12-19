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
3. **Mục tiêu & Kỳ cuối**: nhập tổng số tín chỉ toàn khóa, GPA mục tiêu (hoặc bấm nhanh các mốc Trung bình / Khá / Giỏi / Xuất sắc), và tùy chọn thêm các môn kỳ cuối (có thể chọn **điểm dự kiến** để mô phỏng What-if).
4. Quan sát kết quả tự động cập nhật ở cột phải: điểm tối thiểu hệ 4, khoảng quy đổi tham khảo hệ 10, gợi ý phân bổ điểm chữ, thanh biên độ GPA, và cảnh báo nếu mục tiêu vượt quá mức tối đa có thể đạt.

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
