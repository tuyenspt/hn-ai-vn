import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import './style.css';
import { taoLop, chuaXacNhan, DI_BO, MAU_TUYEN } from './lop.js';
import { NEN, taoBanDo } from './nen.js';

const GOC = {
  hoGuom: { center: [105.8525, 21.0265], zoom: 15, pitch: 55, bearing: 0 },
  metro: { center: [105.83, 21.02], zoom: 9.8, pitch: 0, bearing: 0 },
  gaTod: { center: [105.83, 21.05], zoom: 10.6, pitch: 40, bearing: 0 },
  toanThanh: { center: [105.72, 21.0], zoom: 9, pitch: 0, bearing: 0 },
};
const TINH_TRANG = { khai_thac: 'Đang khai thác', thi_cong: 'Đang thi công', khoi_cong: 'Đã khởi công, hướng tuyến có thể còn thay đổi' };
const TEN_NGUON = { do: 'Số đo trong dữ liệu mở', so_tang: 'Tính từ số tầng (3,3 m mỗi tầng)', gia_dinh: 'Giả định, chưa có số liệu' };

const $ = (chon) => document.querySelector(chon);
const so = (x, n = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: n });

const duLieu = {};
const bat = {};
const oLop = document.querySelectorAll('[data-lop]');
oLop.forEach((o) => { bat[o.dataset.lop] = o.checked; });

const banDo = taoBanDo($('#ban-do'), GOC.hoGuom, NEN[0].id, () => {
  $('#nen-loi').textContent = 'Một phần nền bản đồ không tải được. Có thể chọn nền khác.';
});
const itChuyenDong = matchMedia('(prefers-reduced-motion: reduce)');
const tt = {
  luc: 0,
  dong: !itChuyenDong.matches,
  gaRe: undefined,
  gaChon: undefined,
  khiRe(f) { if (f !== tt.gaRe) { tt.gaRe = f; veLai(); } },
};
const veLai = () => banDo.datLop(taoLop(duLieu, bat, moThe, tt));

// Sóng quanh ga: khoảng 25 khung/giây; trình duyệt tự dừng khi thẻ bị ẩn
let lanVe = 0;
function dongHo(luc) {
  if (tt.dong && bat.ga && duLieu.ga && luc - lanVe > 38) {
    lanVe = luc;
    tt.luc = luc;
    veLai();
  }
  requestAnimationFrame(dongHo);
}
requestAnimationFrame(dongHo);
itChuyenDong.addEventListener('change', () => { tt.dong = !itChuyenDong.matches; veLai(); });

// --- Thẻ thông tin ---
function moThe(loai, f) {
  if (!f) return;
  const p = f.properties;
  tt.gaChon = loai === 'ga' ? f : undefined;
  veLai();
  const noiDung = {
    phuongXa: () => [`${p.loai} ${p.ten}`, [['Mã đơn vị', p.ma], ['Diện tích', `${so(p.km2, 2)} km² (tính từ ranh giới dữ liệu mở)`]]],
    nha: () => [p.ten ?? 'Khối nhà', [['Chiều cao', `${so(p.cao)} m`], ['Nguồn chiều cao', TEN_NGUON[p.nguon]]]],
    metro: () => [`Tuyến số ${p.tuyen}`, [
      ['Đoạn', p.doan],
      ['Tình trạng', TINH_TRANG[p.tinh_trang]],
      ['Chiều dài công bố', `${so(p.km_cong_bo, 2)} km (theo ${p.nguon_km})`],
      ['Phần vẽ được trên bản đồ', `${so(p.km_ve)} km${p.so_doan_roi > 1 ? `, ${p.so_doan_roi} đoạn rời. Chỗ trống là phần chưa có dữ liệu` : ''}`],
      ['Nguồn hướng tuyến', `${p.nguon_hinh}. Do cộng đồng vẽ, không phải hướng tuyến chính thức`],
    ]],
    ga: () => [`Ga ${p.ma_ga}`, [
      ['Tuyến', p.nhanh],
      ['Vị trí', p.vi_tri],
      ['Trạng thái', chuaXacNhan(f) ? 'Cần xem lại, chưa xác nhận' : 'Khớp với bảng gốc'],
      ['Vòng trên bản đồ', `Khoảng đi bộ ${DI_BO.join(' m và ')} m, chỉ để minh họa, không phải ranh giới TOD được duyệt`],
      ...(p.ghi_chu ? [['Ghi chú', p.ghi_chu]] : []),
    ]],
  };
  const [tieuDe, dong] = noiDung[loai]();
  $('#the h2').textContent = tieuDe;
  $('#the dl').replaceChildren(...dong.flatMap(([nhan, giaTri]) => {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = nhan;
    dd.textContent = giaTri;
    return [dt, dd];
  }));
  $('#the').hidden = false;
}
$('#dong-the').onclick = () => { $('#the').hidden = true; tt.gaChon = undefined; veLai(); };

