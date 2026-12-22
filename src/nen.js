// Hai loại nền có cùng giao diện: { datLop(lop), bayToi({ lng, lat, zoom, pitch, bearing }), huy() }.
// Mức zoom dùng thang của Google Maps; deck.gl nhỏ hơn 1 đơn vị.

// Google Maps đặt position: relative lên phần tử chứa, nên không giao thẳng #ban-do cho nó
function oChua(khung) {
  const o = document.createElement('div');
  o.style.cssText = 'width:100%;height:100%';
  khung.replaceChildren(o);
  return o;
}

export async function nenGoogle(khung, khoa, goc, khiLoi) {
  const [{ setOptions, importLibrary }, { GoogleMapsOverlay }] = await Promise.all([
    import('@googlemaps/js-api-loader'),
    import('@deck.gl/google-maps'),
  ]);
  // Google gọi hàm này khi khóa sai, hết hạn hoặc bị giới hạn tên miền
  window.gm_authFailure = () => khiLoi('Google từ chối khóa. Kiểm tra khóa, thanh toán và danh sách tên miền được phép.');
  setOptions({ key: khoa, v: 'weekly', language: 'vi', region: 'VN' });
  const { Map, RenderingType } = await importLibrary('maps');

  const map = new Map(oChua(khung), {
    center: { lng: goc.lng, lat: goc.lat },
    zoom: goc.zoom,
    tilt: goc.pitch,
    heading: goc.bearing,
    renderingType: RenderingType.VECTOR,
    tiltInteractionEnabled: true,
    headingInteractionEnabled: true,
    isFractionalZoomEnabled: true,
    gestureHandling: 'greedy',
    streetViewControl: false,
    clickableIcons: false,
  });

  // Lớp được cấp lại trong onLoad vì overlay tạo deck mới khi bản đồ rơi về raster hoặc mất WebGL
  let taoLop = () => [];
  const overlay = new GoogleMapsOverlay({ onLoad: () => overlay.setProps({ layers: taoLop() }) });
  overlay.setMap(map);

  return {
    datLop(ham) {
      taoLop = ham;
      overlay.setProps({ layers: ham() });
    },
    bayToi({ lng, lat, zoom, pitch, bearing }) {
      map.moveCamera({ center: { lng, lat }, zoom, tilt: pitch, heading: bearing });
    },
    huy() {
      overlay.finalize();
      khung.replaceChildren();
    },
  };
}

export async function nenTrong(khung, goc) {
  const { Deck, MapView, FlyToInterpolator } = await import('@deck.gl/core');
  const sangDeck = ({ lng, lat, zoom, pitch, bearing }) => ({
    longitude: lng, latitude: lat, zoom: zoom - 1, pitch, bearing, maxPitch: 67, minZoom: 7, maxZoom: 20,
  });
  const deck = new Deck({
    parent: oChua(khung),
    views: new MapView({ repeat: true }),
    controller: true,
    initialViewState: sangDeck(goc),
    getCursor: ({ isDragging, isHovering }) => (isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab'),
  });
  return {
    datLop: (ham) => deck.setProps({ layers: ham() }),
    bayToi: (g) => deck.setProps({
      initialViewState: { ...sangDeck(g), transitionDuration: 900, transitionInterpolator: new FlyToInterpolator() },
    }),
    huy() {
      deck.finalize();
      khung.replaceChildren();
    },
  };
}
