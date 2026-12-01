# Word Lab 3.29 – Cambridge: bản đối chiếu tài liệu người dùng

## Nguồn và phạm vi

Cambridge Vocabulary for IELTS with Answers, Pauline Cullen (2008), ISBN 9780521709750. PDF người dùng cung cấp có 178 trang PDF, Wordlist ở trang in 167–172 (trang PDF 170–175). Đối chiếu trực tiếp sáu trang bằng hình ảnh, không OCR. Unit 21–25 không có Wordlist riêng: chọn mục từ trọng tâm từ trang in 110–129 và phần đáp án liên quan.

- 1.269 dòng Wordlist đã chép vào bảng kiểm; có 2 dòng gốc dạng hai lựa chọn được tách thành 2 cách luyện, và 9 trường hợp trùng khóa được gộp. Kết quả 1.260 thẻ Wordlist.
- 1.892 thẻ từ/cụm trọng tâm: 525 mục từ Unit 21–25 (325 mục ban đầu và 200 mục bổ sung v3.8). 201 mục bổ sung Unit 1–5 và 256 mục mới xác nhận Unit 6–10 (trang in 32–55. transcript 160–162); 216 mục bổ sung Unit 11–15 (trang 58–81, transcript 162–164); 188 mục bổ sung Unit 16–20 (trang 84–107, transcript 164–166); không tuyên bố thu hết mọi từ trong câu hỏi, đoạn đọc, bài nghe hay đáp án.
- 392 thẻ mở rộng từ bản cũ, ghi nhãn bổ trợ AI. Tổng Cambridge: 3.544 thẻ; bộ cá nhân: 226 thẻ.
- Nghĩa tiếng Việt và ví dụ tiếng Anh do AI soạn riêng, không trích câu mẫu của sách. Phiên âm IPA chưa được chép/kiểm chứng toàn bộ. Từ có nhiều từ loại có thể có nhiều nghĩa/ví dụ trên cùng thẻ. Giữ khóa ASCII để tương thích các chế độ nhập đáp án; dạng gốc khác với khóa thẻ được ghi ở dòng nguồn, đặc biệt exposé/expose. `docs/cambridge-source-audit.tsv` lưu từng mục nguồn, từ loại và trang; `docs/cambridge-coverage.json` thống kê theo Unit.
- Đã rà bổ sung mục trọng tâm Unit 1–25; chưa rà hết các từ nằm ngoài Wordlist trong bài đọc, bài nghe, phần Word building và các bài tập của Unit 1–20; cũng chưa kiểm hết từng từ trong các bài Unit 21–25. Vì vậy hoàn tất vòng Wordlist, chưa phải hoàn tất toàn bộ từ vựng xuất hiện trong giáo trình.

## Cách dùng

1. Xuất bản sao Word Lab trước khi cập nhật. Không xóa localStorage.
2. Giải nén ZIP cập nhật vào repo (giữ đúng đường dẫn, chép đè file trùng). Commit/push vào cùng GitHub Pages.
3. Mở vocabulary.html, chọn bộ cá nhân hoặc Unit Cambridge tại Tổng quan, Học tập, Trò chơi hay Tiến độ. Từ loại và nguồn hiển thị khi học và trong thư viện. Nguồn `Wordlist` khác với `Bài học` và `Bổ trợ (AI)`.
4. Mỗi nhóm học tối đa 5 từ: làm quen, nhận diện, gõ theo mẫu rồi mới ôn. Vệ binh, ghép cặp, giải mã dùng từ đã làm quen trong Unit đang chọn; giải mã chỉ lấy từ đơn ASCII tối thiểu 3 chữ; ghép cặp cần ít nhất 4 nghĩa phân biệt.
5. Tiến độ/lịch ôn riêng từng Unit, phần thưởng Guardian dùng chung. Không thay đổi thứ tự 3.431 từ Cambridge trước đó để tránh lệch nhóm học đang lưu theo chỉ số. Từ mới nối cuối; nếu từ cũ có trong nguồn, cập nhật nghĩa/ví dụ và nhãn nguồn mà không đổi khóa. Bộ 226 từ cá nhân không sửa.
6. Hiện không hỗ trợ gộp Unit trong cùng ván, hoặc lọc riêng thẻ bổ trợ trong cùng Unit. Có thể chọn Unit khác trước mỗi ván.