// --- Bảng điều khiển ---
oLop.forEach((o) => o.addEventListener('change', () => { bat[o.dataset.lop] = o.checked; veLai(); }));
document.querySelectorAll('[data-goc]').forEach((n) => n.addEventListener('click', () => banDo.bayToi(GOC[n.dataset.goc])));
$('#thu-gon').onclick = (e) => {
  const mo = $('#bang').classList.toggle('gon');
  e.target.textContent = mo ? 'Mở rộng' : 'Thu gọn';
  e.target.setAttribute('aria-expanded', String(!mo));
};
if (matchMedia('(max-width: 640px)').matches) $('#thu-gon').click();

// --- Tìm kiếm, chấp nhận gõ không dấu ---
const boDau = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim();
let mucTim = [];
function lapMucTim() {
  mucTim = [
    ...(duLieu.phuongXa?.features ?? []).map((f) => ({ nhan: `${f.properties.loai} ${f.properties.ten}`, ten: f.properties.ten, loai: 'phuongXa', f, tam: f.properties.tam, zoom: 13 })),
    ...(duLieu.metro?.features ?? []).filter((f) => f.properties.nhan).map((f) => ({ nhan: `Tuyến metro số ${f.properties.tuyen}`, ten: `Tuyến ${f.properties.tuyen}`, loai: 'metro', f, tam: f.properties.nhan, zoom: 11 })),
    ...(duLieu.ga?.features ?? []).map((f) => ({ nhan: `Ga ${f.properties.ma_ga}`, ten: f.properties.ma_ga, loai: 'ga', f, tam: f.geometry.coordinates, zoom: 15 })),
  ];
  $('#goi-y').replaceChildren(...mucTim.map((m) => new Option('', m.nhan)));
}
$('#o-tim').addEventListener('change', (e) => {
  const chu = boDau(e.target.value);
  $('#tim-loi').textContent = '';
  if (!chu) return;
  const m = mucTim.find((x) => boDau(x.nhan) === chu)
    ?? mucTim.find((x) => boDau(x.ten) === chu)
    ?? mucTim.find((x) => boDau(x.nhan).includes(chu));
  if (!m) { $('#tim-loi').textContent = 'Không tìm thấy phường, xã, tuyến hoặc ga này.'; return; }
  banDo.bayToi({ center: m.tam, zoom: m.zoom, pitch: 0, bearing: 0 });
  moThe(m.loai, m.f);
});

// --- Nền bản đồ ---
$('#chon-nen').replaceChildren(...NEN.map((n) => new Option(n.ten, n.id)));
$('#chon-nen').addEventListener('change', (e) => { $('#nen-loi').textContent = ''; banDo.doiNen(e.target.value); });
document.querySelectorAll('[data-phu]').forEach((o) => o.addEventListener('change', () => banDo.batPhu(o.dataset.phu, o.checked)));

// --- Chú giải tuyến metro ---
function lapChuGiaiMetro() {
  const muc = (chu, mau) => {
    const li = document.createElement('li');
    if (mau) {
      const i = document.createElement('i');
      i.className = 'vach';
      i.style.background = `rgb(${mau})`;
      li.append(i);
    }
    const span = document.createElement('span');
    span.textContent = chu;
    li.append(span);
    return li;
  };
  const tuyen = Object.keys(MAU_TUYEN).sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.length - b.length);
  $('#tuyen-co').replaceChildren(...tuyen.map((t) => muc(`Tuyến ${t}`, MAU_TUYEN[t])));
  $('#tuyen-chua').replaceChildren(...duLieu.metro.chua_co_hinh.map((t) => muc(`Tuyến ${t.tuyen}: ${t.doan}, ${so(t.km_cong_bo)} km`)));
}

// --- Dữ liệu ---
async function tai(ten, tep) {
  const r = await fetch(`${import.meta.env.BASE_URL}data/${tep}`);
  if (!r.ok) throw new Error(`${tep}: HTTP ${r.status}`);
  duLieu[ten] = await r.json();
  veLai();
}

async function khoiDong() {
  await document.fonts.load("600 16px 'Be Vietnam Pro'", 'Hà Nội');
  await Promise.all([
    Promise.all([tai('phuongXa', 'phuong-xa.geojson'), tai('ga', 'ga-metro.geojson'), tai('metro', 'tuyen-metro.geojson').then(lapChuGiaiMetro)]).then(lapMucTim),
    tai('nha', 'nha-ho-guom.geojson').then(() => {
      const { thong_ke: t, features } = duLieu.nha;
      $('#ty-le').textContent = `${so((100 * t.gia_dinh) / features.length)}%`;
    }),
  ]);
}
khoiDong().catch((loi) => {
  console.error(loi);
  $('#tim-loi').textContent = 'Không tải được một phần dữ liệu. Hãy tải lại trang.';
});
