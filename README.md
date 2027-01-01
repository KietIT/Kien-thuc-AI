# AI Atlas

Thư viện ôn tập cá nhân bằng tiếng Việt. Dự án dùng React, TypeScript và Vite. Đã kiểm tra với Node.js 24 trên Windows.

## Bản trên GitHub và Netlify

Khi có commit mới được push lên `main`, Netlify tự build bằng Node.js 24 với `npm run build` và xuất bản thư mục `dist` lên [AI Atlas](https://kien-thuc-ai-kietit.netlify.app/). Kiểm tra [lịch sử triển khai](https://app.netlify.com/projects/kien-thuc-ai-kietit/deploys) theo mã commit. Nếu build lỗi, website tiếp tục phục vụ bản đã xuất bản gần nhất.

Clone [Kien-thuc-AI](https://github.com/KietIT/Kien-thuc-AI), dùng Node.js 24 và chạy `npm ci` rồi `npm run dev`. Dùng `npm run build` để tạo website tĩnh trong `dist`. Netlify đọc cấu hình ở `netlify.toml`. Ứng dụng dùng đường dẫn theo hash nên có thể mở trực tiếp một bài giảng.

Repo có mã nguồn, ảnh trang đã xử lý, chỉ mục, lời giảng, kịch bản và công cụ biên tập. Trình phát dùng [GitHub Releases](https://github.com/KietIT/Kien-thuc-AI/releases) khi không có bộ MP4 cục bộ. Để chạy ngoại tuyến, đặt các tệp theo quy ước bên dưới rồi khởi động lại Vite. Các ảnh chụp nguyên màn hình trước khi cắt, bộ đệm OCR và môi trường biên tập trên máy cá nhân không nằm trong repo. Các bước tái tạo dữ liệu bên dưới chỉ áp dụng cho máy biên tập.

### Thêm hoặc thay video trên máy biên tập

1. Làm việc trên `main`. Lưu MP4 hoàn chỉnh vào `public/pilot/16-02.mp4` cho Học chi tiết hoặc `public/lessons/16-02.mp4` cho Ôn nhanh. Thay `16-02` bằng ID có trong `public/library.json`. Mỗi phiên bản có một tệp cho mỗi trang.
2. Nếu thêm trang mới hoặc đổi lời giảng, commit dữ liệu trang, ảnh và JSON lời giảng cùng tên tương ứng. MP4 được bỏ qua bởi Git. Khi chỉ đổi MP4 thì bỏ qua bước commit.
3. Chạy `git push origin main`. Hook `pre-push` trên máy biên tập tải video mới hoặc thay đổi lên GitHub Releases công khai, kể cả khi Git báo `Everything up-to-date`. Sau khi kiểm tra kích thước và SHA-256, hook cập nhật [chỉ mục video](https://github.com/KietIT/Kien-thuc-AI/blob/media-index/videos.json) bằng một commit riêng trên nhánh `media-index`. Website đọc chỉ mục khi mở tab Video. Mở lại tab sau khoảng 30 giây nếu còn thấy bản cũ. Thay MP4 không tự tạo lời giảng hay thay đổi các mốc trong JSON.

Hook chạy trước khi Git gửi commit. Nếu đồng bộ lỗi, sửa lỗi được báo rồi push lại. Tệp đã xác minh được tái sử dụng. Xóa tệp cục bộ không xóa bản công khai. Bản gốc nằm trong `media-v1`, các bản cập nhật dùng URL có mã SHA-256 trong `media-v2` trở đi. Netlify tiếp tục build khi `main` có commit mới.

Trên máy biên tập mới, cài Node.js 24, Git và [GitHub CLI](https://cli.github.com/), đăng nhập bằng `gh auth login` với quyền ghi repo rồi chạy `npm run media:install` một lần trong bản clone. Chỉ bật hook trên máy có video sẵn sàng công khai. Chạy `npm run media:check` để đối chiếu MP4 với chỉ mục mà không tải lên. Dùng lệnh này thay cho `git push --dry-run` vì Git vẫn có thể gọi hook khi chạy thử. `git push --no-verify` sẽ bỏ qua hook. Dùng `npm run media:test` để chạy kiểm thử mô phỏng.

## Mở website

Chạy `npm run dev` tại thư mục dự án và mở [AI Atlas](http://127.0.0.1:5173). Nếu vừa sao chép dự án sang máy khác, chạy `npm ci` trước. Dùng đúng địa chỉ và cổng để trình duyệt nhận lại dữ liệu đã lưu.

- Tìm kiếm không dấu bằng Ctrl + K hoặc ⌘ + K.
- Trong trình đọc, dùng phím mũi tên trái và phải để chuyển trang. Bấm ảnh để phóng to.
- Chọn **Từng câu** trên các trang hỗ trợ để đọc riêng từng vùng câu hỏi và đáp án.
- Chọn **Video** để xem bài giảng của trang hiện tại. Bấm dòng lời giảng để phát từ mốc đó hoặc chọn **Mẹo nhớ** để tua đến cuối bài. Trình duyệt ghi nhớ tốc độ và vị trí xem riêng từng trang. Có thể mở thẳng [Nền tảng AI](http://127.0.0.1:5173/#video/16-02).
- Ghi chú, đánh dấu, tiến độ và trang gần nhất nằm trong localStorage của trình duyệt. Xóa dữ liệu trang web sẽ xóa các mục này.

## Dữ liệu

24 thư mục gốc chứa 411 ảnh PNG, một ảnh JPG và một tệp văn bản. Ảnh trong `public/pages` giữ phần tài liệu của ảnh chụp, bỏ thanh trình duyệt và phần nền ngoài. ID có dạng mã bộ và số thứ tự tệp, tính cả bìa. Số này có thể khác số trang in trên tài liệu.

`public/library.json` có 412 bản ghi và 974 vùng đọc riêng tách từ 88 trang. Vùng đọc có thể bị lệch hoặc thiếu phần cuối. Số vùng không phải số câu hỏi độc lập đã được kiểm chứng. Ảnh nguồn có chỗ thiếu trang, cắt mất nội dung hoặc đánh số không liên tục. Ví dụ bộ GenAI chuyển từ câu 135 đến 211. Hãy kiểm tra ảnh khi dùng công thức, bảng, số liệu và mã lệnh.

- `tools/headings.py` lưu mục lục biên tập theo từng bộ.
- `tools/edited` lưu văn bản đã biên tập, gồm cả nội dung diễn đạt lại từ sơ đồ. Phần lớn các trang còn lại dùng OCR tự động, riêng tài liệu 4 kiến trúc Agent dùng văn bản đi kèm.
- `src/practice.ts` có 49 câu luyện nói và gợi ý biên soạn theo tài liệu. Mỗi câu chứa ID của trang liên quan.
- `tools/regions.py` xác định các vùng đọc. `tools/publish.py` tạo lại chỉ mục từ bộ đệm OCR. Chạy `python -X utf8 tools/publish.py` sau khi sửa bản biên tập, trên máy có đủ thư mục gốc, Pillow, NumPy và `.ocr/text`. Thứ tự mã bộ dựa vào danh sách thư mục hiện tại trong `tools/sources.py`. Kiểm tra lại ánh xạ trước khi đổi tên hoặc thêm thư mục.

## Xử lý ảnh cục bộ

Website đã có dữ liệu tĩnh, không cần Python hay GPU để sử dụng. Công cụ tạo dữ liệu dùng bộ phát hiện PP-OCRv6 từ [RapidOCR](https://github.com/RapidAI/RapidOCR) chạy với ONNX Runtime. Bước đọc từng dòng dùng [PP-OCRv5 tiếng Việt](https://huggingface.co/meomeo163/PP-OCRv5-vi-latin-rec-v4) và bộ chạy PyTorch CUDA cho các phép toán của checkpoint này. Các thư mục `.ocr/boxes` và `.ocr/text` trên máy làm việc lưu tọa độ, văn bản và độ tin cậy trước biên tập.

[PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), RapidOCR và [VietOCR](https://github.com/pbcquoc/vietocr) đều công bố mã nguồn theo Apache-2.0. VietOCR tập trung nhận dạng dòng chữ. PaddleOCR có cả phát hiện và nhận dạng. RapidOCR cung cấp các mô hình chuyển đổi sẵn, thuận tiện khi chạy riêng bước phát hiện trên CPU. Tách hai bước cho phép dùng bộ nhận dạng chuyên tiếng Việt và xử lý lại từng trang. Giấy phép của mô hình và nội dung tài liệu cần được xem riêng trước khi phân phối.

## Video bài giảng

Mỗi trang có **Học chi tiết** trong `public/pilot` và **Ôn nhanh** trong `public/lessons`. Bộ [Học chi tiết](https://github.com/KietIT/Kien-thuc-AI/releases/tag/media-v2) gồm 412 bài, tổng cộng khoảng 82 giờ 38 phút. Giọng đọc chậm và khoảng nghỉ nằm trong MP4. Tốc độ ban đầu là 1×. Các bài [Ôn nhanh](https://github.com/KietIT/Kien-thuc-AI/releases/tag/media-v1) giữ nguyên. Chọn chương hoặc từng bước bên dưới video để tua. Thời điểm xem tiếp được lưu riêng cho từng phiên bản trên trình duyệt. Bản chi tiết mặc định mở khi vào trang.

Khi khôi phục từ bản sao lưu cũ, dùng tệp Học chi tiết từ `media-v2` theo mã SHA-256 trong `src/detailedMedia.json`. Ví dụ, lưu tệp `pilot-16-02-<sha256>.mp4` thành `public/pilot/16-02.mp4`. Mốc chương mới áp dụng cho bản thu này. Nếu muốn dùng bản trực tuyến, có thể chạy từ bản clone mới, không cần tải MP4.

Ngoài bài mẫu được viết liền mạch, các bài chi tiết dùng chương chọn theo trang, gồm phần dẫn trên ảnh, bài giải, tình huống thực hành, câu hỏi có khoảng dừng và mẹo nhớ. Bài cùng khái niệm có thể chia sẻ chương. Các trang có vùng phỏng vấn tách sẵn có thêm mốc tua đến từng vùng. Số thứ tự vùng tính từ đầu ảnh. Trang bìa giới thiệu bộ và xem trước một số bài.

### Dựng các bản chi tiết

Kịch bản và âm thanh nguồn cần có trước, gồm bản biên tập ban đầu trong `.ocr/lectures`, bản ôn nhanh trong `.ocr/seminar` và bài mẫu trong `.ocr/pilot`. Các tệp tạm này chỉ cần để biên tập video. Lệnh dưới đây dùng môi trường dựng trên máy biên tập. Chạy từng bước sau khi bước trước thành công.

```powershell
python -X utf8 tools/lectures/studio.py base
python -X utf8 tools/lectures/studio.py run base
foreach ($file in Get-ChildItem -LiteralPath tools/lectures/workshops -Filter *.txt) {
  D:/Anaconda/envs/torch.cuda.12.6/python.exe -X utf8 tools/lectures/workshop.py $file.BaseName
  if ($LASTEXITCODE -ne 0) { throw $file.Name }
  python -X utf8 tools/lectures/studio.py run $file.BaseName
  if ($LASTEXITCODE -ne 0) { throw $file.Name }
}
python -X utf8 tools/lectures/assemble.py
python -X utf8 tools/lectures/check_studio.py
python -X utf8 tools/lectures/catalog.py
```

Các tệp trong `tools/lectures/outlines` quy định thứ tự chương từng trang. Mỗi dòng mở đầu bằng mã trang bỏ dấu gạch ngang. Mã thường dùng ví dụ trên bảng và bài thực hành. Tiền tố `+` chọn riêng thực hành, `-` chọn riêng ví dụ, `@` dẫn sang phần giải thích trên trang liên quan và `!` trích một chương từ bài mẫu đánh số từ 0. Cách ghép bằng [PyAV](https://github.com/PyAV-Org/PyAV) giữ nguyên dữ liệu hình và tiếng đã mã hóa, tính lại mốc theo từng luồng. Cập nhật `src/lessonTimes.json` bằng lệnh catalog sau khi ghép lại. Chạy `npm run build` rồi `node tools/verify.mjs` để kiểm tra cả hai phiên bản.

### Ôn nhanh

Trong `public/lessons`, mỗi mã trang có một MP4 H.264/AAC 1920 × 1080 và một JSON chứa lời giảng theo thời gian. Tổng cộng 392 bài giảng và 20 video giới thiệu dài khoảng 16 giờ 22 phút, chiếm khoảng 2,66 GB. Website chỉ tải bài đang mở. Khi triển khai trên máy chủ khác, nên bật HTTP Range cho MP4 để tua nhanh.

Mở **Chương** bên dưới video để chuyển giữa phần đọc tài liệu, các ví dụ có lời giải và mẹo nhớ. Khi đến ví dụ, bấm từng bước trên bảng để nghe lại từ đầu bước đó. Video chuyển khung theo lời đọc, hiển thị ảnh gốc và phóng từng vùng ở trang có câu hỏi đã tách. Các trang cùng khái niệm có thể dùng chung ví dụ. Một số bài còn liên hệ tới hình và lời giải thích từ trang khác. Mỗi trang phỏng vấn có các ví dụ theo nhóm kiến thức. Lời đọc tổng hợp có thể phát âm chưa chuẩn thuật ngữ tiếng Anh. Dùng tab ảnh để đối chiếu công thức và đoạn mã đầy đủ.

### Bản học thử Nền tảng AI

Trang `#video/16-02` mở bản học chi tiết 34 phút 24 giây trong `public/pilot`. Chọn **Ôn nhanh** để nghe lại bản cũ. Hai bản có mốc xem tiếp riêng. Bài học dùng các tập thư và số liệu giả định.

Kịch bản riêng nằm ở `tools/lectures/pilot.txt`. Dòng `#` mở chương, `@` đặt tên bước, dấu `|` tách các trường trên hình và `~3` thêm ba giây suy nghĩ. Để dựng lại bản này, chạy lần lượt ba bước từ thư mục dự án, dùng môi trường Piper cho lệnh đầu tiên.

```powershell
D:/Anaconda/envs/torch.cuda.12.6/python.exe -X utf8 tools/lectures/pilot.py voice
$env:LECTURE_CACHE=".ocr/pilot"
node tools/lectures/render.mjs 16-02
Remove-Item Env:LECTURE_CACHE
python -X utf8 tools/lectures/pilot.py encode
python -X utf8 tools/lectures/verify.py --pilot
```

### Dựng lại trên máy biên tập

1. Phần dẫn theo ảnh và mẹo nằm ở `tools/lectures/scripts`. Mỗi dòng có mã trang, lời giảng và mẹo tách bằng dấu gạch đứng. Với các trang có vùng câu hỏi, dấu chấm phẩy phân tách lời từng vùng. `node tools/lectures/practice.mjs` tạo lại riêng `agent.txt` từ bộ câu hỏi đã biên tập nếu cần.
   - Các chương giải bài nằm ở `tools/lectures/course`. Mỗi chương có cấu trúc `mã|tiêu đề|dòng trên bảng~lời giảng|dòng tiếp theo~lời giảng`. Mỗi chương gồm 2 đến 6 bước, mỗi bước có thể gồm nhiều câu. Mã chương dùng chung toàn bộ thư viện.
   - Dòng `1602 spam:2 rings:4 memory:7 tasks:9 cycle` đặt chương `spam` sau hai câu dẫn đầu, chương `rings` sau bốn câu dẫn và tương tự. Nếu không có số, chương sẽ đứng trước mẹo cuối. Tham chiếu `@1603` lấy phần dẫn và ảnh của trang 16-03. Kiểm tra ánh xạ bằng `python -X utf8 tools/lectures/seminar.py`.
2. Chạy `python -X utf8 tools/lectures/batch.py` để cập nhật bài thiếu hoặc đổi lời. Truyền mã trang như `16-02` để dựng lại cả khi chỉ đổi hình, cách đọc hay bố cục. Lệnh cần Chrome, Node và môi trường dựng cục bộ. Môi trường Python tổng hợp giọng đọc có thể chọn qua biến `PIPER_PYTHON`.
3. Công cụ dùng [Piper](https://github.com/OHF-Voice/piper1-gpl) 1.9.3 (GPL-3.0-or-later) và ONNX Runtime GPU 1.22 trong `.ocr/voice-gpu`, với mô hình [vi_VN-vais1000-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/vi/vi_VN/vais1000/medium) cùng cấu hình đặt tại `.ocr`. Piper tổng hợp ngay trên máy, phù hợp xử lý theo lô. [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS) có khả năng song ngữ và kiến trúc khác, cần môi trường suy luận riêng. Giấy phép động cơ, mô hình và tài liệu là các phần riêng khi xem xét phân phối.
4. Hình được dựng bằng [explainer-video](https://github.com/doorlessai/explainer-video) (MIT) trong `.ocr/explainer-video` đã cài phụ thuộc. Chrome kiểm tra khung ngang và dọc, chỉ xuất MP4 ngang. Bước mã hóa dùng Pillow, NumPy, PyAV 19.1 trong `.ocr/video-lib` và pyloudnorm 0.2 trong `.ocr/levels`. Thư mục `.ocr` chứa công cụ, tệp trung gian và bộ đệm cục bộ, không cần để phát video hoặc dựng website từ nội dung đã xuất.

## Kiểm tra

- `npm run build` kiểm tra kiểu và tạo thư mục tĩnh `dist` để chạy ở gốc máy chủ HTTP.
- `node tools/verify.mjs` kiểm tra ảnh, bản ghi, tọa độ, liên kết luyện nói, video, lời giảng, mốc thời gian và tìm kiếm trên bản dựng.
- `python -X utf8 tools/lectures/verify.py` giải mã từng MP4 để kiểm tra hình, âm thanh và mốc lời giảng so với kịch bản.
- `npm test` chạy kịch bản Chrome với máy chủ phát triển đang mở. Có thể đặt `CHROME_PATH` để chỉ định trình duyệt và `URL` để kiểm tra địa chỉ khác.