## Lộ trình học đã điều chỉnh

Không ép hoàn thành trong 20 ngày sau khi tăng kho từ. Với 30–40 mục từ/cụm trọng tâm/ngày, 2,878 thẻ có nguồn tương đương khoảng 72–96 ngày tiếp xúc, chưa tính ngày ôn tổng hợp. Mỗi ngày ưu tiên ôn đến hạn, học theo các nhóm 5 từ, luyện câu; điều chỉnh theo tỷ lệ ghi nhớ. Không mặc định từ đã tiếp xúc là từ đã thuộc.

## Kiểm thử

Test logic: `node tests/cambridge_decks.test.cjs`, `node tests/vocabulary_library.test.cjs`, `node tests/vocabulary_practice.test.cjs`, `node tests/guardian_model.test.cjs`, `node tests/guardian_nursery.test.cjs`. Kiểm tra dữ liệu nguồn và khóa/thứ tự cũ. Test giao diện thật bằng `tests/cambridge_decks_browser.py` cần môi trường trình duyệt truy cập được web server.

## Bổ sung v3.4

201 thẻ mới (Unit 1: 31; Unit 2: 32; Unit 3: 49; Unit 4: 30; Unit 5: 59), đối chiếu bài học và đáp án nhìn thấy trong PDF. Dạng từ/cụm được chuẩn hóa để học, nghĩa và ví dụ tự biên soạn. Không tuyên bố đã thu hết từ ở từng trang, nhất là bài nghe. Bảng delta: `docs/cambridge-lesson-additions-v3.4.tsv`. Tất cả thẻ mới nối cuối, không đổi khóa hoặc thứ tự 1.977 thẻ cũ. Lượt tiếp theo của v3.4: Unit 6–10 (đã thực hiện ở v3.5).

## Bổ sung v3.5

256 thẻ mới, 0 thẻ bổ trợ được xác nhận nguồn. Unit 6: +48; Unit 7: +51; Unit 8: +49; Unit 9: +63; Unit 10: +45. Đã rà các mục trọng tâm bài đọc, bài tập và chọn lọc transcript trang 160–162; không khẳng định đầy đủ từng từ. Giữ nguyên khóa và chỉ số 2.178 thẻ cũ. Bảng delta: `docs/cambridge-lesson-additions-v3.5.tsv`. Tiếp theo: Unit 11–15.

## Bổ sung v3.6

216 thẻ mới; Unit 11: +54; Unit 12: +39; Unit 13: +39; Unit 14: +43; Unit 15: +41. Đối chiếu mục trọng tâm trang in 58–81, đáp án và transcript 162–164; chưa kiểm hết mọi từ. Giữ nguyên toàn bộ 2.434 thẻ cũ. Bảng delta: `docs/cambridge-lesson-additions-v3.6.tsv`. Tiếp theo: Unit 16–20.

## Bổ sung v3.7

188 thẻ mới; Unit 16: +40; Unit 17: +42; Unit 18: +36; Unit 19: +38; Unit 20: +32. Đối chiếu chọn lọc bài học trang in 84–107 và transcript 164–166. Không tuyên bố đã thu hết mọi từ. Giữ nguyên toàn bộ 2.650 thẻ trước đó, nối thẻ mới cuối mỗi Unit. Bảng delta: `docs/cambridge-lesson-additions-v3.7.tsv`. Tiếp theo: rà bổ sung Unit 21–25; kiểm tra IPA và nhiều nghĩa.

## Bổ sung v3.8

