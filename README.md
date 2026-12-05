# Trắc nghiệm Offline + AI

Web app tĩnh giúp dán câu hỏi trắc nghiệm từ LMS, tách câu hỏi/đáp án, dùng Gemini AI đề xuất đáp án, kiểm tra/sửa tay và lưu offline vào `localStorage`.

## Cách chạy

1. Tải hoặc clone thư mục dự án.
2. Bấm đúp file `index.html` để mở trực tiếp trong trình duyệt (không cần cài đặt, không cần server).
3. Để chạy kiểm thử bộ phân tích câu hỏi và đáp án, mở đúp file `tests.html` trong trình duyệt.

## Cách lấy và nhập Gemini API Key

1. Truy cập [Google AI Studio](https://aistudio.google.com/apikey) và tạo một API key cá nhân.
2. Trong ứng dụng, bấm nút **Cài đặt** ở góc trên bên phải.
3. Dán key vào ô **Gemini API Key**, chọn model (mặc định `gemini-flash-latest`), thiết lập giới hạn lượt gọi/ngày nếu muốn theo dõi ước tính, rồi bấm **Kiểm tra key** và **Lưu**.
4. Sau khi lưu, key chỉ hiển thị ở dạng che; bạn có thể bấm **Xoá key** bất cứ lúc nào.

## Bảo mật

- **Key chỉ lưu trong trình duyệt của bạn** (`localStorage` với khoá riêng `quizapp.settings`, tách biệt hoàn toàn với dữ liệu bài thi `quizapp.exams` và `quizapp.folders`).
- **Không bao giờ commit key** lên Git/GitHub hoặc chèn key trực tiếp vào mã nguồn, file test, hay bản deploy công khai (GitHub Pages, Netlify, v.v.).
- **Không chia sẻ bản sao mã nguồn** nếu bạn đã chỉnh sửa hoặc thêm file cấu hình chứa key.
- **Nếu lỡ làm lộ key**: hãy truy cập ngay [Google AI Studio](https://aistudio.google.com/apikey), tìm key bị lộ và chọn **Delete / Revoke** để vô hiệu hoá key đó ngay lập tức, sau đó tạo key mới.
