# Học Lái Xe Hà Nội

Game mô phỏng học lái ô tô hạng B, bối cảnh Hà Nội và các cung đường dài khắp Việt Nam. Chạy không cần mạng.

## Chạy

| Máy | Cách chạy |
|---|---|
| Ubuntu | `chmod +x release/HocLaiXeHaNoi-1.8.0-linux-x86_64.AppImage` rồi mở file. Không cần cài thêm gì. |
| Windows 10/11 (64-bit) | Chạy `release/HocLaiXeHaNoi-CaiDat-1.8.0-x64.exe`, hoặc giải nén file `.zip` rồi mở `Học Lái Xe Hà Nội.exe`. File chưa ký số nên SmartScreen có thể cảnh báo: chọn *More info → Run anyway*. Bản `.zip` đã chạy thử trên Windows 10; trình cài đặt `.exe` chưa được cài thử. |
| Từ mã nguồn | `npm install`, sau đó `npm start` |

Thư mục `release/` không nằm trong kho mã nguồn: tự tạo bằng `npm run dist:linux` hoặc `npm run dist:win`.

Nếu máy yếu, vào **Cài đặt** và giảm chất lượng hình ảnh. Mức **Mượt** chạy nhanh nhất: bớt xe đỗ, cây và chi tiết ở xa; xe đang chạy và người qua đường vẫn giữ nguyên.

## Học theo thứ tự nào

Trang chủ xếp sẵn ba bước và nhớ phần đã xong:

1. **Học cơ bản**: bài nhập môn, luyện sa hình, biển báo (thư viện và câu hỏi).
2. **Ra đường**: lái phố, đường trường, xử lý tình huống, hành trình.
3. **Kiểm tra**: thi sa hình, thi trên đường, đường đua.

Khi bắt đầu lái, góc màn hình có danh sách việc cần làm (dây an toàn, nổ máy, vào số, hạ phanh tay). Mỗi việc xong tự đánh dấu.

## Chế độ

- **Bài học nhập môn**: buồng lái, côn, zíc zắc, dừng đúng vạch, khởi hành dốc, lùi.
- **Luyện 11 bài sa hình**: có vệt dẫn (G) và xe mẫu tự lái (N).
- **Thi sa hình hạng B**: 100 điểm, 18 phút, đạt từ 80.
- **Lái phố**: Hồ Gươm – phố cổ, Cầu Giấy. 
- **Hành trình Việt Nam**: 9 chuyến, 42 chặng, thời tiết đổi dọc đường, chấm 1–3 sao mỗi chặng. Vòng cung Tây Bắc, Hà Giang – Mã Pì Lèng, Quốc lộ 6 lên Điện Biên, dọc miền Trung, biển lên Đà Lạt, đường Hồ Chí Minh, miền Tây, chạy trước bão, xuyên Việt.
- **Đường trường và đèo núi**: 21 tuyến, tự chọn thời tiết. Ô Quy Hồ, Mã Pì Lèng, Khau Phạ, Pha Đin, Thung Khe, Tam Đảo, Đèo Ngang, Hải Vân, Khánh Lê, Prenn, Quốc lộ 1, Quốc lộ 2, ven biển, Tây Nguyên, miền Tây, cao tốc…
- **Xử lý tình huống**: 34 loại (sạt lở, cây đổ, xe tải lấn cua đèo, xe bò dốc, mây mù ập tới, gió giật ngang, mái tôn bay, xe đỗ mở cửa, xe cấp cứu xin đường, xe buýt tạt vào điểm dừng, học sinh tan trường, hàng rơi từ xe tải, ổ gà, công trường, container lấn làn, đèn pha gây lóa…), chấm theo thời gian phản xạ. **Thi lái trên đường**, **Đường đua**, **Biển báo**.
- Thời tiết: sáng, trưa, chiều, đêm, nhiều mây, mưa, mưa to, bão, gió mạnh, sương mù, mây mù trên đèo, săn mây. Số tự động hoặc số sàn.
- Trên đèo, rà phanh liên tục thì phanh nóng và yếu dần: xuống dốc phải về **L** (số tự động) hoặc số 2 (số sàn). Mưa to và bão có chỗ ngập: chạy nhanh qua là chết máy.