200 thẻ mới; Unit 21: +37; Unit 22: +52; Unit 23: +45; Unit 24: +32; Unit 25: +34. Đối chiếu chọn lọc trang in 110–129, đáp án 152–156 và Recording 22 (166). Hoàn thành lượt rà bổ sung 25 Unit, không đồng nghĩa bao phủ mọi từ trong sách. Giữ nguyên 2.838 thẻ trước đó. Bảng delta: `docs/cambridge-lesson-additions-v3.8.tsv`. Tiếp theo: kiểm toán độ bao phủ theo trang, từ nhiều nghĩa, collocation, IPA; kiểm thử giao diện.

## Deep Audit v3.9

141 thẻ mới; Unit 1: +28; Unit 2: +25; Unit 3: +32; Unit 4: +23; Unit 5: +33. Đối chiếu Wordlist trang 167–168, bài học 8–29, đáp án 132–136 và transcript 157–160. 274 phiên âm chép từ Wordlist, chuẩn hóa ký hiệu; 4 trường hợp chỉ ghi phiên âm của từ chính, có nhãn IPA riêng. Không tự tạo IPA cho cụm chưa có phiên âm trong sách. 46 ghi chú cách dùng do AI biên soạn; 12 thẻ điều chỉnh nghĩa/ví dụ. Giữ toàn bộ khóa và thứ tự 3.038 thẻ cũ; dữ liệu gốc của từng dòng nguồn vẫn lưu trong source.entries và bảng audit. Bảng sửa đổi: `docs/cambridge-deep-audit-v3.9.tsv`; phiên âm: `docs/cambridge-ipa-v3.9.tsv`. Đây là lượt kiểm tra chuyên sâu có chọn lọc, không đảm bảo mọi từ trong sách hoặc IPA ngoài Wordlist. Tiếp theo: Unit 6–10.

## Deep Audit v3.10

91 thẻ mới; Unit 6: +16; Unit 7: +18; Unit 8: +21; Unit 9: +19; Unit 10: +17. Đối chiếu Wordlist trang 168–169, các trang 33, 37, 39, 43, 49 và transcript 160–162. 225 phiên âm từ Wordlist (2 mục chỉ phiên âm từ chính; gắn nhãn), 61 ghi chú cách dùng tự biên soạn, 10 thẻ điều chỉnh nghĩa/ví dụ. Không xác nhận đã rà mọi trang hay mọi nghĩa, IPA chưa kiểm chứng độc lập. Bảo toàn khóa và vị trí 3.179 thẻ cũ; giữ dữ liệu nguồn cũ. Tiếp theo: Unit 11–15.

## Deep Audit v3.11

87 thẻ mới; Unit 11: +16; Unit 12: +15; Unit 13: +14; Unit 14: +19; Unit 15: +23. Đối chiếu chọn lọc Wordlist 169–171, bài học 59, 65, 69, 75, 79 và transcript 162–164. 304 mục IPA từ Wordlist (exhaust fumes chỉ phiên âm từ chính), 62 ghi chú tự biên soạn, 6 thẻ sửa nghĩa/ví dụ. Giữ nguyên khóa và thứ tự 3.270 thẻ cũ; giữ nguồn gốc các dòng audit. Chưa rà mọi trang, chưa xác minh IPA độc lập. Tiếp theo: Unit 16–20.

## Deep Audit v3.12

74 thẻ mới; Unit 16: +17; Unit 17: +14; Unit 18: +11; Unit 19: +16; Unit 20: +16. Đối chiếu Wordlist 171–172, bài học 85, 91, 95, 99, 103 và transcript 164–166. 355 thẻ có IPA từ Wordlist (356 dòng phiên âm, riêng exposé/expose có hai dạng; hai cụm chỉ ghi IPA của từ chính). Ký hiệu được chuẩn hóa, chưa đối chiếu từ điển độc lập. 72 ghi chú tự biên soạn; 7 thẻ rà lại nghĩa/ví dụ. Giữ nguyên khóa và vị trí 3.357 thẻ cũ, bảo toàn dòng nguồn. Chưa rà mọi trang hoặc mọi nghĩa. Tiếp theo Unit 21–25.

## Deep Audit v3.13

