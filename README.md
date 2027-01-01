# VSTEP C1 Mastery

Web ôn thi tiếng Anh Bậc 5 (C1) theo định dạng VSTEP.3-5, gồm 41 bài học, 323 câu luyện tập và 4 đề thi thử (3 đề đầy đủ, 1 đề rút gọn). Trang còn có khu học theo sách *Delta's Key to the TOEFL Test*, xếp từ dễ đến nâng cao. Trang chạy ngay trên máy, không cần cài thư viện hay tài khoản.

## Chạy trên máy

Cần có **Python 3** và một trình duyệt mới (Chrome, Edge, Safari hoặc Firefox).

### macOS

Nhấp đúp vào `start.command`. Trình duyệt sẽ tự mở <http://localhost:8080>.

Nếu macOS chặn file này, hãy dùng Terminal:

```bash
cd đường-dẫn-tới/vstep-c1-mastery
python3 -m http.server 8080
```

### Windows

Mở thư mục dự án, gõ `cmd` vào thanh địa chỉ rồi nhấn Enter. Sau đó chạy:

```bat
py -m http.server 8080
```

### Linux

```bash
python3 -m http.server 8080
```

Trên Windows, Linux hoặc khi chạy bằng Terminal, hãy tự mở <http://localhost:8080>. Giữ cửa sổ lệnh mở trong lúc học, và nhấn `Ctrl + C` để dừng.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Báo "Không thể đọc file JSON" | Bạn đang mở thẳng `index.html`. Hãy chạy theo hướng dẫn ở trên. |
| `Address already in use` | Cổng 8080 đang bận. Đổi sang cổng khác, ví dụ `python3 -m http.server 8090`, rồi mở <http://localhost:8090>. |
| Không tìm thấy lệnh `python3` hoặc `py` | Cài Python từ <https://www.python.org/downloads/>. |
| Không thấy bài mới sau khi cập nhật | Tải lại trang bằng `Ctrl + Shift + R` (macOS: `Cmd + Shift + R`). |
| Không ghi âm được phần Nói | Cấp quyền micro cho trang. Trình duyệt chỉ cho ghi âm trên `localhost` hoặc trang `https`. |
| Tra từ không ra nghĩa | Từ không có trong từ điển kèm theo sẽ được tra qua mạng, nên cần Internet. Kết quả tra qua mạng là tiếng Anh. |

## Sách Delta's TOEFL

Nút **Sách Delta's TOEFL** mở trang sách gốc kèm phiếu trả lời, chấm ngay từng câu và giải thích bằng tiếng Việt dựa trên lời giải của sách. Trang sách, đáp án và file nghe nằm trong `local/delta/`. Sách có bản quyền nên thư mục này **không được đưa lên git**: muốn học trên máy khác, hãy tự chép thư mục `local` sang. Khi không có thư mục đó, các phần còn lại vẫn chạy bình thường.

- Bản scan thiếu trang 353–362 (Quiz 1 phần Đọc) và trang 574–575 (lựa chọn câu 1–15 phần Nghe, Practice Test 3).
- File nghe do máy đọc theo lời thoại in trong sách, không phải băng gốc.

## Dữ liệu học tập

Tiến độ, từ đã lưu và bài thi đang làm được lưu trong trình duyệt, không gửi đi đâu. Dữ liệu sẽ mất nếu bạn xóa dữ liệu trình duyệt, và không tự chuyển sang trình duyệt, máy hay cổng khác. Bản ghi âm phần Nói mất khi tải lại trang.

## Cấu trúc thư mục

```text
index.html              Trang chính
start.command           Chạy nhanh trên macOS
css/styles.css          Giao diện
js/app.js               Toàn bộ xử lý của trang
data/books.json         Danh sách quyển, bài học và lý thuyết
data/questions.json     Câu hỏi luyện tập và đề thi thử (mockTests)
data/delta.json         10 bài tóm tắt theo sách Delta và câu hỏi
data/audio_links.json   File nghe, lời thoại và kịch bản đọc
data/dictionary.js      Từ điển Anh – Việt kèm theo
assets/audio/           File nghe
tools/make_audio.py     Tạo file nghe từ kịch bản
local/delta/            Trang sách, đáp án, file nghe (chỉ trên máy bạn)
```

## Thêm nội dung

**Thêm bài học**

1. Thêm bài vào `lessons` của một quyển trong `data/books.json`, với `id` chưa dùng.
2. Thêm câu hỏi vào `data/questions.json` dưới đúng `id` đó.

Mẫu câu hỏi (`answer` đếm từ 0, nên `1` là đáp án B):

```json
"b1-l11": [
  {
    "id": "b1-l11-q1",
    "type": "mcq",
    "prompt": "She ______ here since 2020.",
    "options": ["A. works", "B. has worked", "C. worked", "D. is working"],
    "answer": 1,
    "translation": "Cô ấy làm việc ở đây từ năm 2020.",
    "explanation": "Since + mốc thời gian đi với hiện tại hoàn thành."
  },
  {
    "id": "b1-l11-q2",
    "type": "fill",
    "prompt": "He is interested ______ history.",
    "acceptedAnswers": ["in"],
    "hint": "1 giới từ",
    "translation": "Anh ấy quan tâm đến lịch sử.",
    "explanation": "interested in + danh từ."
  }
]
```

**Thêm file nghe có sẵn:** chép file vào `assets/audio/`, thêm một mục có `title`, `src` và `transcript` vào `data/audio_links.json`, rồi đặt `audioId` của bài học bằng tên mục đó.

**Tạo file nghe từ kịch bản** (chỉ trên macOS, cần `ffmpeg`): viết lời thoại vào `segments` trong `data/audio_links.json`, đặt `src` là file sẽ tạo, rồi chạy:

```bash
brew install ffmpeg                                  # chỉ cần lần đầu
python3 tools/make_audio.py                          # tạo các file còn thiếu
python3 tools/make_audio.py --force audio-b2-l7      # tạo lại một file
```

## Lưu ý về nội dung

- Bài tập và đề thi thử do dự án tự biên soạn, không phải đề thi thật và chưa được giáo viên duyệt.
- Điểm thi thử chỉ là ước tính. Phần Viết và Nói do người học tự chấm.
- Định dạng đề dựa theo [tài liệu VSTEP.3-5 của ĐH Ngoại ngữ – ĐHQGHN](https://vstep.vnu.edu.vn/files/uploads/2020/12/Dinh-dang-VSTEP.3-5.pdf). Hãy hỏi trường để biết quy định và loại chứng chỉ được chấp nhận.
