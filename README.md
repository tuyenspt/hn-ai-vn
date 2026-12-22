# Bản đồ số Hà Nội

Website bản đồ có bốn lớp: khối nhà 3D quanh Hồ Gươm, ranh giới 126 phường/xã, tuyến metro, 20 nhà ga metro. Dùng Vite, MapLibre GL JS và deck.gl.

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
| `tuyen-metro.geojson` | OpenStreetMap 2026-12-14 (planet dump), © OpenStreetMap contributors, ODbL | 8 trong 18 tuyến, còn chỗ đứt; do cộng đồng vẽ, không phải hướng tuyến chính thức |

Mạng lưới 18 tuyến (1 đến 17 và 2A), lộ trình, giai đoạn và chiều dài theo báo chí dẫn Quyết định 2512/QĐ-UBND ngày 13/5/2026: [VnExpress 21/7/2026](https://vnexpress.net/tien-do-18-tuyen-duong-sat-do-thi-o-ha-noi-5099807.html), [Thanh Niên 25/11/2026](https://thanhnien.vn/mang-luoi-metro-cua-ha-noi-se-thanh-hinh-ra-sao-18526111814112934.htm). Thành phố đang rà soát lại hướng tuyến và nhà ga ([Nhân Dân 3/12/2026](https://nhandan.vn/post-1007358.html)).

Tạo lại tuyến metro: `python tools/tao-tuyen-metro.py --help`. Tạo lại các tệp khác: `python tools/tao-du-lieu.py --help`. Kiểm tra: `npm test`.