82 thẻ mới; Unit 21: +18; Unit 22: +15; Unit 23: +20; Unit 24: +14; Unit 25: +15. Đã xem trực tiếp toàn bộ trang in 110–129, rà chọn lọc các mục từ và cách dùng. 98 ghi chú cách dùng tự biên soạn, 10 thẻ sửa nghĩa/ví dụ. IPA của choice lấy từ trích đoạn từ điển trang 112; không suy IPA toàn từ từ bảng nguyên âm. Giữ nguyên 3.431 khóa và thứ tự cũ. Vòng rà theo 25 Unit hoàn tất, chưa đồng nghĩa bao phủ toàn bộ sách. Các nghĩa/ghi chú bổ sung do AI biên soạn; IPA chưa đối chiếu từ điển độc lập. Tiếp theo: kiểm toán nguồn và dữ liệu toàn bộ, kiểm thử trình duyệt.

## Final Data Audit v3.14 — vòng 1

Kiểm tra toàn bộ 3.515 thẻ Cambridge, 3.132 dòng nguồn (1.269 dòng Wordlist), đối chiếu khớp từng trường dữ liệu trong bảng audit với source.entries. Bảo toàn 3.513 khóa và vị trí cũ. Thêm 2 thẻ từ trang in 109/113; xác định lại 59 tham chiếu Unit 21 từ khoảng trang thành trang cụ thể. Điều chỉnh 24 nghĩa/ví dụ để phân biệt số ít/số nhiều và từ loại; bản nghĩa/ví dụ cũ vẫn ở dòng nguồn. Phát hiện 42 nhóm có nghĩa trùng chính xác (85 thẻ), giữ khóa, thêm gợi ý hình thức chữ trong câu hỏi Việt-Anh; loại đáp án nhiễu trùng nghĩa trong bài nhận diện. Không xóa biến thể đã học.

Bảng `cambridge-page-index-v3.14.tsv` thống kê 114 trang bài học: 10 trang chưa có tham chiếu cụ thể. Số dòng nguồn theo trang không chứng minh đầy đủ từ vựng trên trang. `cambridge-review-queue-v3.14.tsv` liệt kê 266 dòng nguồn chỉ có khoảng trang và 102 thẻ Wordlist thiếu IPA (bao gồm các cụm không có IPA in trong sách). Các thống kê là kết quả kiểm toán cấu trúc dữ liệu, chưa phải xác minh toàn bộ nội dung từng trang. PDF là bản scan không có lớp văn bản; tiếp tục kiểm tra trực quan các mục nguồn, không tự đánh dấu đã kiểm chứng.

Các tệp `cambridge-data-changes-v3.14.tsv`, `cambridge-ambiguities-v3.14.tsv`, `cambridge-audit-summary-v3.14.json` ghi rõ phạm vi và kết quả.

Kiểm thử v3.14: năm bộ Node regression (`cambridge_decks`, `vocabulary_library`, `vocabulary_practice`, `guardian_model`, `guardian_nursery`) đạt; hai tệp JS sửa đều qua `node --check`. Đã thử Playwright/Chromium trên bản ghép repo nhưng chính sách môi trường chặn truy cập máy chủ cục bộ (`ERR_BLOCKED_BY_ADMINISTRATOR`); chưa có kết quả kiểm thử giao diện.

## Source Verification v3.15

Đã xem trực tiếp 16 trang in 114–129, đáp án 153 và 155, cùng 10 trang chưa có tham chiếu (21, 32, 45, 51, 67, 77, 89, 101, 104, 107). Xác định trang cụ thể cho 265/266 dòng khoảng trang (bao gồm đáp án và dạng chuẩn hóa từ bài tập); 1 dòng apply for của Unit 25 chưa xác minh, giữ khóa và gắn cảnh báo. Thêm 29 thẻ mới từ 10 trang đã rà. 114/114 trang bài học có ít nhất một tham chiếu cụ thể, không đồng nghĩa độ bao phủ từ vựng 100%. Tổng 3544 thẻ Cambridge; giữ nguyên thứ tự và khóa 3515 thẻ trước đó. Các dòng nguồn chính xác từ trước chưa được kiểm chứng lại toàn bộ; IPA còn cần đối chiếu độc lập.

