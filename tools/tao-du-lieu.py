"""Tạo ba tệp trong public/data từ dữ liệu gốc.

Cần: pip install pyarrow shapely pyproj
Chạy: python tools/tao-du-lieu.py --phuong-xa <geojson> --ga <geojson> --nha <parquet Overture>
"""
import argparse, json, math
from pathlib import Path

import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from shapely.geometry import shape

RA = Path(__file__).resolve().parent.parent / "public" / "data"
KHUNG = (105.841, 21.017, 105.865, 21.041)  # khu trung tâm quanh Hồ Gươm
CAO_TANG = 3.3
CAO_GIA_DINH = 10.0
DIEN_TICH_MIN = 24  # m2

sang_vn2000 = Transformer.from_crs(4326, 5897, always_xy=True).transform
sang_wgs84 = Transformer.from_crs(5897, 4326, always_xy=True).transform


def tron(toa_do, n=6):
    if isinstance(toa_do[0], (int, float)):
        return [round(toa_do[0], n), round(toa_do[1], n)]
    return [tron(t, n) for t in toa_do]


def ghi(ten, features, **them):
    tep = RA / ten
    tep.write_text(
        json.dumps({"type": "FeatureCollection", **them, "features": features}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(ten, len(features), "đối tượng", round(tep.stat().st_size / 1024), "KB")


def phuong_xa(tep):
    ra = []
    for f in json.load(open(tep, encoding="utf-8"))["features"]:
        p, tam = f["properties"], shape(f["geometry"]).representative_point()
        ra.append({
            "type": "Feature",
            "properties": {**p, "tam": [round(tam.x, 6), round(tam.y, 6)]},
            "geometry": {"type": f["geometry"]["type"], "coordinates": tron(f["geometry"]["coordinates"])},
        })
    ghi("phuong-xa.geojson", ra)


def ga(tep):
    giu = ("tuyen", "nhanh", "ma_ga", "vi_tri", "trang_thai", "ghi_chu")
    ra = [{"type": "Feature", "properties": {k: f["properties"][k] for k in giu}, "geometry": f["geometry"]}
          for f in json.load(open(tep, encoding="utf-8"))["features"]]
    ghi("ga-metro.geojson", ra)


def chieu_cao(cao, tang):
    if cao and not math.isnan(cao):
        return round(float(cao), 1), "do"
    if tang:
        return round(tang * CAO_TANG, 1), "so_tang"
    return CAO_GIA_DINH, "gia_dinh"


def nha(tep):
    khung, ra, loai = shapely.box(*KHUNG), [], 0
    for r in pq.read_table(tep, columns=["height", "num_floors", "names", "geometry"]).to_pylist():
        hinh = shapely.make_valid(shapely.from_wkb(r["geometry"]))
        if not khung.contains(hinh.representative_point()):
            continue
        cao, nguon = chieu_cao(r["height"], r["num_floors"])
        ten = (r["names"] or {}).get("primary")
        for phan in shapely.get_parts(hinh):
            if phan.geom_type != "Polygon":
                continue
            phang = shapely.transform(phan, sang_vn2000, interleaved=False)
            if phang.area < DIEN_TICH_MIN:
                loai += 1
                continue
            gon = shapely.transform(phang.simplify(0.3), sang_wgs84, interleaved=False)
            tt = {"cao": cao, "nguon": nguon}
            if ten:
                tt["ten"] = ten
            ra.append({"type": "Feature", "properties": tt,
                       "geometry": {"type": "Polygon", "coordinates": tron(gon.__geo_interface__["coordinates"])}})
    dem = {k: sum(f["properties"]["nguon"] == k for f in ra) for k in ("do", "so_tang", "gia_dinh")}
    print("bỏ dưới", DIEN_TICH_MIN, "m2:", loai, "| nguồn chiều cao:", dem)
    ghi("nha-ho-guom.geojson", ra, thong_ke=dem)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--phuong-xa", required=True)
    a.add_argument("--ga", required=True)
    a.add_argument("--nha", required=True)
    x = a.parse_args()
    RA.mkdir(parents=True, exist_ok=True)
    phuong_xa(x.phuong_xa); ga(x.ga); nha(x.nha)
