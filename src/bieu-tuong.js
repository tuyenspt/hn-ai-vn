// Biểu tượng TOD: đầu tàu metro giữa các khối nhà, đặt trong ghim vị trí
function veGhim(mauNen, mauNet, vien) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="152" viewBox="0 0 64 76">
    <path d="M32 74 23 62H14A12 12 0 0 1 2 50V14A12 12 0 0 1 14 2H50A12 12 0 0 1 62 14V50A12 12 0 0 1 50 62H41Z" fill="${mauNen}" stroke="${vien}" stroke-width="3" stroke-linejoin="round"/>
    <g fill="${mauNet}" opacity=".6"><path d="M8 52V30h9v22zM47 52V24h9v28z"/><path d="M13 30V18h6v12zM45 24V13h6v11z"/></g>
    <rect x="18" y="14" width="28" height="35" rx="9" fill="${mauNet}" stroke="${mauNen}" stroke-width="2.5"/>
    <rect x="23" y="21" width="18" height="11" rx="2.5" fill="${mauNen}"/>
    <circle cx="25.5" cy="40" r="2.6" fill="${mauNen}"/><circle cx="38.5" cy="40" r="2.6" fill="${mauNen}"/>
    <path d="M25 50l-4 7M39 50l4 7M22.5 54h19" stroke="${mauNet}" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}
const anh = (svg) => ({ url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width: 128, height: 152, anchorY: 150 });

export const GHIM = {
  khop: anh(veGhim('#1d5fa8', '#ffffff', '#ffffff')),
  canXem: anh(veGhim('#ffffff', '#d9480f', '#d9480f')),
};