## Phím

| Phím | Tác dụng | Phím | Tác dụng |
|---|---|---|---|
| W / S | Ga / phanh | A / D | Đánh lái |
| E / Q | Lên / xuống số | Shift trái | Côn |
| Space | Phanh tay | Z / X | Xi nhan trái / phải |
| B | Dây an toàn | I | Nổ / tắt máy |
| 1 / 2 / 3 | Nhìn trái / phải / sau | C | Đổi góc nhìn |
| L / T / H / F | Đèn / gạt mưa / còi / khẩn cấp | V | Camera 360° |
| M | Lái bằng chuột | R / Esc | Đặt lại xe / tạm dừng |

Vô lăng USB: cắm vào, bấm một nút bất kỳ rồi gán trục trong **Cài đặt**.

## Độ chính xác so với kỳ thi thật

- Kích thước sân theo QCVN 15:2026/BCA.
- **Mức trừ điểm từng lỗi lấy từ tài liệu cũ**, chưa đối chiếu được với Phụ lục III Thông tư 108/2026/TT-BCA. Hãy hỏi trung tâm đào tạo để có mức hiện hành.
- Phố, đèo và các tuyến đường là mô phỏng cách điệu, đã rút ngắn (mỗi chặng khoảng 2–4 km), không đúng tỉ lệ bản đồ và không dùng để dẫn đường. Game hỗ trợ việc học, không thay thế giờ lái xe thật với giáo viên.

## Phát triển

```
npm run web         # chạy trong trình duyệt, http://127.0.0.1:5178
npm test            # kiểm tra tự động
npm run dist:linux  # AppImage
npm run dist:win    # bộ cài và zip cho Windows (trên Linux cần Wine)
tools/models/       # công cụ nướng mẫu 3D (cần tải lại mẫu gốc)
node tools/play.mjs 'T.exam()' 'T.lesson("l3")'   # robot lái thử
node tools/electron.mjs shots                     # chạy thử app thật, chụp ảnh
```

## Bản quyền thành phần

