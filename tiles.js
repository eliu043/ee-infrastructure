/* Tile network: every map tile the film fetches (imagery in film.js, terrain in flatten.js) comes through here.
   - Hostnames: a browser opens at most six connections to an HTTP/1.1 server, and Esri's imagery and the AWS terrain
     bucket are HTTP/1.1. Both answer on more than one hostname with the same tiles, so tiles are spread across them
     (always the same hostname for the same tile, so caches still match): 12 connections for Esri, 24 for the terrain.
   - Disk: tiles are kept in the browser's Cache Storage, so a reload, or the next pass of the loop, reads them from
     disk instead of the network. The servers' own HTTP caching can't be relied on (NASA GIBS sends no-store).
     Cache Storage needs a secure page (https, or localhost / 127.0.0.1); elsewhere tiles just come from the network.
   - Retries: a server error or a dropped connection is retried twice rather than left as a hole; a missing tile
     (4xx, e.g. outside a night-lights swath) fails at once. A body cut short in transit can still arrive as a
     "successful" response, so every tile is checked for its image's end marker: an incomplete one is fetched again and
     never stored (on disk it would stay broken), and one found incomplete on disk is replaced.
   TileNet.clear() empties the disk cache (bump STORE to do that for everyone). */
(() => {
  const STORE = 'ee-tiles-v1';
  const disk = window.caches && window.isSecureContext ? caches.open(STORE).catch(() => null) : Promise.resolve(null);
  const wait = ms => new Promise(res => setTimeout(res, ms));
  // whole image? a JPEG ends with its EOI marker (FF D9), a PNG with its IEND chunk
  function complete(buf) {
    const u = new Uint8Array(buf), n = u.length; if (n < 12) return false;
    if (u[0] === 0xff && u[1] === 0xd8) { for (let i = n - 2; i >= Math.max(2, n - 32); i--) if (u[i] === 0xff && u[i + 1] === 0xd9) return true; return false; }
    if (u[0] === 0x89 && u[1] === 0x50) return u[n - 8] === 0x49 && u[n - 7] === 0x45 && u[n - 6] === 0x4e && u[n - 5] === 0x44;
    return true;   // another format: nothing to check
  }
  async function net(url, priority) {   // → { buf, type, whole }
    for (let k = 0; ; k++) {
      let r = null, buf = null;
      try { r = await fetch(url, { credentials: 'omit', priority }); if (r.ok) buf = await r.arrayBuffer(); } catch (e) { if (k >= 2) throw e; }
      if (r && !r.ok && (r.status < 500 || k >= 2)) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
      if (buf && (complete(buf) || k >= 2)) return { buf, type: r.headers.get('content-type') || '', whole: complete(buf) };
      await wait(400 * (k + 1));
    }
  }
  // url → ArrayBuffer. priority: 'high' for tiles on screen now, 'low' for prefetching
  async function get(url, priority = 'high') {
    const c = await disk;
    if (c) { try { const hit = await c.match(url); if (hit) { const b = await hit.arrayBuffer(); if (complete(b)) return b; c.delete(url); } } catch (e) {} }
    const { buf, type, whole } = await net(url, priority);
    if (c && whole) c.put(url, new Response(buf.slice(0), { headers: { 'content-type': type } })).catch(() => {});   // disk full or unavailable: carry on without it
    return buf;
  }
  // the URL of tile z/x/y from one template, or from a list of equivalent hostnames
  const url = (tpl, z, x, y) => (Array.isArray(tpl) ? tpl[(x + y) % tpl.length] : tpl).replace('{z}', z).replace('{x}', x).replace('{y}', y);
  window.TileNet = { get, url, clear: () => window.caches ? caches.delete(STORE) : Promise.resolve(false) };
})();
