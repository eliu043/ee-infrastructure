// Capture article headers (masthead logo + headline + date line) for the Kyiv cold open, at 2× resolution.
// Run: node tools/capture_articles.mjs   (needs Google Chrome; writes news/raw/<id>-logo.png, -head.png and -date.png;
// tools/compose_articles.py then sets each pair on a uniform card → news/<id>.png)
// Only the masthead, headline and dateline are kept: no lead photos (those belong to the photographers / agencies).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const ARTICLES = [
  { id: 'kyivpost-0109', url: 'https://www.kyivpost.com/post/67734', date: /Jan\. 9, 2026/ },
  { id: 'kyivindependent-0124', url: 'https://kyivindependent.com/explosions-heard-in-kyiv-as-russia-launches-mass-attack/', date: /January 24, 2026 1:44/, logo: 'img[alt="KI logo"]' },
  { id: 'rbc-0130', url: 'https://newsukraine.rbc.ua/analytics/we-re-not-going-anywhere-how-kyiv-s-residents-1769762820.html', date: /January 30, 2026/ },
  { id: 'censor-0131', url: 'https://censor.net/en/news/3598197/emergency-power-cuts-in-kyiv-the-metro-is-operating-only-as-a-shelter', date: /31\.01\.26 11:25/, head: 'h1' },
  { id: 'pravda-0131', url: 'https://www.pravda.com.ua/eng/news/2026/01/31/8018812/', date: /31 JANUARY, 12:06/i },
  { id: 'france24-0131', url: 'https://www.france24.com/en/europe/20260131-technical-malfunction-causes-mass-power-outages-in-ukraine', date: /31\/01\/2026/, logo: 'svg.a-svg--logo-france24' },
  // calmer alternatives (Dec 2026 review): the 9 Jan heat figures, a Troieshchyna report, and a non-local frame from 2023
  { id: 'interfax-0109', url: 'https://en.interfax.com.ua/news/general/1135025.html', date: /09\.01\.2026/ },
  { id: 'ukrinform-0109', url: 'https://www.ukrinform.net/rubric-ato/4078641-kyiv-restores-water-supply-for-all-residents.html', date: /09\.01\.2026/ },
  { id: 'hromadske-0113', url: 'https://hromadske.ua/en/society/257773-four-days-without-heating-in-kyiv-dogs-provide-warmth-neighbors-share-food-and-psychologists-calm-people-down', date: /13 January 2026/i, logo: '.c-header__logo img' },
  { id: 'euromaidan-0114', url: 'https://euromaidanpress.com/2026/01/14/ussia-breaks-kyiv-energy-ring-crisis/', date: /14\/01\/2026|January 14, 2026/ },
  { id: 'nyt-2023', url: 'https://www.nytimes.com/2023/03/30/world/europe/ukraine-satellite-darkness.html', date: /March 30, 2023/ },
];
// ONLY=id1,id2 node tools/capture_articles.mjs  recaptures just those
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const OUT = fileURLToPath(new URL('../news/raw/', import.meta.url)); mkdirSync(OUT, { recursive: true });
const PROFILE = process.env.TMPDIR + 'cap-profile'; rmSync(PROFILE, { recursive: true, force: true });
const PORT = 9333;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--hide-scrollbars', '--window-size=1100,1400', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let k = 0; k < 40 && !ws; k++) { await wait(250); try { const t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = t.find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch (e) {} }
await new Promise(r => ws.onopen = r);
let seq = 0; const pend = new Map(), events = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method) events.push(d); };
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, d => d.error ? rej(new Error(method + ': ' + d.error.message)) : res(d.result)); ws.send(JSON.stringify({ id, method, params })); });
const run = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'js error'); return r.result.value; };