- Giọng đọc tạo bằng Piper, giọng `vi_VN-vais1000-medium`, giấy phép CC BY 4.0.
- Phông Be Vietnam Pro (SIL OFL 1.1). Three.js và Electron (MIT).
- Ảnh địa hình, cây rừng, cửa hàng, quần áo và nước sơn xe, bầu trời bão và mưa to, dãy núi xa, ảnh bìa hành trình: tạo bằng AI (Codex, công cụ tạo ảnh của OpenAI). Đây không phải ảnh chụp địa điểm thật.
- Các ảnh bề mặt, bầu trời, cây còn lại: Poly Haven và ambientCG (CC0). Dáng người: MakeHuman/MPFB (CC0).
- Mặt nhà phố cổ, Nhà thờ Lớn, Nhà hát Lớn, Tháp Rùa: ảnh thật trên Wikimedia Commons. Đã chỉnh sửa: nắn thẳng, cắt, chỉnh màu, che bớt biển quảng cáo.
  - [2024-11-03 Hanoi's Old Quarter 7](https://commons.wikimedia.org/wiki/File:2024-11-03_Hanoi%27s_Old_Quarter_7.jpg) – Alexkom000, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  - [Hanoi old quarter (7354080248)](https://commons.wikimedia.org/wiki/File:Hanoi_old_quarter_(7354080248).jpg) – Francisco Anzola, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Old Quarter, Hanoi (1344442597)](https://commons.wikimedia.org/wiki/File:Old_Quarter,_Hanoi_(1344442597).jpg) – thalling55, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Old Quarter, Hanoi (19) (38464453722)](https://commons.wikimedia.org/wiki/File:Old_Quarter,_Hanoi_(19)_(38464453722).jpg) – Richard Mortel, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Old Quarter, Hanoi (31) (38464372022)](https://commons.wikimedia.org/wiki/File:Old_Quarter,_Hanoi_(31)_(38464372022).jpg) – Richard Mortel, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Old Quarter street scene, Hanoi (3) (38464656402)](https://commons.wikimedia.org/wiki/File:Old_Quarter_street_scene,_Hanoi_(3)_(38464656402).jpg) – Richard Mortel, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Old Quarter street scene, Hanoi (9) (38441045676)](https://commons.wikimedia.org/wiki/File:Old_Quarter_street_scene,_Hanoi_(9)_(38441045676).jpg) – Richard Mortel, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Traffic in the Hanoi old city quarter (31308546092)](https://commons.wikimedia.org/wiki/File:Traffic_in_the_Hanoi_old_city_quarter_(31308546092).jpg) – shankar s., [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - [Hanoi - Hanoi10308](https://commons.wikimedia.org/wiki/File:Hanoi_-_Hanoi10308.jpg) – lumoplank, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
  - [Hanoi - Hanoi10310](https://commons.wikimedia.org/wiki/File:Hanoi_-_Hanoi10310.jpg) – lumoplank, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
  - [Hanoi - Hanoi10307](https://commons.wikimedia.org/wiki/File:Hanoi_-_Hanoi10307.jpg) – lumoplank, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
  - [Hanoi Opera House, 1901-11 (3) (37779750014)](https://commons.wikimedia.org/wiki/File:Hanoi_Opera_House,_1901-11_(3)_(37779750014).jpg) – Richard Mortel, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- Mẫu xe và động vật từ Sketchfab, giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Đã chỉnh sửa: giảm lưới, tách màu sơn, sửa kích thước, vẽ lại chữ xe cấp cứu.
  - [Yamaha X Ride by Custom World](https://sketchfab.com/3d-models/yamaha-x-ride-by-custom-world-5095da65fa3845378fb2281e690ac801) – stanleyfebriyanto
  - [Electric Vehicle](https://sketchfab.com/3d-models/electric-vehicle-9dc0ed726d784d9db1c7f9f3ed194619) – Lyuan
  - [Vespa 50 Special scooter](https://sketchfab.com/3d-models/vespa-50-special-scooter-dcaddcc9fdb54ebe88785c425069044e) – AlessioPassera
  - [Orange Vespa](https://sketchfab.com/3d-models/orange-vespa-32f1cf6a13a64742883282e90ef68c8a) – alban
  - [MOPED 1978 Puch Moped Hero](https://sketchfab.com/3d-models/moped-1978-puch-moped-hero-b6c212a12d85425bb166f43cd3d70248) – Scanamatics
  - [AMBULANCE CAR - LOW POLY](https://sketchfab.com/3d-models/25392b75045946f7a4c9a03e3bea969e) – Jasmin Daniel
  - [Karosa C734](https://sketchfab.com/3d-models/21262813724e401b88333d381c4626f7) – Jan Bláha
  - [Lorry](https://sketchfab.com/3d-models/3fb4343374304f51ae190d2a3625a302) – businessyuen
  - [KAMAZ](https://sketchfab.com/3d-models/bdc8eb3e2a10409bafdfa85fca906204) – Lolik123654
  - [Mm Project](https://sketchfab.com/3d-models/5906b11989484691917e9262b4225db5) – a955122
  - [Low-poly Longhorn](https://sketchfab.com/3d-models/f8e006b05e2c4fc5ab47db65dc4c70df) – Zafflex
  - [Mitsu](https://sketchfab.com/3d-models/d83368c3698a4d9b8572ff212c03c047) – lotus_overlord
  - [Nissan Altima](https://sketchfab.com/3d-models/b0e2cab3e44b4784bb89489d4782954f) – SalDev73
  - [2015 Hyundai Tucson](https://sketchfab.com/3d-models/7674a3bd168a451daf73fc0a33d39589) – razor24
  - [2020 Toyota Fortuner Legender](https://sketchfab.com/3d-models/3d9701bc2610466198f2cea996bd0fdc) – David_Holiday
  - [Honda HRV](https://sketchfab.com/3d-models/387f00b59ff142ec850b993e50848e28) – timadrianh

Tên và logo hãng xe trên mẫu 3D thuộc về chủ sở hữu tương ứng; game không liên kết với các hãng này. Danh sách trên cũng có trong game: **Cài đặt → Ghi công**.
