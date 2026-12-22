# VieNeu trên Windows — À Ơi Concept Studio

## Bật lại sau khi tắt máy

Trên laptop Dell đã cài sẵn VieNeu, mỗi lần khởi động lại Windows chỉ cần bật máy chủ một lần.

1. Mở File Explorer bằng **Windows + E**. Dán `D:\Projects\AoiConceptStudio\voice` vào thanh địa chỉ và nhấn **Enter**.
2. Nhấp đúp **start.cmd** (Windows có thể chỉ hiện tên **start**). Giữ cửa sổ lệnh mở, có thể thu nhỏ.
3. Chờ dòng `Uvicorn running on http://127.0.0.1:8765`. Dòng `Open ... when ready` xuất hiện sớm hơn, khi máy chủ vẫn đang khởi động.
4. Mở [Studio trên laptop](http://127.0.0.1:8765/). Trong **Giọng đọc**, chọn giọng VieNeu rồi bấm **Nghe thử**.

Nếu dùng [Studio trên GitHub Pages](https://16521803-star.github.io/AOiConceptStudio/) trên cùng laptop, bấm **Kết nối VieNeu**. Cho phép trang kết nối với máy cục bộ nếu trình duyệt hỏi. Nếu kết nối bị chặn, dùng Studio trên laptop.

Để bật nhanh lần sau, nhấp chuột phải vào **start.cmd**, chọn **Hiển thị thêm tùy chọn → Gửi đến → Màn hình nền (tạo lối tắt)**. Giữ file gốc trong thư mục voice.

## Tắt VieNeu

1. Bấm **Dừng** trong Studio để ngừng đọc.
2. Chọn cửa sổ lệnh đã mở bằng **start.cmd** và nhấn **Ctrl + C**. Chờ thông báo tắt máy chủ. Nếu có câu hỏi `Terminate batch job (Y/N)?`, nhập **Y** rồi nhấn **Enter**.
3. Nếu thấy `Press any key to continue`, nhấn phím bất kỳ để đóng cửa sổ.

Đóng tab web hoặc bấm **Dừng** chỉ ngừng phát âm thanh. Tắt hẳn laptop sẽ dừng máy chủ. Khi máy thức dậy sau chế độ ngủ, hãy kiểm tra trước khi mở thêm một phiên.

## Kiểm tra khi không nghe được giọng

- Mở [danh sách giọng](http://127.0.0.1:8765/voices). Nếu hiện danh sách tên giọng, máy chủ đã chạy. Quay lại Studio, bấm **Kết nối VieNeu** và chọn một giọng thay cho **Trình duyệt**.
- Nếu thấy lỗi `10048` hoặc `address already in use`, kiểm tra danh sách giọng trên. Nếu đã hiện giọng, đóng cửa sổ vừa báo lỗi và giữ phiên đang chạy.
- Nếu trang không mở, kiểm tra cửa sổ lệnh. Chờ máy chủ khởi động xong hoặc mở lại **start.cmd** nếu phiên trước đã tắt. Kiểm tra Internet nếu máy đang tải gói hoặc mô hình.
- Nếu không tìm thấy cửa sổ lệnh vì máy chủ chạy ẩn, có thể chọn **Khởi động lại** trong Windows sau khi lưu công việc. Sau đó bật bằng **start.cmd** để có cửa sổ điều khiển.

## Cài lần đầu và kiểm thử

Trên máy mới, cài Python 3.12 cho Windows kèm Python Launcher và mở `voice/start.cmd` từ bản sao repo. Lần đầu cần Internet để cài gói và tải [VieNeu v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS). Máy chủ chỉ lắng nghe trên 127.0.0.1.

Mỗi lượt tối đa 3.000 ký tự. Chỉnh tốc độ trước khi bấm **Đọc đoạn** hoặc **Phát cả bài**. Dùng OBS Application Audio Capture cho trình duyệt đang mở bảng điều khiển. Cửa sổ 9:16 chỉ hiển thị hình ảnh.

Chạy `node voice/test_player.cjs` để kiểm tra bộ phát. Khi máy chủ đã chạy, dùng `.voice-env\Scripts\python.exe voice\test_stream.py` từ thư mục gốc để đo thời gian tổng hợp và ghi đè bản nghe thử `voice-demo.wav`.