Kiểm thử v3.15: 5 bộ Node regression đạt; chưa chạy lại kiểm thử giao diện trình duyệt.

## Pronunciation & Language Quality v3.16

Đã mở lại Wordlist tr. 167–172. 102 thẻ chưa có IPA được bổ sung IPA tham khảo Anh-Anh tự biên soạn (không phải phiên âm in trong sách); 9 thẻ chỉ có IPA từ chính được bổ sung cách đọc cả cụm, giữ nguyên IPA nguồn. 60 thẻ ngoài Wordlist được bổ sung IPA tham khảo/biến thể, gồm minute. 6 thẻ có đối chiếu giới hạn qua trích đoạn kết quả tra Cambridge Dictionary; trang đầy đủ bị chặn truy cập, không coi toàn bộ IPA đã xác minh độc lập. Trọng âm và dạng yếu của cụm có thể thay đổi theo ngữ cảnh. 43 ghi chú cách dùng, chính tả và từ loại bổ sung; giữ nguyên khóa, vị trí, nghĩa/ví dụ và dữ liệu nguồn của 3.544 thẻ. Xem bảng IPA, language-quality, dictionary-checks, review-queue và audit-summary v3.16. Chưa xác minh hết nội dung nguồn hoặc tất cả IPA ngoài Wordlist.

Kiểm thử v3.16: 5 bộ Node regression đạt, gồm kiểm tra IPA Wordlist và phân loại nguồn. Playwright/Chromium bị chặn khi mở máy chủ cục bộ (ERR_BLOCKED_BY_ADMINISTRATOR), chưa xác nhận giao diện thực tế.

## Pronunciation v3.17

Bổ sung IPA cho 528 thẻ ngoài Wordlist (từ đơn hoặc từ ghép không có dấu cách), gồm 439 thẻ IPA Anh-Anh tham khảo biên soạn thủ công và 89 thẻ tham chiếu IPA đã có từ Wordlist Unit khác. Không dùng IPA tổng hợp tự động. Đối chiếu chọn lọc 6 cách đọc chính qua trích đoạn Cambridge Dictionary; các cách đọc khác chưa được xác minh độc lập. Không thay đổi bất kỳ từ, nghĩa, ví dụ, nguồn sách, IPA cũ hoặc thứ tự nào. Có 1849/3544 thẻ có IPA; 1695 thẻ chưa có, trong đó 372 khóa không có dấu cách. Xem cambridge-ipa-v3.17.tsv, cambridge-review-queue-v3.17.tsv và audit-summary. Chưa xác minh toàn bộ IPA, chưa kiểm thử UI.

## Pronunciation v3.18

Bổ sung 372 thẻ (361 khóa khác nhau giữa các Unit) từ đơn hoặc từ ghép không có dấu cách, IPA Anh-Anh tham khảo do AI biên soạn thủ công. 4 thẻ đối chiếu trích đoạn Cambridge Dictionary (nascent, homogenisation/homogenization, patronage, exquisite). Không coi các IPA ngoài sách là IPA nguồn gốc hoặc đã xác minh đầy đủ. Giữ nguyên khóa, thứ tự, nghĩa, ví dụ, nguồn và IPA cũ. 2221/3544 thẻ có IPA; 1323 còn thiếu đều là khóa có dấu cách. Ghi chú dạng yếu và khác biệt trọng âm theo từ loại tại một số thẻ. Xem bảng IPA, dictionary-checks, review-queue và audit-summary v3.18. Tiếp theo: cụm từ, ưu tiên collocation trọng tâm.

Kiểm thử v3.18: 5/5 bộ Node regression đạt; chưa chạy lại trình duyệt.

## Pronunciation v3.19

