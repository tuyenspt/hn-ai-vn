import { GeoJsonLayer, IconLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers';
import { GHIM } from './bieu-tuong.js';
import { DUOI_NHAN } from './nen.js';

const MAU_GIA_DINH = [214, 205, 186];
const MAU_CO_SO_LIEU = [138, 90, 43];
const DO = [163, 34, 43];
const XANH = [29, 95, 168];
const CAM = [217, 72, 15];

export const chuaXacNhan = (ga) => ga.properties.trang_thai !== 'khop';

// Kế thừa nhãn chủ quyền của kho quyhoachchung-vatlai
const CHU_QUYEN = [
  { ten: 'QUẦN ĐẢO HOÀNG SA\n(VIỆT NAM)', toaDo: [112.0, 16.45] },
  { ten: 'QUẦN ĐẢO TRƯỜNG SA\n(VIỆT NAM)', toaDo: [114.2, 10.2] },
];

/** Màu từng tuyến metro, do trang tự chọn. */
export const MAU_TUYEN = {
  1: [43, 63, 196], 2: [214, 36, 159], '2A': [26, 150, 65], 3: [122, 154, 1],
  5: [140, 81, 10], 8: [123, 44, 191], 10: [201, 151, 0], 14: [0, 151, 167],
};
const mauTuyen = (f) => MAU_TUYEN[f.properties.tuyen];
const rongTuyen = (f) => (f.properties.tinh_trang === 'khai_thac' ? 6 : 3.5);
// Cùng cao độ với mặt nền nên bỏ so sánh độ sâu, tránh đường bị đứt đoạn
const PHANG = { depthCompare: 'always', depthWriteEnabled: false };

const PHONG = "'Be Vietnam Pro', sans-serif";

/** Bán kính đi bộ quanh ga (m), chỉ để minh họa, không phải ranh giới TOD được duyệt. */
export const DI_BO = [400, 800];
const CHU_KY = 2600; // ms
const mauGa = (f) => (chuaXacNhan(f) ? CAM : XANH);

/** Hai vòng sóng lệch pha, lan từ ga ra bán kính đi bộ. Chỉ đổi uniform nên vẽ mỗi khung rất nhẹ. */
function taoSong(ga, hien, luc) {
  return [0, 0.5].map((lech) => {
    const t = (luc / CHU_KY + lech) % 1;
    return new ScatterplotLayer({
      id: `song-ga-${lech}`,
      beforeId: DUOI_NHAN,
      data: ga.features,
      visible: hien,
      stroked: true,
      filled: true,
      getPosition: (f) => f.geometry.coordinates,
      getRadius: DI_BO[1],
      radiusScale: t,
      radiusMinPixels: 6 + 22 * t,
      lineWidthUnits: 'pixels',
      getLineWidth: 2.5,
      getFillColor: (f) => [...mauGa(f), 45],
      getLineColor: mauGa,
      opacity: (1 - t) ** 1.5,
      parameters: { depthCompare: 'always' },
    });
  });
}

/** Danh sách lớp deck.gl phủ trên nền bản đồ. */
export function taoLop(duLieu, bat, khiChon, tt) {
  const { phuongXa, ga, nha, metro } = duLieu;
  return [
    phuongXa && new GeoJsonLayer({
      id: 'ranh-gioi',
      beforeId: DUOI_NHAN,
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
      // Cùng cao độ với mặt nền nên bỏ so sánh độ sâu, tránh đường bị đứt đoạn
      parameters: { depthCompare: 'always', depthWriteEnabled: false },
      onClick: ({ object }) => khiChon('phuongXa', object),
    }),
    // Viền trắng bên dưới để tuyến nổi trên nền ảnh vệ tinh
    metro && new GeoJsonLayer({
      id: 'tuyen-vien',
      beforeId: DUOI_NHAN,
      data: metro,
      visible: bat.metro,
      getLineColor: [255, 255, 255],
      getLineWidth: (f) => rongTuyen(f) + 3,
      lineWidthUnits: 'pixels',
      lineCapRounded: true,
      lineJointRounded: true,
      parameters: PHANG,
    }),
    metro && new GeoJsonLayer({
      id: 'tuyen-metro',
      beforeId: DUOI_NHAN,
      data: metro,
      visible: bat.metro,
      pickable: true,
      getLineColor: mauTuyen,
      getLineWidth: rongTuyen,
      lineWidthUnits: 'pixels',
      lineCapRounded: true,
      lineJointRounded: true,
      parameters: PHANG,
      onClick: ({ object }) => khiChon('metro', object),
    }),
    nha && new GeoJsonLayer({
      id: 'nha',
      beforeId: DUOI_NHAN,
      data: nha,
      visible: bat.nha,
      pickable: true,
      extruded: true,
      getElevation: (f) => f.properties.cao,
      getFillColor: (f) => (f.properties.nguon === 'gia_dinh' ? MAU_GIA_DINH : MAU_CO_SO_LIEU),
      material: { ambient: 0.45, diffuse: 0.6, shininess: 8, specularColor: [40, 36, 30] },
      onClick: ({ object }) => khiChon('nha', object),
    }),
    ...(ga ? taoSong(ga, bat.ga && tt.dong, tt.luc) : []),
    ga && new ScatterplotLayer({
      id: 'vung-di-bo',
      beforeId: DUOI_NHAN,
      data: tt.gaChon ? DI_BO.map((r) => ({ r, f: tt.gaChon })) : [],
      visible: bat.ga,
      stroked: true,
      getPosition: (d) => d.f.geometry.coordinates,
      getRadius: (d) => d.r,
      lineWidthUnits: 'pixels',
      getLineWidth: 2,
      getFillColor: (d) => [...mauGa(d.f), 30],
      getLineColor: (d) => mauGa(d.f),
      parameters: { depthCompare: 'always' },
    }),
    metro && new TextLayer({
      id: 'so-tuyen',
      data: metro.features.filter((f) => f.properties.nhan),
      visible: bat.metro,
      pickable: true,
      getPosition: (f) => f.properties.nhan,
      getText: (f) => f.properties.tuyen,
      getSize: 13,
      getColor: [255, 255, 255],
      background: true,
      getBackgroundColor: mauTuyen,
      backgroundPadding: [7, 3],
      backgroundBorderRadius: 4,
      getBorderColor: [255, 255, 255],
      getBorderWidth: 1.5,
      fontFamily: PHONG,
      fontWeight: 600,
      parameters: { depthCompare: 'always' },
      onClick: ({ object }) => khiChon('metro', object),
    }),
    ga && new IconLayer({
      id: 'ga',
      data: ga.features,
      visible: bat.ga,
      pickable: true,
      getPosition: (f) => f.geometry.coordinates,
      getIcon: (f) => (chuaXacNhan(f) ? GHIM.canXem : GHIM.khop),
      getSize: (f) => (f === tt.gaRe || f === tt.gaChon ? 64 : 46),
      transitions: { getSize: 180 },
      updateTriggers: { getSize: [tt.gaRe, tt.gaChon] },
      parameters: { depthCompare: 'always' },
      onHover: ({ object }) => tt.khiRe(object),
      onClick: ({ object }) => khiChon('ga', object),
    }),
    ga && new TextLayer({
      id: 'ten-ga',
      data: ga.features,
      visible: bat.ga,
      getPosition: (f) => f.geometry.coordinates,
      getText: (f) => f.properties.ma_ga,
      sizeUnits: 'meters',
      getSize: 700,
      sizeMaxPixels: 13,
      getColor: [25, 45, 75],
      getPixelOffset: [0, 11],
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
    new TextLayer({
      id: 'chu-quyen',
      data: CHU_QUYEN,
      characterSet: 'auto',
      getPosition: (d) => d.toaDo,
      getText: (d) => d.ten,
      getSize: 13,
      getColor: DO,
      fontFamily: PHONG,
      fontWeight: 600,
      fontSettings: { sdf: true },
      outlineWidth: 3,
      outlineColor: [255, 255, 255],
      parameters: { depthCompare: 'always' },
    }),
  ].filter(Boolean);
}
