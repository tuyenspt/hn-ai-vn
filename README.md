# Bản đồ số Hà Nội

Website bản đồ có ba lớp: khối nhà 3D quanh Hồ Gươm, ranh giới 126 phường/xã, 20 nhà ga metro. Dùng Vite, MapLibre GL JS và deck.gl.

**Xem trang:** https://tuyenspt.github.io/hn-ai-vn/

## Chạy trên máy

```sh
npm install
npm run dev
```

## Nền bản đồ

Khai báo trong `src/nen.js`, kế thừa từ kho [quyhoachchung-vatlai](https://github.com/tuyenspt/quyhoachchung-vatlai).

| Nền | Nguồn | Điều kiện |
|---|---|---|
| Đường phố, màu nhạt | [OpenFreeMap](https://openfreemap.org) | Không cần khóa, ghi nguồn |
| OpenStreetMap | tile.openstreetmap.org | [Chính sách ô bản đồ](https://operations.osmfoundation.org/policies/tiles/), không tải hàng loạt |
| Ảnh vệ tinh Esri | World Imagery | Theo [wiki OpenStreetMap](https://wiki.openstreetmap.org/wiki/Esri): cần tài khoản ArcGIS Developer miễn phí, không thu tiền, dưới 1 triệu ô mỗi tháng |
| Nền địa lý | 3d.aiseess.com | Trang nguồn không công bố điều khoản; nên xin phép |
| Tên đường (mọi nền) | [OpenFreeMap](https://openfreemap.org), dữ liệu OpenStreetMap | Không cần khóa, ghi nguồn |
| Bóng địa hình | Terrain Tiles trên AWS | Dữ liệu mở, [ghi nguồn](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |

Không dùng:

- Google Maps: Việt Nam thuộc [danh sách lãnh thổ bị cấm](https://cloud.google.com/maps-platform/terms/maps-prohibited-territories) của Google Maps Platform.
- Ảnh quy hoạch chung Hà Nội 2030 trên 3d.aiseess.com: ảnh có dấu chìm của Guland, chưa rõ quyền sử dụng.

## Phát hành

Chạy workflow "Phát hành website" bằng tay trong tab Actions. Trang phát hành là **công khai**.

## Dữ liệu

| Tệp trong `public/data` | Nguồn | Giới hạn |
|---|---|---|
| `phuong-xa.geojson` | Overture Maps 2026-12-16.0, © OpenStreetMap contributors, ODbL | Đã đơn giản hóa 15 m; không phải ranh giới pháp lý |
| `nha-ho-guom.geojson` | Overture Maps 2026-12-16.0, © OpenStreetMap contributors, ODbL | 15.385/15.661 khối dùng chiều cao giả định 10 m; bỏ khối dưới 24 m² |
| `ga-metro.geojson` | Bảng tọa độ 20 ga của dự án, VN-2000 (EPSG:5897) đổi sang WGS84 | Tọa độ T2.GA7 và T14.GA26 đã sửa, chưa được xác nhận |

Tạo lại: `python tools/tao-du-lieu.py --help`. Kiểm tra: `npm test`.