Bổ sung 1323 thẻ cụm từ, gồm 111 IPA biên soạn thủ công, 15 tham chiếu IPA cả cụm từ Unit khác, 376 bản nháp ghép âm từ dữ liệu và 821 bản nháp có hỗ trợ eSpeak 1.48.15 (en-gb). Tất cả đều chưa kiểm chứng độc lập cả cụm; các thành phần eSpeak không ghi trọng âm từ chưa xác minh, trọng âm câu và dạng yếu tùy ngữ cảnh. Không coi là IPA in trong sách. Giữ nguyên mọi khóa, thứ tự, nghĩa, ví dụ, nguồn sách và IPA cũ. 3544/3544 có trường IPA, không phải 3544 phiên âm đã xác minh. Xem bảng IPA và hàng đợi rà tiếp.

Kiểm thử v3.19: 5/5 bộ Node regression đạt; chưa kiểm thử giao diện trình duyệt.

## Pronunciation Verification v3.20

Rà biên tập thủ công 261 bản nháp ghép âm/eSpeak của Unit 1–5; 153 thẻ sửa IPA, 108 thẻ giữ IPA sau rà. Đối chiếu chọn lọc 11 thành phần theo thẻ (không xác minh cả cụm); bản ghi có URL và phạm vi đối chiếu. Không sửa Wordlist gốc, khóa, thứ tự, nghĩa, ví dụ hoặc dữ liệu nguồn. Còn 936 bản nháp ghép âm/eSpeak chưa qua lượt biên tập này. Tất cả 1.323 thẻ cụm từ v3.19 vẫn cần kiểm chứng độc lập toàn cụm. IPA cũ lưu trong trường ipaPreviousDraft và bảng TSV. Tiếp theo: Unit 6–10.

Kiểm thử v3.20: 5/5 bộ Node regression đạt; chưa chạy lại kiểm thử trình duyệt.

## Pronunciation Verification v3.21

Rà biên tập thủ công 197 bản nháp ghép âm/eSpeak Unit 6–10; 119 sửa IPA, 78 giữ nguyên. Đối chiếu 8 thẻ qua trích đoạn từ điển Cambridge (7 mục từ khác nhau, gồm conveyor belt là mục cả cụm; các mục khác chỉ thành phần). Trang đầy đủ bị chặn; không khẳng định xác minh độc lập toàn bộ. Giữ nguyên khóa, thứ tự, nghĩa, ví dụ, nguồn sách, IPA ngoài phạm vi. Còn 739 thẻ ghép âm/eSpeak chưa qua lượt biên tập. IPA cũ lưu trong ipaPreviousDraft và TSV. Tiếp theo Unit 11–15.

Kiểm thử v3.21: 5/5 bộ Node regression đạt; chưa kiểm thử trình duyệt.

## Pronunciation Verification v3.22

Rà biên tập thủ công 200 bản nháp ghép âm/eSpeak Unit 11–15; 105 sửa IPA, 95 giữ nguyên. Đối chiếu 7 thẻ qua trích đoạn từ điển Cambridge (7 mục từ thành phần, không xác minh cả cụm). Chưa kiểm tra audio; không khẳng định xác minh độc lập toàn bộ. Giữ nguyên khóa, thứ tự, nghĩa, ví dụ, nguồn sách, IPA ngoài phạm vi. Còn 539 thẻ ghép âm/eSpeak chưa qua lượt biên tập. IPA cũ lưu trong ipaPreviousDraft và TSV. Tiếp theo Unit 16–20.

## Pronunciation Verification v3.23

Rà biên tập thủ công 261 bản nháp ghép âm/eSpeak Unit 16–20; 134 sửa IPA, 127 giữ nguyên. Đối chiếu 15 thẻ qua trích đoạn từ điển Cambridge (13 mục từ khác nhau, gồm một mục từ cả cụm; không xác minh các cụm còn lại). Chưa kiểm tra audio; không khẳng định xác minh độc lập toàn bộ. Giữ nguyên khóa, thứ tự, nghĩa, ví dụ, nguồn sách, IPA ngoài phạm vi. Còn 278 thẻ ghép âm/eSpeak chưa qua lượt biên tập. IPA cũ lưu trong ipaPreviousDraft và TSV. Tiếp theo Unit 21–25.

## Pronunciation Verification v3.24

