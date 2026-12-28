# HUYTKING: Cyber Drone Ops

**[Chơi trên GitHub Pages](https://shirmtry.github.io/huytking-cyber-drone-ops/cyber-drone-ops/)** · **[Hướng dẫn chơi, cài đặt và kiểm thử](cyber-drone-ops/README.md)**

Lái drone giao kiện hàng giữa thành phố neon. Bảo vệ trạm bằng ba tháp tự động, chọn nâng cấp sau mỗi đợt và gõ từ khóa để hạ Boss Virus. Game dùng Canvas 2D, Web Audio và bộ nhớ cục bộ, không cần dịch vụ bên ngoài.

- **Ngoại tuyến** — Mở `cyber-drone-ops/index.html` sau khi tải mã nguồn và giải nén.
- **Node.js 22** — Chạy `npm start` ở thư mục gốc. Máy chủ dùng `PORT`, kế đến `SERVER_PORT` và mặc định là `3000`.
- **GitHub Pages** — Chọn nhánh `main` và thư mục `/ (root)`. Trang gốc chuyển đến thư mục game bằng đường dẫn tương đối.
- **Solare** — Với máy chủ riêng, đặt `index.js` và `package.json` cạnh thư mục `cyber-drone-ops/` trong `/home/container`. Khởi động bằng `node /home/container/index.js`. Với Game Hub có sẵn, chỉ ghép thư mục game vào vùng tệp tĩnh, giữ nguyên trang chính và tiến trình của Hub.

Mã nguồn và đồ họa theo [MIT](cyber-drone-ops/LICENSE). Phông chữ Chakra Petch theo [SIL Open Font License](cyber-drone-ops/assets/OFL.txt).
