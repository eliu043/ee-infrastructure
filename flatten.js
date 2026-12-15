/* Terrain levelling under the plant model. The film's DEM (AWS Terrain Tiles) is a coarse surface model: around the
   plant the halls, cooling towers and spoil heaps show as lumps up to ~50 m, and the 3D buildings sat on them oddly.
   models/flatten.json (tools/build_flatten.py) holds a 40 m grid over the plant: w (1 under the model, easing to 0 over
   ~380 m) and t (a smooth terrace height: the DEM's low percentile, averaged). The DEM tiles go through the
   `flatdem://z/x/y` protocol below, which blends each pixel toward t by w, for every zoom, so the terrain and the
   hillshade agree and tiles meet without seams; plant3d.js sets the buildings on the same surface (PlantFlat.height).
   Tiles away from the plant pass straight through; levelled ones are cached. If the grid fails to load, nothing is
   levelled. */
(() => {
  // the AWS terrain bucket answers on four hostnames; tiles.js spreads the tiles across them (HTTP/1.1: six connections each)
  const DEM_HOSTS = ['https://s3.amazonaws.com/elevation-tiles-prod', 'https://elevation-tiles-prod.s3.amazonaws.com',
    'https://s3.us-east-1.amazonaws.com/elevation-tiles-prod', 'https://elevation-tiles-prod.s3.us-east-1.amazonaws.com'].map(h => h + '/terrarium/{z}/{x}/{y}.png');
  const DEM_URL = (z, x, y) => TileNet.url(DEM_HOSTS, z, x, y);
  let G = null;
  const b64 = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  const ready = fetch('models/flatten.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => {
    G = { ...j, w: b64(j.w, Uint8Array), t: b64(j.t, Uint16Array) };
    G.east = G.west + (G.nx - 1) * G.dlng; G.south = G.north - (G.ny - 1) * G.dlat;
    return G;
  }).catch(e => { console.warn('terrain levelling off:', e); return null; });

  // bilinear w (0–1) and t (m) at a point; w = 0 outside the grid
  function sample(lng, lat) {
    if (!G) return { w: 0, t: 0 };
    const gx = (lng - G.west) / G.dlng, gy = (G.north - lat) / G.dlat;
    if (gx < 0 || gy < 0 || gx > G.nx - 1 || gy > G.ny - 1) return { w: 0, t: 0 };
    const x0 = Math.min(G.nx - 2, Math.floor(gx)), y0 = Math.min(G.ny - 2, Math.floor(gy)), fx = gx - x0, fy = gy - y0;
    const i = y0 * G.nx + x0, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
    const W = G.w, T = G.t, n = G.nx;
    return { w: (W[i] * a + W[i + 1] * b + W[i + n] * c + W[i + n + 1] * d) / 255,
             t: (T[i] * a + T[i + 1] * b + T[i + n] * c + T[i + n + 1] * d) / 10 - 1000 };
  }
  const height = (lng, lat, dem) => { const s = sample(lng, lat); return dem + s.w * (s.t - dem); };

  const tileLng = (x, z) => x / 2 ** z * 360 - 180;
  const tileLat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(Math.sinh(n)); };
  // Despike: the AWS terrain tiles' coarser levels (z9–z12) hold patches of resampling noise where the source data meets
  // water, e.g. near Marhanets (34.757°E 47.575°N): spikes to +1,771 m and pits to −1,008 m in ~50 m ground, which the
  // terrain draws as needles. A point that differs from a 3×3 neighbour by more than `thr` is checked against the median
  // of its 7×7 window and replaced by it if it is still more than `thr` off. Two passes clear patches a few pixels wide.
  function despike(p, S, z, y) {
    const H = new Float32Array(S * S);
    for (let k = 0; k < S * S; k++) H[k] = p[k * 4] * 256 + p[k * 4 + 1] + p[k * 4 + 2] / 256 - 32768;
    const latMid = tileLat(y + 0.5, z), px = 40075016 * Math.cos(latMid * Math.PI / 180) / 2 ** z / S;
    const thr = Math.max(60, 0.5 * px), cl = v => v < 0 ? 0 : v >= S ? S - 1 : v, win = [], fix = new Map();
    for (let pass = 0; pass < 2; pass++) {
      fix.clear();
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const h = H[j * S + i]; let jump = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) jump = Math.max(jump, Math.abs(h - H[cl(j + dj) * S + cl(i + di)]));
        if (jump <= thr) continue;
        win.length = 0;
        for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) win.push(H[cl(j + dj) * S + cl(i + di)]);
        win.sort((u, v) => u - v); const med = win[24];
        if (Math.abs(h - med) > thr) fix.set(j * S + i, med);
      }
      if (!fix.size) break;
      fix.forEach((v, k) => { H[k] = v; });
    }
    let fixed = 0;
    for (let k = 0; k < S * S; k++) {
      const h0 = p[k * 4] * 256 + p[k * 4 + 1] + p[k * 4 + 2] / 256 - 32768; if (Math.abs(h0 - H[k]) < 0.01) continue;
      const v = Math.max(0, Math.min(65535.99, H[k] + 32768));
      p[k * 4] = Math.floor(v / 256); p[k * 4 + 1] = Math.floor(v) % 256; p[k * 4 + 2] = Math.floor((v - Math.floor(v)) * 256); fixed++;
    }
    return fixed;
  }
  async function level(buf, z, x, y, flat) {
    const bmp = await createImageBitmap(new Blob([buf], { type: 'image/png' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const S = bmp.width, cv = new OffscreenCanvas(S, S), cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0); bmp.close && bmp.close();
    const img = cx.getImageData(0, 0, S, S), p = img.data;
    const lngs = new Float64Array(S), lats = new Float64Array(S);
    for (let i = 0; i < S; i++) { lngs[i] = tileLng(x + (i + 0.5) / S, z); lats[i] = tileLat(y + (i + 0.5) / S, z); }
    let changed = despike(p, S, z, y);
    if (flat) for (let j = 0; j < S; j++) {
      if (lats[j] > G.north + G.dlat || lats[j] < G.south - G.dlat) continue;
      for (let i = 0; i < S; i++) {
        const s = sample(lngs[i], lats[j]); if (s.w <= 0) continue;
        const o = (j * S + i) * 4, h = p[o] * 256 + p[o + 1] + p[o + 2] / 256 - 32768;
        const v = Math.max(0, Math.min(65535.99, h + s.w * (s.t - h) + 32768));
        p[o] = Math.floor(v / 256); p[o + 1] = Math.floor(v) % 256; p[o + 2] = Math.floor((v - Math.floor(v)) * 256); changed++;
      }
    }
    if (!changed) return buf;
    cx.putImageData(img, 0, 0);
    return (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer();
  }
  const cache = new Map(); // 'z/x/y' → Promise<ArrayBuffer>; shared by the terrain and hillshade sources (and kept on disk by tiles.js)
  function tile(z, x, y, priority = 'high') {
    const k = `${z}/${x}/${y}`; if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return v; }
    const pr = (async () => {
      const buf = await TileNet.get(DEM_URL(z, x, y), priority); const g = await ready;
      const w = tileLng(x, z), e = tileLng(x + 1, z), n = tileLat(y, z), s = tileLat(y + 1, z);
      const near = !!g && !(e < g.west || w > g.east || s > g.north || n < g.south); // levelled only near the plant
      try { return await level(buf, z, x, y, near); } catch (err) { return buf; }   // every tile is despiked
    })();
    pr.catch(() => cache.delete(k));
    cache.set(k, pr); if (cache.size > 1500) cache.delete(cache.keys().next().value);
    return pr;
  }
  if (window.maplibregl) maplibregl.addProtocol('flatdem', async params => {
    const [z, x, y] = params.url.replace('flatdem://', '').split('/').map(Number);
    const data = await tile(z, x, y); return { data: data.slice(0) }; // a copy: MapLibre transfers the buffer to a worker
  });

  window.PlantFlat = { ready, sample, height, tile, tileUrl: 'flatdem://{z}/{x}/{y}' };
})();
