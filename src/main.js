import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import './style.css';
import { taoLop, chuaXacNhan } from './lop.js';
import { nenGoogle, nenTrong } from './nen.js';

const GOC = {
  hoGuom: { lng: 105.8525, lat: 21.0265, zoom: 16, pitch: 55, bearing: 0 },
  toanThanh: { lng: 105.72, lat: 21.0, zoom: 10, pitch: 0, bearing: 0 },
};
const TEN_NGUON = { do: 'Số đo trong dữ liệu mở', so_tang: 'Tính từ số tầng (3,3 m mỗi tầng)', gia_dinh: 'Giả định, chưa có số liệu' };
const KHOA_LUU = 'hn-ai-vn.khoa-google';

const $ = (chon) => document.querySelector(chon);
const so = (x, n = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: n });

const duLieu = {};
const bat = {};
const oLop = document.querySelectorAll('[data-lop]');
oLop.forEach((o) => { bat[o.dataset.lop] = o.checked; });

let nen;
const veLai = () => nen?.datLop(() => taoLop(duLieu, bat, moThe));

// --- Thẻ thông tin ---
function moThe(loai, f) {
  if (!f) return;
  const p = f.properties;
  const noiDung = {
    phuongXa: () => [`${p.loai} ${p.ten}`, [['Mã đơn vị', p.ma], ['Diện tích', `${so(p.km2, 2)} km² (tính từ ranh giới dữ liệu mở)`]]],
    nha: () => [p.ten ?? 'Khối nhà', [['Chiều cao', `${so(p.cao)} m`], ['Nguồn chiều cao', TEN_NGUON[p.nguon]]]],
    ga: () => [`Ga ${p.ma_ga}`, [
      ['Tuyến', p.nhanh],
      ['Vị trí', p.vi_tri],
      ['Trạng thái', chuaXacNhan(f) ? 'Cần xem lại, chưa xác nhận' : 'Khớp với bảng gốc'],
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
$('#dong-the').onclick = () => { $('#the').hidden = true; };

// --- Bảng điều khiển ---
oLop.forEach((o) => o.addEventListener('change', () => { bat[o.dataset.lop] = o.checked; veLai(); }));
document.querySelectorAll('[data-goc]').forEach((n) => n.addEventListener('click', () => nen?.bayToi(GOC[n.dataset.goc])));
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
    ...(duLieu.phuongXa?.features ?? []).map((f) => ({ nhan: `${f.properties.loai} ${f.properties.ten}`, ten: f.properties.ten, loai: 'phuongXa', f, tam: f.properties.tam, zoom: 14 })),
    ...(duLieu.ga?.features ?? []).map((f) => ({ nhan: `Ga ${f.properties.ma_ga}`, ten: f.properties.ma_ga, loai: 'ga', f, tam: f.geometry.coordinates, zoom: 16 })),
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
  if (!m) { $('#tim-loi').textContent = 'Không tìm thấy phường, xã hoặc ga này.'; return; }
  nen?.bayToi({ lng: m.tam[0], lat: m.tam[1], zoom: m.zoom, pitch: 0, bearing: 0 });
  moThe(m.loai, m.f);
});

// --- Nền bản đồ ---
const docKhoa = () => { try { return localStorage.getItem(KHOA_LUU); } catch { return null; } };
const khoa = docKhoa() || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

function baoNen(chu, moRa) {
  $('#trang-thai-nen').textContent = chu;
  $('#cai-khoa').open = moRa;
}
async function veNenTrong(lyDo) {
  nen?.huy();
  nen = undefined;
  nen = await nenTrong($('#ban-do'), GOC.hoGuom);
  baoNen(lyDo, true);
  veLai();
}
async function khoiDongNen() {
  if (!khoa) return veNenTrong('Chưa có nền Google Maps: thiếu khóa');
  try {
    nen = await nenGoogle($('#ban-do'), khoa, GOC.hoGuom, veNenTrong);
    baoNen('Nền: Google Maps', false);
    veLai();
  } catch (loi) {
    console.error(loi);
    await veNenTrong('Không tải được Google Maps');
  }
}
$('#form-khoa').addEventListener('submit', (e) => {
  e.preventDefault();
  const k = $('#o-khoa').value.trim();
  if (k) { localStorage.setItem(KHOA_LUU, k); location.reload(); }
});
$('#xoa-khoa').onclick = () => { localStorage.removeItem(KHOA_LUU); location.reload(); };

// --- Dữ liệu ---
async function tai(ten, tep) {
  const r = await fetch(`${import.meta.env.BASE_URL}data/${tep}`);
  if (!r.ok) throw new Error(`${tep}: HTTP ${r.status}`);
  duLieu[ten] = await r.json();
  veLai();
}

// Không dùng await ở cấp ngoài cùng: các gói tải động phụ thuộc tệp này nên sẽ chờ nhau mãi
async function khoiDong() {
  await document.fonts.load("600 16px 'Be Vietnam Pro'", 'Hà Nội');
  await Promise.all([
    khoiDongNen(),
    Promise.all([tai('phuongXa', 'phuong-xa.geojson'), tai('ga', 'ga-metro.geojson')]).then(lapMucTim),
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
