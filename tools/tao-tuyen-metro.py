"""Tạo public/data/tuyen-metro.geojson từ trích xuất OpenStreetMap (.osm.pbf).

Cần: pip install osmium shapely pyproj
Chạy: python tools/tao-tuyen-metro.py --osm <osm.pbf> --ga public/data/ga-metro.geojson [--gpkg <tệp ra>]
Tệp .osm.pbf bất kỳ có vùng Hà Nội đều dùng được, miễn là còn các quan hệ khai báo bên dưới.
Chỉ giữ đoạn đã được vẽ trên OSM; chỗ chưa có dữ liệu thì để trống, không nối tự động.
"""
import argparse, json
from pathlib import Path

import osmium
import shapely
from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import linemerge, unary_union

RA = Path(__file__).resolve().parent.parent / "public" / "data" / "tuyen-metro.geojson"
NGAY_OSM = "2026-12-14"
VNE = "VnExpress 21/7/2026"
TN = "Thanh Niên 25/11/2026"
sang_vn2000 = Transformer.from_crs(4326, 5897, always_xy=True).transform
sang_wgs84 = Transformer.from_crs(5897, 4326, always_xy=True).transform

# (tuyến, đoạn, tình trạng, km công bố của đoạn, nguồn km, nguồn hình: quan hệ OSM hoặc danh sách way)
# Tuyến đôi chỉ lấy một đường ray để không tính chiều dài hai lần.
DOAN = [
    ("2A", "Cát Linh – Hà Đông", "khai_thac", 13, VNE, 9684066),
    ("3", "Nhổn – Cầu Giấy", "khai_thac", 8.5, TN, 12989508),
    ("3", "Cầu Giấy – Ga Hà Nội (đoạn ngầm)", "thi_cong", 4, TN, [885556428]),
    ("2", "Nam Thăng Long – Trần Hưng Đạo", "khoi_cong", 11.5, VNE, 17739982),
    ("2", "Sân bay Nội Bài – Nam Thăng Long và Trần Hưng Đạo – Sân vận động Hùng Vương", "khoi_cong", 46.5, VNE, 21285829),
    ("1", "Sân bay Nội Bài – Ga Hà Nội – Ngọc Hồi – Sân vận động Hùng Vương", "khoi_cong", 59.99, TN, 21956098),
    ("5", "Văn Cao – Hòa Lạc", "khoi_cong", 40, VNE,
     [1557573753, 1557849722, 1557849724, 1557849721, 1557849729, 1557849726, 1557884595, 1557884597,
      1557884605, 1557884603, 1557892890, 1557892889, 1557898876, 1557892893]),
    ("8", "Hòa Lạc – Mai Dịch – Lĩnh Nam – Gia Bình, gồm nhánh 8B", "khoi_cong", 66, VNE, 21285831),
    ("10", "Võ Chí Công – Vành đai 2,5 – Times City – Cổ Loa", "khoi_cong", 38.99, TN, 21896563),
    ("14", "Cầu Thăng Long – Hồng Hà – Ocean Park", "khoi_cong", 32.18, TN, 21285833),
]
# Có trong mạng lưới 18 tuyến nhưng chưa tìm được hướng tuyến dạng số dùng lại được
CHUA_CO = [
    ("4", "Thượng Cát – Mỹ Đình – Linh Đàm – Long Biên – Cổ Loa – Mê Linh", 60),
    ("6", "Phía nam sân bay Nội Bài – Ngọc Hồi", 42),
    ("7", "Mê Linh – Vành đai 3,5 – Sân vận động Hùng Vương", 51),
    ("9", "Mê Linh – Cổ Loa – Dương Xá", 46),
    ("11", "Liên Hà – Hồ Tây – Chúc Sơn", 43),
    ("12", "Ngọc Hồi – Thường Tín – Phú Xuyên", 29),
    ("13", "Phúc Thọ – Chúc Sơn – Ngọc Hồi", 44),
    ("15", "Liên Hà – Vành đai 2,5 – Yên Viên", 49),
    ("16", "Mê Linh – Khu công nghiệp Thăng Long – Yên Thường", 23),
    ("17", "Kết nối vùng đô thị Hòa Lạc", 20),
]


