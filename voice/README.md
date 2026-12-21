# Giọng đọc À Ơi Concept

Cài Python 3.12 cho Windows và mở `voice/start.cmd` từ bản sao repo. Lần đầu cần Internet để cài gói và tải [VieNeu v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS). Khi thấy Uvicorn báo sẵn sàng, mở http://127.0.0.1:8765/ và giữ cửa sổ lệnh mở.

Nếu dùng trang GitHub Pages trên cùng laptop, chọn **Kết nối VieNeu** và cho phép kết nối cục bộ nếu trình duyệt hỏi. Nếu bị chặn, mở địa chỉ 127.0.0.1 ở trên. GitHub Pages chỉ lưu giao diện. Không mở cổng 8765 ra Internet.

Chọn giọng và bấm **Nghe thử**. Chỉnh tốc độ trước khi phát, sau đó bấm **Đọc lời dẫn**. Mỗi lượt tối đa 3.000 ký tự, một lượt tại một thời điểm. Chọn **Trình duyệt** để dùng giọng hệ thống. Dùng OBS Application Audio Capture cho trình duyệt đang mở bảng điều khiển. Cửa sổ 9:16 chỉ hiển thị hình ảnh.

Chạy `node voice/test_player.cjs` để kiểm tra bộ phát. Khi máy chủ đã chạy, dùng `.voice-env\Scripts\python.exe voice\test_stream.py` từ thư mục gốc để đo thời gian tổng hợp và ghi đè bản nghe thử voice-demo.wav.
