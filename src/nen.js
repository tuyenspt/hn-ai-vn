import { Map, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapboxOverlay } from '@deck.gl/mapbox';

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

export function taoBanDo(khung, goc, nenDau, khiLoiNen) {
  const map = new Map({
    container: khung,
    style: kieu(nenDau),
    ...goc,
    maxPitch: 67,
    minZoom: 4,
    attributionControl: { compact: false, customAttribution: DU_LIEU },
  });
  map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');
  const overlay = new MapboxOverlay({ interleaved: false, layers: [] });
  map.addControl(overlay);

  const phuBat = {};
  function vePhu() {
    const nhanDau = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
    for (const [id, { source, layer }] of Object.entries(PHU)) {
      const co = Boolean(map.getLayer(id));
      if (phuBat[id] && !co) {
        if (!map.getSource(id)) map.addSource(id, source);
        map.addLayer({ id, source: id, ...layer }, nhanDau);
      } else if (!phuBat[id] && co) {
        map.removeLayer(id);
        map.removeSource(id);
      }
    }
  }
  // Nền đường phố mặc định ghi tên tiếng Anh; ưu tiên tên tiếng Việt, rồi tên gốc tại chỗ
  function vietHoaNhan() {
    for (const l of map.getStyle().layers) {
      if (l.type === 'symbol' && JSON.stringify(l.layout?.['text-field'] ?? '').includes('name')) {
        map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:vi'], ['get', 'name']]);
      }
    }
  }
  // Đổi nền sẽ xóa các lớp phủ, nên vẽ lại mỗi khi kiểu nền tải xong
  let sanSang = false;
  map.on('style.load', () => { sanSang = true; vietHoaNhan(); vePhu(); });
  map.on('error', (e) => { console.warn(e.error?.message); khiLoiNen(); });

  return {
    datLop: (layers) => overlay.setProps({ layers }),
    doiNen(id) { sanSang = false; map.setStyle(kieu(id), { diff: false }); },
    batPhu(id, bat) { phuBat[id] = bat; if (sanSang) vePhu(); },
    bayToi: (g) => map.flyTo({ ...g, duration: 1200 }),
  };
}
