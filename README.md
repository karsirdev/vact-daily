# Luyện V-ACT mỗi ngày

Mỗi ngày 3 đề luyện Đánh giá năng lực ĐHQG-HCM (V-ACT) ở 3 mức: Vững 900, Bứt phá 1000, Chạm 1100.
Mỗi đề có 40 câu làm trong 50 phút, theo đúng ma trận của 4 phần. Trang có chuỗi ngày, gợi ý trước lời giải và chế độ tự sửa sai.

- HTML/CSS/JS thuần, không cần build. Chạy được trên mọi web host tĩnh.
- Là PWA: cài được lên màn hình chính và dùng offline.
- Tiến độ của mỗi người lưu trong trình duyệt của người đó (localStorage). Muốn chuyển máy thì vào Cài đặt → Sao lưu.

## Đưa lên mạng (chọn 1 cách)

### GitHub Pages
1. Tạo repo mới, ví dụ `vact-daily`, rồi đẩy toàn bộ file trong thư mục này lên nhánh `main`.
2. Vào repo → Settings → Pages → Source: "Deploy from a branch" → chọn `main` / `/ (root)` → Save.
3. Sau khoảng 1 phút, trang có ở `https://<tên-github>.github.io/vact-daily/`.

### Netlify (không cần git)
Vào https://app.netlify.com/drop rồi kéo cả thư mục này thả vào. Netlify sẽ cho bạn một link ngay.

### Chạy thử trên máy
```bash
python3 -m http.server 8000   # rồi mở http://localhost:8000
```
(Service worker chỉ chạy qua http(s), không chạy được khi mở file:// trực tiếp.)

## Cấu trúc
| File | Vai trò |
|---|---|
| `index.html` | Khung trang |
| `style.css` | Giao diện (sáng/tối, mobile) |
| `gen.js` | Sinh câu Toán theo ngày (seed theo ngày + mức), đáp án tính bằng code |
| `gen2.js` | Sinh Logic, Phân tích số liệu, Suy luận khoa học (Lí/Hóa/Sinh) |
| `bank.js` | Ngân hàng câu Tiếng Việt & Tiếng Anh, thêm câu mới vào đây |
| `app.js` | Trạng thái, chuỗi ngày, làm bài, chấm, sửa sai, cài đặt, sao lưu |
| `sw.js`, `manifest.webmanifest`, `icon*` | PWA |

Mỗi lần sửa file và deploy lại, nhớ đổi `VERSION` trong `sw.js` để máy người dùng tải bản mới.

## Thêm câu vào ngân hàng
Trong `bank.js`, mỗi câu có dạng:
```js
{ id: 'tv-99', d: 2, q: 'Câu hỏi', o: ['Đáp án đúng', 'Sai 1', 'Sai 2', 'Sai 3'], a: 0, h: 'Gợi ý (không lộ đáp án)', s: 'Lời giải' }
```
Luôn đặt đáp án đúng ở vị trí `a: 0`, trang sẽ tự xáo thứ tự đáp án. `d` là độ khó: 2 = thông hiểu, 3 = vận dụng.
Câu dạng cụm (một đoạn văn dùng cho nhiều câu) thì dùng `stem` và `qs: [...]`, xem các mục `tv-c1`, `ta-c1` để làm mẫu.

Lưu ý: điểm quy đổi tuyến tính theo số câu đúng, mỗi phần 300 điểm, chỉ để tham khảo. V-ACT thật chấm theo IRT.
