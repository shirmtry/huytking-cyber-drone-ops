# HUYTKING: Cyber Drone Ops 1.0.0

Trò chơi arcade một người dùng Canvas 2D. Lái drone giao kiện tới vòng vàng, dùng tín dụng để nâng tháp và gõ mã phá khiên khi Boss Virus xuất hiện. Điểm, kỷ lục đợt, tổng số đơn, số boss đã hạ và thời gian sống tốt nhất được lưu trên trình duyệt. Mỗi địa chỉ web có vùng lưu riêng. Trình duyệt có thể giới hạn lưu dữ liệu khi mở tệp trực tiếp.

## Điều khiển

| Thao tác | Bàn phím | Cảm ứng |
| --- | --- | --- |
| Bắt đầu | Enter hoặc Space | Bắt đầu |
| Bay | WASD hoặc phím mũi tên | Cần điều khiển |
| Tăng tốc | Giữ Space khi bay | Giữ Nitro |
| Tạm dừng | P hoặc Esc | Nút tạm dừng |
| Chơi lại | R | Tạm dừng → Chơi lại |
| Nâng tháp hoặc chọn thẻ | 1, 2, 3 | Chạm tháp trên thanh điều khiển hoặc thẻ |
| Phá khiên | Gõ từ hiển thị | Chạm vào từ và gõ bằng bàn phím màn hình |

Trong trận boss, P và R dùng để nhập từ. Dùng Esc hoặc nút tạm dừng để mở menu. Khi trang mất tiêu điểm, nhiệm vụ tự tạm dừng. Nút loa bật và tắt âm thanh Web Audio. Trên trình duyệt hỗ trợ toàn màn hình có thể bật chế độ này ở menu.

## Quy tắc

- Giao hàng trước khi đồng hồ đếm ngược về 0. Tăng tốc tiêu hao nitro, thả nút để nạp. Chú ý quán tính, gió và các khối nhà. Va chạm ở tốc độ cao gây mất HP.
- Khi giao xong, trạm kích hoạt Machine Gun bắn nhanh, Splash Cannon gây sát thương lan và Slow Tower làm chậm mục tiêu. Drone cũng tự bắn trong tầm. Kẻ địch chạm trạm hoặc drone sẽ gây sát thương lên thanh HP dùng chung.
- Bay gần chip vàng để hút thêm tín dụng. Nâng tháp bằng tín dụng trong giai đoạn phòng thủ. Cấp tháp và các thẻ đã chọn tồn tại đến hết lượt chơi.
- Mỗi hai đợt, gõ từng từ để bắn laser phá khiên. Phím sai không làm mất phần đã gõ đúng. Sau khi khiên cạn, drone, tháp và laser mới gây sát thương lên HP của boss. Hạ boss để nhận thêm 1.250 điểm và 65 tín dụng.
- Mỗi đợt cho chọn một trong ba thẻ. Mười loại thẻ thay đổi số đạn, xuyên mục tiêu, giáp, nitro, tốc độ bắn, sát thương, HP, hút chip, tốc độ bay và tầm bắn, hoặc tỉ lệ chí mạng.

## Mở trực tiếp

Giữ nguyên các tệp trong thư mục này và mở `index.html`. Không cần máy chủ, đăng nhập, mạng, CDN hay bước build. Khi chạy qua GitHub Pages, cần mạng để tải trang lần đầu. Muốn dùng ngoại tuyến, tải và giải nén mã nguồn.

## GitHub Pages

Chọn **Settings → Pages → Deploy from a branch → main → / (root) → Save**. Trang `index.html` ở gốc kho chuyển trình duyệt tới `./cyber-drone-ops/`. Đường dẫn tài nguyên tương đối nên có thể xuất bản riêng nội dung thư mục game trên dịch vụ tĩnh khác. GitHub Pages không chạy máy chủ Node.js.

## Solare với Node.js 22

### Máy chủ độc lập

Đặt các tệp theo cấu trúc sau. Trang chuyển hướng dành cho Pages không cần đưa lên máy chủ Node.

~~~text
/home/container/
├── index.js
├── package.json
└── cyber-drone-ops/
    ├── index.html
    ├── style.css
    ├── game.js
    ├── art.js
    ├── audio.js
    ├── render.js
    ├── ui.js
    ├── assets/
    ├── tests/
    ├── README.md
    ├── LICENSE
    └── .gitignore
~~~

| Thiết lập | Giá trị |
| --- | --- |
| Docker Image | Node.js 22 |
| Main File | `index.js` |
| Package Manager | npm |
| Extra NPM Packages | Để trống |
| Startup Command | `node /home/container/index.js` |

Máy chủ dùng thư viện tích hợp của Node, không cần `npm install`. Tại thư mục gốc cũng có thể chạy `npm start`. Lắng nghe trên `0.0.0.0`, ưu tiên `PORT`, sau đó `SERVER_PORT`, cuối cùng là `3000` khi cả hai trống. Giữ đúng cổng Solare cấp. Cả `/` và `/cyber-drone-ops/` đều mở game. Máy chủ chỉ phục vụ tên tệp công khai trong danh sách cho phép. SIGINT và SIGTERM đóng máy chủ an toàn.

### Ghép vào Game Hub đang chạy

Giữ nguyên `index.js`, `package.json`, trang chính và lệnh khởi động của Hub. Xác định thư mục tĩnh thực sự của Hub và đặt nguyên thư mục `cyber-drone-ops/` vào đó nếu chưa có. Nếu Hub dùng các tuyến tường minh, cần ánh xạ `/cyber-drone-ops/` tới thư mục mới trước tuyến 404. Không khởi động thêm một máy chủ cùng cổng. Kiểm tra cả trang Hub và URL của game sau khi ghép.

## Kiểm thử

Từ thư mục gốc của kho, dùng Node.js 22.

~~~sh
node --version
node --check index.js
node --check cyber-drone-ops/game.js
npm test
~~~

`npm test` dùng `node:test` để kiểm tra chuyển động, chiến đấu, nâng cấp, boss, lưu điểm, GET, HEAD, kiểu tệp, giới hạn thư mục và khởi động lại. Các bài kiểm thử HTTP tự chọn cổng trống.

Để chạy bộ kiểm thử giao diện tùy chọn, cung cấp Playwright trong môi trường phát triển và cài Chromium cho Playwright, hoặc đặt `BROWSER_CHANNEL=chrome` nếu dùng Chrome đã cài. Chạy `node cyber-drone-ops/tests/browser.cjs`. Biến `PUBLIC_GAME_URL` cho phép kiểm tra thêm bản đã xuất bản. Biến `SCREENSHOTS` trỏ tới thư mục có sẵn để lưu ảnh kiểm thử. Không cần Playwright trên Solare.

## Thành phần

- `game.js` mô phỏng theo bước 1/120 giây, độc lập với tốc độ vẽ.
- `art.js` vẽ cảnh thành phố và drone bằng Canvas. `render.js` dựng bản đồ, chiến đấu và hiệu ứng.
- `ui.js` điều khiển giao diện, phím, đa chạm và trạng thái màn hình. `audio.js` tổng hợp âm thanh bằng Web Audio API.
- Mã và đồ họa gốc theo [MIT](LICENSE). Phông [Chakra Petch](https://github.com/google/fonts/tree/main/ofl/chakrapetch) được đóng gói theo [SIL OFL 1.1](assets/OFL.txt).