await cdp('Page.enable'); await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1400, deviceScaleFactor: 2, mobile: false });
await cdp('Network.enable');
await cdp('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });

// in-page helpers: decline cookie prompts, find the parts, hide anything fixed that would sit over them
const PAGE = String.raw`
window.__cap = {
  deny() { const b = [...document.querySelectorAll('button, a')].find(e => /^(deny|reject all|decline|refuse|continue without accepting)$/i.test(e.innerText.trim())); if (b) b.click(); return !!b; },
  rect(el) { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; },
  parts(dateSrc, headSel, logoSel) {
    const h1 = document.querySelector(headSel || 'article h1, main h1, h1'); if (!h1) return { err: 'no h1' };
    const hb = h1.getBoundingClientRect();
    const re = new RegExp(dateSrc.slice(1, dateSrc.lastIndexOf('/')), dateSrc.slice(dateSrc.lastIndexOf('/') + 1));
    // the smallest visible element near the headline whose text matches the date
    const near = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.height < 120 && b.top > hb.top - 200 && b.top < hb.bottom + 420 && re.test(e.innerText || ''); });
    near.sort((a, b) => a.innerText.length - b.innerText.length);
    const date = near[0];
    // the logo: the widest visible image/svg in the top 180 px that links home or sits in the header
    const logos = [...document.querySelectorAll('img, svg')].filter(e => { const b = e.getBoundingClientRect(); return b.top + scrollY < 180 && b.width > 90 && b.height > 14 && b.height < 120 && getComputedStyle(e).visibility !== 'hidden'
      && (e.closest('a[href="/"], a[href$="/en"], a[href$="/eng/"], a[href$="/en/"], header, [class*=logo]') || /logo/i.test(e.getAttribute('alt') || e.getAttribute('class') || '')); });
    logos.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    if (logoSel) { const l = [...document.querySelectorAll(logoSel)].find(e => e.getBoundingClientRect().width > 0); if (l) logos.unshift(l); }
    return { h1: this.rect(h1), date: date ? this.rect(date) : null, dateText: date ? date.innerText.trim().slice(0, 80) : null, logo: logos[0] ? this.rect(logos[0]) : null };
  },
  hideOver(r, keep) {   // fixed / sticky boxes (cookie prompts, ad pop-ups, sticky bars) that overlap r; keep: spare the box holding r itself
    let n = 0; const t = keep ? document.elementFromPoint(r.x + r.w / 2 - scrollX, r.y + r.h / 2 - scrollY) : null;
    for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.position !== 'fixed' && s.position !== 'sticky') continue; if (t && e.contains(t)) continue;
      const b = e.getBoundingClientRect(), y = b.top + scrollY; if (b.left < r.x + r.w && r.x < b.right && y < r.y + r.h && r.y < y + b.height) { e.style.visibility = 'hidden'; n++; } }
    return n;
  },
};`;

const shot = async (r, file, pad = 0) => {
  const clip = { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.w + 2 * pad, height: r.h + 2 * pad, scale: 1 };
  const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
  writeFileSync(OUT + file, Buffer.from(data, 'base64'));
};
const report = [];
for (const a of ARTICLES.filter(a => !ONLY.length || ONLY.includes(a.id))) {
  try {
    await cdp('Page.navigate', { url: a.url });
    await wait(6000);
    await run(PAGE);
    if (await run('__cap.deny()')) await wait(1200);
    await run(PAGE);
    const p = await run(`__cap.parts(${JSON.stringify(String(a.date))}, ${JSON.stringify(a.head || '')}, ${JSON.stringify(a.logo || '')})`);
    if (p.err) throw new Error(p.err);
    // the headline and the date line are captured separately and stacked by compose_articles.py, so whatever sits
    // between or beside them on the page (standfirsts, share buttons, view counts) is left out
    for (const [r, f, pad] of [[p.h1, 'head', 3], [p.date, 'date', 3]]) { if (!r) continue;
      await run(`window.scrollTo(0, ${Math.max(0, r.y - 300)}); __cap.hideOver(${JSON.stringify({ ...r, y: r.y - 20, h: r.h + 40 })})`); await wait(700);
      await shot(r, `${a.id}-${f}.png`, pad); }
    if (p.logo) { await run(`window.scrollTo(0, 0)`); await wait(600); await run(`__cap.hideOver(${JSON.stringify(p.logo)}, true)`); await shot(p.logo, `${a.id}-logo.png`, 6); }
    report.push({ id: a.id, ok: true, date: p.dateText, logo: !!p.logo });
  } catch (e) { report.push({ id: a.id, ok: false, err: e.message }); }
}
console.log(JSON.stringify(report, null, 1));
ws.close(); chrome.kill(); await new Promise(r => chrome.on('exit', r)); await wait(500); rmSync(PROFILE, { recursive: true, force: true, maxRetries: 5 });
