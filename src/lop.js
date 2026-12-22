import { GeoJsonLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers';

const MAU_GIA_DINH = [214, 205, 186];
const MAU_CO_SO_LIEU = [138, 90, 43];
const DO = [163, 34, 43];
const XANH = [29, 95, 168];
const CAM = [217, 72, 15];

export const chuaXacNhan = (ga) => ga.properties.trang_thai !== 'khop';

const PHONG = "'Be Vietnam Pro', sans-serif";

/** Danh sách lớp deck.gl, dùng chung cho nền Google Maps và nền trống. */
export function taoLop(duLieu, bat, khiChon) {
  const { phuongXa, ga, nha } = duLieu;
  return [
    phuongXa && new GeoJsonLayer({
      id: 'ranh-gioi',
      data: phuongXa,
      visible: bat.ranhGioi,
      pickable: true,
      stroked: true,
      filled: true,
      getFillColor: [0, 0, 0, 0],
      getLineColor: DO,
      getLineWidth: 2,
      lineWidthUnits: 'pixels',
      lineAntialiasing: true,
      onClick: ({ object }) => khiChon('phuongXa', object),
    }),
    nha && new GeoJsonLayer({
      id: 'nha',
      data: nha,
      visible: bat.nha,
      pickable: true,
      extruded: true,
      getElevation: (f) => f.properties.cao,
      getFillColor: (f) => (f.properties.nguon === 'gia_dinh' ? MAU_GIA_DINH : MAU_CO_SO_LIEU),
      material: { ambient: 0.45, diffuse: 0.6, shininess: 8, specularColor: [40, 36, 30] },
      onClick: ({ object }) => khiChon('nha', object),
    }),
    ga && new ScatterplotLayer({
      id: 'ga',
      data: ga.features,
      visible: bat.ga,
      pickable: true,
      stroked: true,
      radiusUnits: 'pixels',
      lineWidthUnits: 'pixels',
      billboard: true,
      getPosition: (f) => f.geometry.coordinates,
      getRadius: 7,
      getLineWidth: 3,
      getFillColor: (f) => (chuaXacNhan(f) ? [255, 255, 255] : XANH),
      getLineColor: (f) => (chuaXacNhan(f) ? CAM : [255, 255, 255]),
      parameters: { depthCompare: 'always' },
      onClick: ({ object }) => khiChon('ga', object),
    }),
    ga && new TextLayer({
      id: 'ten-ga',
      data: ga.features,
      visible: bat.ga,
      getPosition: (f) => f.geometry.coordinates,
      getText: (f) => f.properties.ma_ga,
      sizeUnits: 'meters',
      getSize: 450,
      sizeMaxPixels: 12,
      getColor: [25, 45, 75],
      getPixelOffset: [0, -18],
      fontFamily: PHONG,
      fontWeight: 600,
      fontSettings: { sdf: true },
      outlineWidth: 3,
      outlineColor: [255, 255, 255],
      parameters: { depthCompare: 'always' },
    }),
    phuongXa && new TextLayer({
      id: 'ten-phuong-xa',
      data: phuongXa.features,
      visible: bat.ten,
      characterSet: 'auto',
      getPosition: (f) => f.properties.tam,
      getText: (f) => f.properties.ten,
      // Cỡ chữ theo diện tích để tên không chồng nhau khi xem toàn thành phố
      sizeUnits: 'meters',
      getSize: (f) => 260 * Math.sqrt(f.properties.km2),
      sizeMaxPixels: 14,
      getColor: [110, 24, 32],
      fontFamily: PHONG,
      fontWeight: 600,
      fontSettings: { sdf: true },
      outlineWidth: 3,
      outlineColor: [255, 255, 255],
      parameters: { depthCompare: 'always' },
    }),
  ].filter(Boolean);
}