def doc_osm(tep):
    nut, way, quan_he = {}, {}, {}
    can = {d[5] for d in DOAN if isinstance(d[5], int)}
    for o in osmium.FileProcessor(tep):
        if o.is_node():
            nut[o.id] = (o.location.lon, o.location.lat)
        elif o.is_way() and o.tags.get("railway") in ("subway", "construction", "proposed"):
            way[o.id] = [n.ref for n in o.nodes]
        elif o.is_relation() and o.id in can:
            quan_he[o.id] = [m.ref for m in o.members if m.type == "w"]
    if thieu := can - quan_he.keys():
        raise SystemExit(f"Thiếu quan hệ OSM: {thieu}")
    return nut, way, quan_he


def tao(tep):
    nut, way, quan_he = doc_osm(tep)
    ra = []
    for tuyen, doan, tinh_trang, km, nguon_km, nguon in DOAN:
        ids = [i for i in (quan_he[nguon] if isinstance(nguon, int) else nguon) if i in way]
        assert ids and (isinstance(nguon, int) or len(ids) == len(nguon)), (tuyen, doan)
        hinh = unary_union([
            shapely.transform(shapely.LineString([nut[n] for n in way[i]]), sang_vn2000, interleaved=False) for i in ids])
        hinh = hinh if hinh.geom_type == "LineString" else linemerge(hinh)
        phan = shapely.MultiLineString(list(shapely.get_parts(hinh)))
        ra.append(({
            "tuyen": tuyen, "doan": doan, "tinh_trang": tinh_trang,
            "km_cong_bo": km, "nguon_km": nguon_km, "km_ve": round(phan.length / 1000, 1),
            "so_doan_roi": len(phan.geoms),
            "nguon_hinh": f"OpenStreetMap {NGAY_OSM}, ODbL", "chinh_thuc": False,
            "osm": f"relation/{nguon}" if isinstance(nguon, int) else ",".join(f"way/{i}" for i in ids),
        }, phan))
    # Nhãn số tuyến đặt giữa phần dài nhất của mỗi tuyến
    for tuyen in {p["tuyen"] for p, _ in ra}:
        p, dai = max(((p, max(g.geoms, key=lambda x: x.length)) for p, g in ra if p["tuyen"] == tuyen), key=lambda x: x[1].length)
        giua = shapely.transform(dai.interpolate(0.5, normalized=True), sang_wgs84, interleaved=False)
        p["nhan"] = [round(giua.x, 6), round(giua.y, 6)]
    return ra


def ghi(ds):
    fs = [{"type": "Feature", "properties": p, "geometry": json.loads(shapely.to_geojson(
        shapely.set_precision(shapely.transform(g, sang_wgs84, interleaved=False), 1e-6)))} for p, g in ds]
    chua_co = [{"tuyen": t, "doan": d, "km_cong_bo": k, "nguon_km": VNE} for t, d, k in CHUA_CO]
    RA.write_text(json.dumps({"type": "FeatureCollection", "chua_co_hinh": chua_co, "features": fs},
                             ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(RA.name, len(fs), "đoạn", round(RA.stat().st_size / 1024), "KB")


def doi_chieu(ds, tep_ga):
    """In khoảng cách từ từng ga trong bảng tọa độ của dự án tới tuyến cùng số."""
    for f in json.load(open(tep_ga, encoding="utf-8"))["features"]:
        p = shapely.transform(shape(f["geometry"]), sang_vn2000, interleaved=False)
        gan = min(g.distance(p) for t, g in ds if t["tuyen"] == str(f["properties"]["tuyen"]))
        print(f"{f['properties']['ma_ga']:9} {gan:6.0f} m")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--osm", required=True)
    a.add_argument("--ga", required=True)
    a.add_argument("--gpkg", help="ghi thêm GeoPackage EPSG:5897, cần geopandas")
    x = a.parse_args()
    ds = tao(x.osm)
    for p, _ in ds:
        print(p["tuyen"], p["doan"], "| vẽ", p["km_ve"], "km | công bố", p["km_cong_bo"], "km |", p["so_doan_roi"], "đoạn rời")
    ghi(ds)
    doi_chieu(ds, x.ga)
    if x.gpkg:
        import geopandas as gpd
        gpd.GeoDataFrame([{k: v for k, v in p.items() if k != "nhan"} for p, _ in ds], geometry=[g for _, g in ds], crs=5897).to_file(
            x.gpkg, layer="tuyen_metro", driver="GPKG")