Rà biên tập thủ công 278 bản nháp ghép âm/eSpeak Unit 21–25; 146 sửa IPA, 132 giữ nguyên. Đối chiếu 3 thẻ qua trích đoạn từ điển Cambridge (3 mục từ khác nhau; không xác minh cả cụm). Chưa kiểm tra audio; không khẳng định xác minh độc lập toàn bộ. Giữ nguyên khóa, thứ tự, nghĩa, ví dụ, nguồn sách, IPA ngoài phạm vi. Còn 0 thẻ ghép âm/eSpeak chưa qua lượt biên tập. IPA cũ lưu trong ipaPreviousDraft và TSV. Hoàn thành vòng rà bản nháp; tiếp theo kiểm tra chất lượng ngôn ngữ và giao diện.

## Semantic & Context Audit v3.25

Rà biên tập trường ngôn ngữ do AI soạn ở Unit 1–5 (738 thẻ). Sửa 132 thẻ khác nhau: 76 nhãn từ loại còn thiếu, 53 nghĩa, 6 ví dụ, 81 ghi chú cách dùng (có giao nhau). Không thay đổi nguồn sách, IPA, khóa hay thứ tự thẻ. Đây là rà nội dung học, không phải xác minh từ điển độc lập hoặc rà lại từng trang PDF. Bảng thay đổi: `docs/cambridge-semantic-audit-v3.25.tsv`. Tiếp theo Unit 6–10.

## Semantic & Context Audit v3.26

Rà biên tập trường ngôn ngữ do AI soạn ở Unit 6–10 (671 thẻ). Sửa 154 thẻ khác nhau: 65 nhãn từ loại còn thiếu, 48 nghĩa, 2 ví dụ, 124 ghi chú cách dùng (có giao nhau). Không thay đổi nguồn sách, IPA, khóa hay thứ tự thẻ. Đây là rà nội dung học, không phải xác minh từ điển độc lập hoặc rà lại từng trang PDF. Bảng thay đổi: `docs/cambridge-semantic-audit-v3.26.tsv`. Tiếp theo Unit 11–15.

## Semantic & Context Audit v3.27

Rà biên tập trường ngôn ngữ do AI soạn ở Unit 11–15 (719 thẻ). Sửa 163 thẻ khác nhau: 86 nhãn từ loại còn thiếu, 41 nghĩa, 3 ví dụ, 163 ghi chú cách dùng (có giao nhau). Không thay đổi nguồn sách, IPA, khóa hay thứ tự thẻ. Đây là rà nội dung học, không phải xác minh từ điển độc lập hoặc rà lại từng trang PDF. Bảng thay đổi: `docs/cambridge-semantic-audit-v3.27.tsv`. Tiếp theo Unit 16–20.

## Semantic & Context Audit v3.28

Rà biên tập trường ngôn ngữ do AI soạn ở Unit 16–20 (722 thẻ). Sửa 143 thẻ khác nhau: 79 nhãn từ loại còn thiếu, 41 nghĩa, 2 ví dụ, 143 ghi chú cách dùng (có giao nhau). Không thay đổi nguồn sách, IPA, khóa hay thứ tự thẻ. Đây là rà nội dung học, không phải xác minh từ điển độc lập hoặc rà lại từng trang PDF. Bảng thay đổi: `docs/cambridge-semantic-audit-v3.28.tsv`. Tiếp theo Unit 21–25.


## Semantic & Context Audit v3.29

Rà biên tập chọn lọc Unit 21–25 (694 thẻ trong phạm vi): 143 thẻ cải thiện, 86 nhãn từ loại, 23 nghĩa, 3 ví dụ, 143 ghi chú cách dùng. Giữ nguyên khóa, thứ tự, IPA và nguồn sách. Không phải xác minh độc lập toàn bộ bằng từ điển hay PDF. Bảng thay đổi: `docs/cambridge-semantic-audit-v3.29.tsv`. Hoàn thành vòng rà theo nhóm Unit, chưa bảo đảm mọi thẻ đều chính xác.
