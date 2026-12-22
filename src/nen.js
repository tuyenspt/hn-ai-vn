import { Map, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapLibreOverlay } from '@deck.gl/maplibre';

setWorkerUrl(workerUrl);

const DU_LIEU = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://docs.overturemaps.org/attribution/">Overture Maps</a> 12/2026';
const AISEESS = '<a href="https://3d.aiseess.com">3d.aiseess.com</a>';

// Kế thừa danh sách nền của kho quyhoachchung-vatlai, trừ ba nền Google:
// điều khoản Google Maps Platform không cho dùng trên trang phát hành tại Việt Nam.
// Ảnh quy hoạch 2030 (3d.aiseess.com) cũng không đưa vào vì mang dấu chìm của Guland.
export const NEN = [
  { id: 'sang', ten: 'Đường phố, màu nhạt', style: 'https://tiles.openfreemap.org/styles/positron' },
  { id: 'osm', ten: 'OpenStreetMap', tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19,
    nguon: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' },
  { id: 'vetinh', ten: 'Ảnh vệ tinh Esri', tiles: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', max: 19,
    nguon: 'Ảnh © Esri, Maxar, Earthstar Geographics' },
  { id: 'dialy', ten: 'Nền địa lý', tiles: 'https://3d.aiseess.com/3dmap/assets/sample-data/vietnam-terrain/{z}/{x}/{y}.png', max: 12,
    nguon: `Nền địa lý: ${AISEESS}` },
  { id: 'trong', ten: 'Không nền' },
];

const PHU = {
  diaHinh: {
    source: { type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 15,
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      attribution: 'Địa hình: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>' },
    layer: { type: 'hillshade', paint: { 'hillshade-exaggeration': 0.6 } },
  },
};

function kieu(id) {
  const n = NEN.find((x) => x.id === id) ?? NEN[0];
  if (n.style) return n.style;
  const layers = [{ id: 'mau-nen', type: 'background', paint: { 'background-color': '#eef1ee' } }];
  if (!n.tiles) return { version: 8, sources: {}, layers };
  return {
    version: 8,
    sources: { nen: { type: 'raster', tiles: [n.tiles], tileSize: 256, maxzoom: n.max, attribution: n.nguon } },
    layers: [...layers, { id: 'nen', type: 'raster', source: 'nen' }],
  };
}

/** Lớp mốc: lớp deck.gl có beforeId này nằm dưới mọi nhãn, để khối nhà 3D không che tên đường. */
export const DUOI_NHAN = 'moc-duoi-nhan';

const TEN_VIET = ['coalesce', ['get', 'name:vi'], ['get', 'name']];
const lopTenDuong = (id, minzoom, lop, cao) => ({
  id, minzoom, type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name',
  filter: ['match', ['get', 'class'], lop, true, false],
  layout: {
    'symbol-placement': 'line',
    'symbol-spacing': 320,
    'text-field': TEN_VIET,
    'text-font': [cao ? 'Noto Sans Bold' : 'Noto Sans Regular'],
    'text-size': ['interpolate', ['linear'], ['zoom'], 12, cao ? 11 : 10, 17, cao ? 16 : 14],
    'text-rotation-alignment': 'map',
    'text-pitch-alignment': 'viewport',
    'text-padding': 4,
  },
  paint: { 'text-color': '#22313f', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
});
const TEN_DUONG = [
  lopTenDuong('ten-duong-nho', 15, ['minor', 'service', 'track', 'path', 'pedestrian']),
  lopTenDuong('ten-duong-lon', 12, ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true),
];

/** Bổ sung cho mọi nền: nhãn tiếng Việt, lớp phủ, lớp mốc và tên đường. */
function boSung(style, bat) {
  const hien = (id) => ({ visibility: bat[id] ? 'visible' : 'none' });
  const layers = style.layers
    .filter((l) => !l.id.startsWith('highway-name'))
    .map((l) => (l.type === 'symbol' && JSON.stringify(l.layout?.['text-field'] ?? '').includes('name')
      ? { ...l, layout: { ...l.layout, 'text-field': TEN_VIET } } : l));
  const nhanDau = layers.findIndex((l) => l.type === 'symbol');
  layers.splice(nhanDau < 0 ? layers.length : nhanDau, 0,
    ...Object.entries(PHU).map(([id, { layer }]) => ({ id, source: id, ...layer, layout: hien(id) })),
    { id: DUOI_NHAN, type: 'background', layout: { visibility: 'none' } },
    ...TEN_DUONG.map((l) => ({ ...l, layout: { ...l.layout, ...hien('tenDuong') } })));
  return {
    ...style,
    glyphs: style.glyphs ?? 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      ...style.sources,
      ...Object.fromEntries(Object.entries(PHU).map(([id, { source }]) => [id, source])),
    },
    layers,
  };
}

export function taoBanDo(khung, goc, nenDau, khiLoiNen) {
  const phuBat = { tenDuong: true };
  const map = new Map({
    container: khung,
    ...goc,
    maxPitch: 67,
    canvasContextAttributes: { antialias: true },
    minZoom: 4,
    attributionControl: { compact: false, customAttribution: DU_LIEU },
  });
  map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.on('error', (e) => { console.warn(e.error?.message); khiLoiNen(); });

  // Chỉ gắn lớp dữ liệu khi kiểu nền đã xong, vì chúng cần lớp mốc có sẵn trong kiểu nền
  let sanSang = false;
  let lopCho = [];
  const overlay = new MapLibreOverlay({ interleaved: true, layers: [] });
  map.on('style.load', () => {
    sanSang = true;
    if (!map.hasControl(overlay)) map.addControl(overlay);
    overlay.setProps({ layers: lopCho });
  });
  const doiNen = (id) => {
    sanSang = false;
    map.setStyle(kieu(id), { diff: false, transformStyle: (_, moi) => boSung(moi, phuBat) });
  };
  doiNen(nenDau);

  return {
    datLop(layers) {
      lopCho = layers;
      if (sanSang) overlay.setProps({ layers });
    },
    doiNen,
    batPhu(id, bat) {
      phuBat[id] = bat;
      if (!sanSang) return;
      const cac = id === 'tenDuong' ? TEN_DUONG.map((l) => l.id) : [id];
      cac.forEach((l) => map.setLayoutProperty(l, 'visibility', bat ? 'visible' : 'none'));
    },
    bayToi: (g) => map.flyTo({ ...g, duration: 1200 }),
  };
}
