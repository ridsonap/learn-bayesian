// Checks what the page hands to R in the browser: which code, and which packages.
// Run: node tests/runr.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { kodeJalan, paketR } = new Function(`${read('src/runr.js')}\n  return { kodeJalan, paketR };`)();
const skrip = readdirSync(new URL('../R/', import.meta.url)).filter(f => f.endsWith('.R')).map(f => [f, read(`R/${f}`).trimEnd()]);

test('the Stan part is left out, and nothing else changes', () => {
  assert.ok(skrip.some(([, k]) => /cmdstanr/.test(k)));
  for (const [f, k] of skrip) {
    const jalan = kodeJalan(k);
    assert.ok(!/\bstan\b|cmdstan/i.test(jalan), f);
    if (!/cmdstanr/.test(k)) assert.equal(jalan, k, f);
    else assert.equal(k.split('\n').filter(b => b !== 'library(cmdstanr)').join('\n').indexOf(jalan), 0, `${f}: the first part should be untouched`);
  }
});

test('only the packages a script uses are downloaded', () => {
  assert.deepEqual(paketR('library(tidyverse)\nposterior::rhat(x)\nstats::sd(x)'), ['ggplot2', 'tibble', 'tidyr', 'purrr', 'dplyr', 'posterior']);
  assert.deepEqual(paketR("library('stringr')\nlibrary(stringr)\nlibrary(stats)"), ['stringr']);
  assert.deepEqual(paketR('# library(rstan)\nx <- 1 # posterior::rhat\n1 + 1'), []);
  assert.deepEqual(paketR("label <- 'library(rstan) # not code'\nlibrary(dplyr)"), ['dplyr']);
});

test('no script asks for a package that the browser version of R lacks', () => {
  const ada = ['ggplot2', 'tibble', 'tidyr', 'purrr', 'dplyr', 'posterior'];
  for (const [f, k] of skrip) for (const p of paketR(kodeJalan(k))) assert.ok(ada.includes(p), `${f}: ${p}`);
});

test('the version of R in the browser is fixed', () => {
  assert.match(read('src/runr.js'), /https:\/\/webr\.r-wasm\.org\/v\d+\.\d+\.\d+\//);
  assert.ok(!/r-wasm\.org\/latest/.test(read('src/runr.js')));
});

// A stand-in for webR, to see what the page does when R cannot be loaded, stops by itself, or is stopped
function tiruan(rencana) {
  const alamat = [], sesi = [];
  class WebR {
    constructor() { sesi.push(this); this.tutup = false; this.n = sesi.length; const r = this; this.Shelter = class { captureR(k) { return rencana.jalan(r, k); } purge() {} }; }
    async init() {}
    async evalRVoid() {}
    close() { this.tutup = true; }
  }
  const impor = async a => { alamat.push(a); await rencana.muat?.(alamat.length); return { WebR }; };
  const { jalankanR, sebab } = new Function('impor', 'window', 'location', `${read('src/runr.js').replace('import(', 'impor(')}\nreturn { jalankanR, sebab: typeof sebab === 'undefined' ? e => e.message : sebab };`)(impor, {}, { protocol: 'https:' });
  return { alamat, sesi, sebab, jalan: k => jalankanR(k, () => {}) };
}
const beres = async () => ({ output: [{ type: 'stdout', data: '[1] 2' }], images: [] });

test('after R stops by itself, the reader is told so, and the next run gets a new R', async () => {
  const t = tiruan({ jalan: async r => { if (r.n === 1) throw new Error('Program terminated with exit(0)'); return beres(); } });
  const e = await t.jalan('quit()').then(() => null, x => x);
  assert.match(t.sebab(e), /^R berhenti sendiri/);
  assert.ok(t.sesi[0].tutup, 'the broken session is closed');
  assert.deepEqual((await t.jalan('1 + 1')).baris, [['stdout', '[1] 2']]);
  assert.equal(t.sesi.length, 2);
});

test('after R cannot be loaded, the next try uses an address the browser has not given up on', async () => {
  const t = tiruan({ muat: async n => { if (n === 1) throw new TypeError('Failed to fetch'); }, jalan: beres });
  const e = await t.jalan('1 + 1').then(() => null, x => x);
  assert.match(t.sebab(e), /^R tidak bisa dimuat\. Periksa sambungan internet/);
  assert.deepEqual((await t.jalan('1 + 1')).baris, [['stdout', '[1] 2']]);
  assert.notEqual(t.alamat[0], t.alamat[1]);
});

test('runs share one R, and an error in the code does not end it', async () => {
  const t = tiruan({ jalan: async (r, k) => ({ output: [{ type: k === 'salah' ? 'error' : 'stdout', data: k }], images: [] }) });
  assert.deepEqual((await t.jalan('salah')).baris, [['error', 'salah']]);
  await t.jalan('benar');
  assert.equal(t.sesi.length, 1);
  assert.equal(t.sesi[0].tutup, false);
});
