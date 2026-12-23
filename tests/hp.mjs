// Checks the page on phone and tablet screens, in an installed Chrome. No package is needed.
// Run: node tests/hp.mjs    Chrome somewhere else: CHROME=/path/to/chrome node tests/hp.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before } from 'node:test';

const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => p && existsSync(p));
const HP = { kecil: [320, 568], biasa: [393, 659], rebah: [734, 343], pendek: [658, 280], tablet: [768, 954], 'tablet rebah': [1024, 698] }; // what is left of the screen between the bars of the browser
const skip = !chrome && 'Chrome was not found; set CHROME to its path';
const galat = []; // errors in the page
let proses, folder, kirim;

before(async () => {
  if (skip) return;
  folder = mkdtempSync(join(tmpdir(), 'belajar-bayes-'));
  proses = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${folder}`, '--no-first-run', '--no-default-browser-check', 'about:blank']);
  const alamat = await new Promise((ya, tidak) => { let s = ''; proses.stderr.on('data', d => { s += d; const a = s.match(/ws:\/\/\S+/); if (a) ya(a[0]); }); proses.on('exit', () => tidak(new Error(`Chrome did not start\n${s}`))); });
  const ws = new WebSocket(alamat), tunggu = new Map(); let n = 0;
  await new Promise(ya => { ws.onopen = ya; });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.method === 'Runtime.exceptionThrown') galat.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); tunggu.get(m.id)?.(m); tunggu.delete(m.id); };
  const kirimKe = (sessionId, method, params = {}) => new Promise((ya, tidak) => { const id = ++n; tunggu.set(id, m => (m.error ? tidak(new Error(m.error.message)) : ya(m.result))); ws.send(JSON.stringify({ id, sessionId, method, params })); });
  const { targetId } = await kirimKe(undefined, 'Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await kirimKe(undefined, 'Target.attachToTarget', { targetId, flatten: true });
  kirim = (method, params) => kirimKe(sessionId, method, params);
  await kirim('Runtime.enable');
  await kirim('Emulation.setTouchEmulationEnabled', { enabled: true });
  await kirim('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // scrolling is instant
});
after(async () => { if (skip) return; const selesai = new Promise(ya => proses.on('exit', ya)); proses.kill(); await selesai; rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });

// Runs a function in the page and returns its result
const di = async (f, ...a) => { const { result, exceptionDetails: e } = await kirim('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }); if (e) throw new Error(e.exception?.description || e.text); return result.value; };
const layar = async nama => {
  const [width, height] = HP[nama];
  await kirim('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await kirim('Page.navigate', { url: 'about:blank' });
  await kirim('Page.navigate', { url: new URL('../index.html', import.meta.url).href });
  await di(async () => { while (document.readyState !== 'complete' || !document.querySelector('#nav a')) await new Promise(f => setTimeout(f, 20)); });
  return di(() => [...document.querySelectorAll('#pick option')].map(o => o.value));
};
// Moves one finger from a to b, both [x, y]
const usap = async ([x, y], [u, v]) => {
  const jari = (type, ...touchPoints) => kirim('Input.dispatchTouchEvent', { type, touchPoints });
  await jari('touchStart', { x, y });
  for (let i = 1; i <= 12; i++) { await jari('touchMove', { x: x + (u - x) * i / 12, y: y + (v - y) * i / 12 }); await new Promise(f => setTimeout(f, 16)); }
  await jari('touchEnd');
  await di(async () => { // the page and the row of settings glide on for a while
    const letak = () => `${scrollY} ${document.querySelector('.ctl').scrollLeft}`;
    for (let diam = 0, l = letak(); diam < 5; l = letak()) { await new Promise(f => setTimeout(f, 40)); diam = l === letak() ? diam + 1 : 0; }
  });
};
const buka = async id => {
  await di(async h => { location.hash = h; await new Promise(f => setTimeout(f, 30)); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); }, id);
  assert.deepEqual(galat.splice(0), [], `${id} opens without an error`);
};

test('no page is wider than the phone', { skip }, async () => {
  for (const hp of Object.keys(HP)) for (const id of await layar(hp)) {
    await buka(id);
    assert.equal(await di(() => document.documentElement.scrollWidth - innerWidth), 0, `${id}, ${hp}`);
  }
});

test('each chart can be watched while any setting is changed', { skip }, async () => {
  for (const hp of Object.keys(HP)) for (const id of await layar(hp)) {
    await buka(id);
    const hasil = await di(() => {
      const alat = document.querySelector('.ctl'), kotak = e => e.getBoundingClientRect(), buruk = [];
      if (!alat) return buruk;
      for (const plot of document.querySelectorAll('.lab .plot')) {
        scrollTo(0, kotak(plot).top + scrollY - kotak(alat).height - (kotak(alat).top > 0 && getComputedStyle(document.querySelector('.jump')).position === 'sticky' ? kotak(document.querySelector('.jump')).height : 0) - 4);
        const a = kotak(alat), p = kotak(plot), judul = plot.closest('.chart').querySelector('h3').textContent;
        const lihat = (Math.min(innerHeight, p.bottom) - Math.max(p.top, a.bottom, 0)) / p.height;
        if (a.top < 0 || a.bottom > innerHeight * 0.5) buruk.push(`${judul}: the settings are at ${Math.round(a.top)} to ${Math.round(a.bottom)} of ${innerHeight}`);
        else if (lihat < 0.6) buruk.push(`${judul}: ${Math.round(100 * lihat)}% of the chart is in view`);
      }
      for (const c of alat.children) { c.scrollIntoView({ block: 'nearest', inline: 'start' }); const r = kotak(c); if (r.left < 0 || r.right > innerWidth) buruk.push(`${c.textContent.trim().slice(0, 30)}: from ${Math.round(r.left)} to ${Math.round(r.right)}`); }
      return buruk;
    });
    assert.deepEqual(hasil, [], `${id}, ${hp}`);
  }
});

test('the words in a chart do not touch, and the titles of its axes stay inside it', { skip }, async () => {
  for (const hp of Object.keys(HP)) for (const id of await layar(hp)) {
    await buka(id);
    const buruk = await di(() => [...document.querySelectorAll('.plot svg')].flatMap(s => {
      const S = s.getBoundingClientRect(), kata = [...s.querySelectorAll('text')].map(e => [e, e.getBoundingClientRect()]);
      const luar = kata.filter(([e, r]) => e.matches('.axt') && Math.max(S.left - r.left, r.right - S.right, S.top - r.top, r.bottom - S.bottom) > 2);
      const sentuh = kata.filter(([, a], i) => kata.slice(i + 1).some(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5));
      return [...luar, ...sentuh].map(([e]) => e.textContent);
    }));
    assert.deepEqual(buruk, [], `${id}, ${hp}`);
  }
});

test('the first chart can be watched while the buttons of the start page are pressed', { skip }, async () => {
  for (const hp of Object.keys(HP).slice(1)) { // only the upper half fits on the smallest phone
    await layar(hp); await buka('mulai');
    const lihat = await di(() => Math.max(...[8, innerHeight / 2, innerHeight - 52].map(y => { // the buttons at the top, halfway or at the bottom
      scrollTo(0, document.querySelector('.hero .b').getBoundingClientRect().top + scrollY - y);
      const p = document.querySelector('.hero .plot').getBoundingClientRect();
      return (Math.min(innerHeight, p.bottom) - Math.max(0, p.top)) / p.height;
    })));
    assert.ok(lihat >= 0.6, `${hp}: ${Math.round(100 * lihat)}% of the chart is in view`);
  }
});

test('a finger moves a slider, the row of settings or the page, one at a time', { skip }, async () => {
  await layar('biasa'); await buka('beta');
  const kini = () => di(() => {
    const alat = document.querySelector('.ctl'), s = alat.querySelector('input'), r = s.getBoundingClientRect(), l = alat.querySelector('label').getBoundingClientRect();
    return { nilai: s.value, baris: alat.scrollLeft, halaman: scrollY, jempol: [r.left + 8 + (r.width - 16) * (s.value - s.min) / (s.max - s.min), r.top + r.height / 2], lintasan: [r.left + r.width * 0.8, r.top + r.height / 2], label: [l.left + 220, l.top + 9] };
  });
  await di(() => { scrollTo(0, document.querySelector('.lab .chart').getBoundingClientRect().top + scrollY - 160); });
  let a = await kini();
  await usap(a.jempol, [a.jempol[0] + 120, a.jempol[1]]);
  let z = await kini();
  assert.notEqual(z.nilai, a.nilai, 'dragging the slider changes its value');
  assert.deepEqual([z.baris, z.halaman], [a.baris, a.halaman], 'and moves nothing else');
  a = z;
  await usap(a.label, [a.label[0] - 200, a.label[1]]);
  z = await kini();
  assert.ok(z.baris > 100, 'swiping a label moves the row');
  assert.deepEqual([z.nilai, z.halaman], [a.nilai, a.halaman], 'and changes nothing else');
  await di(() => { document.querySelector('.ctl').scrollLeft = 0; });
  a = await kini();
  await usap(a.lintasan, [a.lintasan[0], a.lintasan[1] + 240]);
  z = await kini();
  assert.ok(z.halaman < a.halaman - 100, 'scrolling the page may start on a slider');
  assert.equal(z.nilai, a.nilai, 'and leaves its value alone');
});

test('"Lihat di lab" brings the changed setting into view', { skip }, async () => {
  for (const id of await layar('biasa')) {
    await buka(id);
    const hasil = await di(async () => {
      const buruk = [], alat = [...document.querySelectorAll('.ctl [data-k]')], nilai = () => alat.map(e => e.querySelector('output')?.textContent ?? e.querySelector(':checked')?.value);
      for (const b of document.querySelectorAll('[data-efek]')) {
        document.querySelector('#reset').click(); const awal = nilai();
        b.click(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
        const kini = nilai(), ubah = alat.filter((e, i) => kini[i] !== awal[i]);
        if (ubah.length && !ubah.some(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })) buruk.push(b.getAttribute('aria-label'));
      }
      return buruk;
    });
    assert.deepEqual(hasil, [], id);
  }
});

test('the meaning of a word appears beside it and fits on the screen', { skip }, async () => {
  for (const hp of Object.keys(HP)) for (const id of await layar(hp)) {
    await buka(id);
    const hasil = await di(() => {
      const buruk = [];
      for (const [i, t] of [...document.querySelectorAll('.ist')].filter(t => t.getClientRects().length).entries()) {
        t.scrollIntoView({ block: ['start', 'center', 'end'][i % 3] }); t.click();
        const r = document.querySelector('.arti p').getBoundingClientRect(), kata = [...t.getClientRects()].pop();
        if (r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) buruk.push(`${t.textContent}: ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}`);
        if (Math.max(r.top - kata.bottom, kata.top - r.bottom) > 12) buruk.push(`${t.textContent}: far from the word`);
        t.click();
      }
      return buruk;
    });
    assert.deepEqual(hasil, [], `${id}, ${hp}`);
  }
});

test('code leaves room to scroll the page, and phone keyboards leave the code alone', { skip }, async () => {
  for (const hp of Object.keys(HP)) for (const id of (await layar(hp)).slice(1, -1)) {
    await buka(id);
    const tinggi = () => document.querySelector('.code').offsetHeight, baca = await di(tinggi);
    await di(() => document.querySelector('#ubah').click());
    const tulis = await di(tinggi);
    assert.ok(Math.max(baca, tulis) <= 0.7 * HP[hp][1], `${id}, ${hp}: ${baca} and ${tulis} of ${HP[hp][1]}`);
    assert.ok(tulis <= 440, `${id}, ${hp}: the editor is ${tulis} high, and a keyboard needs room too`);
    assert.deepEqual(await di(() => { const t = document.querySelector('textarea'); return [t.getAttribute('autocorrect'), t.getAttribute('autocapitalize'), t.spellcheck, parseFloat(getComputedStyle(t).fontSize) >= 16]; }), ['off', 'off', false, true], `${id}, ${hp}`);
  }
});

test('leaving a page while a chart is about to be redrawn causes no error', { skip }, async () => {
  await layar('biasa'); await buka('beta');
  await di(async () => {
    const s = document.querySelector('.ctl input[type=range]'); s.value = s.max; s.dispatchEvent(new Event('input', { bubbles: true }));
    location.hash = 'pilih'; dispatchEvent(new HashChangeEvent('hashchange')); // the page changes before the next frame
    await new Promise(f => setTimeout(f, 200));
  });
  assert.deepEqual(galat, []);
});

test('the screen stays on while R is loading, and no longer', { skip }, async () => {
  await layar('biasa'); await buka('beta');
  await kirim('Network.enable'); await kirim('Network.setBlockedURLs', { urls: ['*r-wasm.org*'] });
  const catatan = await di(async () => {
    const catatan = [], tekan = () => document.querySelector('#jalankan').click(), sampai = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(g => setTimeout(g, 20)); };
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async apa => { catatan.push(apa); return { release: async () => { catatan.push('off'); } }; } } });
    document.querySelector('#ubah').click();
    tekan(); await sampai(() => /^R tidak/.test(document.querySelector('.status').textContent)); await sampai(() => catatan.length > 1); // it cannot be loaded
    tekan(); tekan(); await sampai(() => catatan.length > 3); // stopped by the reader
    return catatan;
  });
  await kirim('Network.setBlockedURLs', { urls: [] });
  assert.deepEqual(catatan, ['screen', 'off', 'screen', 'off']);
});
