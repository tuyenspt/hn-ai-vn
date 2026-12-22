import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = (ten) => JSON.parse(readFileSync(new URL(`../public/data/${ten}`, import.meta.url)));
const trongHaNoi = ([x, y]) => x > 105.2 && x < 106.4 && y > 20.5 && y < 21.5;

test('126 phường, xã với mã không trùng', () => {
  const { features } = doc('phuong-xa.geojson');
  assert.equal(features.length, 126);
  assert.equal(new Set(features.map((f) => f.properties.ma)).size, 126);
  assert.ok(features.every((f) => trongHaNoi(f.properties.tam)));
});

test('20 ga metro; hai ga đã sửa tọa độ vẫn mang ghi chú', () => {
  const { features } = doc('ga-metro.geojson');
  assert.equal(features.length, 20);
  assert.ok(features.every((f) => trongHaNoi(f.geometry.coordinates)));
  const sua = features.filter((f) => f.properties.trang_thai === 'da_hieu_chinh');
  assert.deepEqual(sua.map((f) => f.properties.ma_ga).sort(), ['T14.GA26', 'T2.GA7']);
  assert.ok(sua.every((f) => f.properties.ghi_chu));
});

test('mỗi khối nhà có chiều cao dương và nguồn chiều cao', () => {
  const { features, thong_ke } = doc('nha-ho-guom.geojson');
  assert.ok(features.every((f) => f.properties.cao > 0 && f.properties.nguon in thong_ke));
  assert.ok(features.every((f) => f.properties.nguon !== 'gia_dinh' || f.properties.cao === 10));
  assert.equal(Object.values(thong_ke).reduce((a, b) => a + b), features.length);
});

test('tuyến metro: đủ 18 tuyến, mỗi đoạn có nguồn và không ghi là chính thức', () => {
  const { features, chua_co_hinh: chua } = doc('tuyen-metro.geojson');
  const co = new Set(features.map((f) => f.properties.tuyen));
  assert.equal(co.size + chua.length, 18);
  assert.ok(chua.every((t) => !co.has(t.tuyen)));
  assert.equal(features.filter((f) => f.properties.nhan).length, co.size);
  for (const { properties: p, geometry: g } of features) {
    assert.ok(p.nguon_hinh && p.nguon_km && p.chinh_thuc === false);
    // Tuyến 8 đi tới Gia Bình (Bắc Ninh) nên khung rộng hơn Hà Nội
    assert.ok(g.coordinates.flat().every(([x, y]) => x > 105.2 && x < 106.4 && y > 20.5 && y < 21.5));
  }
});
