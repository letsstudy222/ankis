# Cambridge Vocabulary for IELTS — Word Lab 3.2 update

## Phạm vi và nguồn

- Cambridge Vocabulary for IELTS with Answers, Pauline Cullen (2008), ISBN 9780521709750.
- Mục lục chính thức: https://assets.cambridge.org/97805217/09750/toc/9780521709750_toc.pdf
- Bản đọc thử (Unit 5): https://assets.cambridge.org/97805217/09750/excerpt/9780521709750_excerpt.pdf
- Không có PDF đầy đủ trong tệp người dùng gửi; link PDF bên thứ ba không truy xuất được (giới hạn kích thước). Đây là bộ ôn biên soạn độc lập theo chủ đề, không phải wordlist nguyên văn của Cambridge. Unit 5 được đối chiếu thêm với bản đọc thử; các câu ví dụ tự viết. Unit 1 bổ sung cụm đã học trong hội thoại.
- 25 Unit / 506 thẻ, Unit 1 có 26, các Unit còn lại có 20. Bộ cũ 226 thẻ giữ nguyên byte-for-byte.

## Cách dùng

1. Xuất bản sao Word Lab trên website đang dùng trước khi cập nhật. Không xóa localStorage.
2. Chép các file của bản cập nhật vào repository (giữ nguyên đường dẫn và ghi đè file cùng tên). Hoặc dùng toàn bộ repo trong ZIP đầy đủ. Commit/push lên GitHub Pages tại cùng domain và đường dẫn cũ.
3. Mở vocabulary.html. Ở Tổng quan, Học tập, Trò chơi hoặc Tiến độ, chọn Bộ từ cá nhân (cũ) hoặc một Unit Cambridge. URL có tham số deck tương ứng; chọn lại bộ cũ bằng menu. Chọn bộ trước khi mở thư viện hoặc bắt đầu trò chơi.
4. Học 5 từ/lượt: tiếp xúc, nhận diện nghĩa, gõ có mẫu; sau đó mới ôn không gợi ý. Thực hiện thêm nhóm nếu có thời gian. Game Vệ binh, ghép cặp và giải mã chỉ dùng từ đã làm quen của Unit đang chọn; ghép cặp cần 4 nghĩa khác nhau, giải mã cần từ đơn tối thiểu 3 chữ cái.
5. Tiến độ và lịch ôn riêng từng Unit, bao gồm từ trùng với bộ cá nhân. Trạm Sao, xu, trang bị, linh thú và phần thưởng dùng chung. Hoạt động học được ghi theo bộ đang chọn; Ankis và Luyện câu giữ nguyên hệ thống riêng.
6. Xuất sao lưu Word Lab chứa toàn bộ bộ từ và Trạm Sao. Nhập bản sao cũ sẽ thay thế toàn bộ dữ liệu hiện tại nếu xác nhận; không nhập bản sao cũ sau khi đã học Cambridge nếu chưa xuất bản mới. Tránh mở nhiều tab học song song (cơ chế chống ghi đè giữ nguyên).

## Lộ trình học tăng tốc 20 ngày

| Ngày | Nội dung | Thẻ mới |
|---|---|---:|
| 1 | Unit 1–2 | 46 |
| 2 | Unit 3–4 | 40 |
| 3 | Unit 5–6 | 40 |
| 4 | Unit 7–8 | 40 |
| 5 | Unit 9–10 | 40 |
| 6 | Ôn từng Unit 1–10 | 0 |
| 7 | Unit 11–12 | 40 |
| 8 | Unit 13–14 | 40 |
| 9 | Unit 15–16 | 40 |
| 10 | Unit 17–18 | 40 |
| 11 | Unit 19–20 | 40 |
| 12 | Ôn từng Unit 11–20 | 0 |
| 13–17 | Unit 21–25 (mỗi ngày một Unit) | 20/ngày |
| 18–20 | Tổng ôn và vận dụng | 0 |

Đây là mục tiêu tiếp xúc, không phải số từ phải thuộc. Nếu quá tải, giảm số nhóm/ngày. Hiện chưa có chế độ gộp nhiều Unit vào cùng một ván; có thể chuyển Unit trước mỗi ván.

## Kỹ thuật và kiểm thử

- Dữ liệu Cambridge nằm ở `cambridge-vocabulary-data.js` (id ổn định, thứ tự từ trong Unit không được thay đổi tùy tiện vì nhóm đang học lưu chỉ số).
- Giữ nguyên key `letsstudy-vocabulary-v1`. Root là dữ liệu cũ; nhánh `cambridge` giữ trạng thái riêng từng Unit. `guardian` ở root, dùng chung. Không sửa cơ chế tính thưởng, lịch ôn hay mini-game.
- Đã chạy `node tests/cambridge_decks.test.cjs`, `vocabulary_library.test.cjs`, `vocabulary_practice.test.cjs`, `guardian_model.test.cjs`, `guardian_nursery.test.cjs` và kiểm tra cú pháp JS. Đã so sánh dữ liệu từ cũ với ZIP gốc.
- Browser Playwright bị môi trường chặn điều hướng (`ERR_BLOCKED_BY_ADMINISTRATOR`), nên chưa xác nhận giao diện và tương tác trực quan. Có test `tests/cambridge_decks_browser.py` để chạy tại máy người dùng sau khi serve web.
