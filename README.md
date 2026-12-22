# Bản đồ số Hà Nội

Website bản đồ trên nền Google Maps, có ba lớp: khối nhà 3D quanh Hồ Gươm, ranh giới 126 phường/xã, 20 nhà ga metro. Dùng Vite, Google Maps JavaScript API và deck.gl.

## Chạy trên máy

```sh
npm install
cp .env.example .env.local   # điền khóa Google Maps
npm run dev
```

Khi chưa có khóa, trang vẫn chạy trên nền trống và có ô để dán khóa xem thử (khóa chỉ lưu trong trình duyệt đó).

## Khóa Google Maps

- Xem thử: [Maps Demo Key](https://mapsplatform.google.com/maps-demo-key/), không cần thẻ thanh toán, không dùng cho trang chính thức.
- Trang chính thức: tạo khóa trong Google Cloud, bật thanh toán và Maps JavaScript API. Xem [bảng giá](https://developers.google.com/maps/billing-and-pricing/pricing).
- Người xem trang nào cũng đọc được khóa. Vì vậy phải [giới hạn khóa](https://developers.google.com/maps/api-security-best-practices) theo tên miền và chỉ cho Maps JavaScript API.
- Không ghi khóa vào mã nguồn. Khi phát hành, đặt secret `GOOGLE_MAPS_API_KEY` trong Settings > Secrets and variables > Actions.

## Phát hành

Bật Pages với nguồn GitHub Actions, rồi chạy workflow "Phát hành website" bằng tay. Trang phát hành là **công khai**. Kho riêng tư cần gói GitHub trả phí mới dùng được Pages.

## Dữ liệu

| Tệp trong `public/data` | Nguồn | Giới hạn |
|---|---|---|
| `phuong-xa.geojson` | Overture Maps 2026-12-16.0, © OpenStreetMap contributors, ODbL | Đã đơn giản hóa 15 m; không phải ranh giới pháp lý |
| `nha-ho-guom.geojson` | Overture Maps 2026-12-16.0, © OpenStreetMap contributors, ODbL | 15.385/15.661 khối dùng chiều cao giả định 10 m; bỏ khối dưới 24 m² |
| `ga-metro.geojson` | Bảng tọa độ 20 ga của dự án, VN-2000 (EPSG:5897) đổi sang WGS84 | Tọa độ T2.GA7 và T14.GA26 đã sửa, chưa được xác nhận |

Tạo lại: `python tools/tao-du-lieu.py --help`. Kiểm tra: `npm test`.
