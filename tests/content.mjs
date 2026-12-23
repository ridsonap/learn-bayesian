// Checks the guesses, the questions, the glossary and the numbers quoted in the text.
// Run: node tests/content.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { MODUL, SATU, SEJARAH, REF, PILIH, ISTILAH, KEY, judulX, potong, tebakan, awal } = new Function(`${['math', 'chart', 'history', 'istilah', 'modules'].map(f => read(`src/${f}.js`)).join('\n')}
  return { MODUL, SATU, SEJARAH, REF, PILIH, ISTILAH, KEY, judulX: typeof judulX === 'undefined' ? null : judulX, potong, tebakan, awal };`)();

const HALAMAN = [...MODUL, SATU]; // the shared page is built like a module, without questions or history
const polos = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
const nama = i => ISTILAH[i][0];
const tertaut = (teks, sudah = new Set()) => potong(teks, sudah).filter(Array.isArray).map(([i, kata]) => [nama(i), kata]);

// Every text a reader meets on a page, by section
function bagian(m) {
  const D = awal(m), R = m.hitung(D), z = m.solusi(R), h = SEJARAH[m.id];
  const baca = m.grafik.map(g => (typeof g.baca === 'function' ? g.baca(D, R) : g.baca));
  const efek = m.efek.flatMap(e => { const t = tebakan(m, e); return [e.ubah, t.q, ...t.opsi, t.hasil, t.kenapa]; });
  return {
    cerita: m.cerita, ide: m.ide, angka: m.angka(D, R).map(a => a[1]).join('. '), grafik: baca.join(' '), efek: efek.join(' '), pseudo: `${m.pseudo ?? ''} ${m.catatan ?? ''}`,
    solusi: [...z.langkah, z.jawab].join(' '), sejarah: h ? [h.mengapa, ...h.lini.map(l => l[2])].join(' ') : '', kuis: (m.kuis ?? []).flatMap(k => [k.q, ...k.opsi.flat()]).join(' '),
  };
}

test('a term is marked once, as a whole word, and the longest name wins', () => {
  const sudah = new Set();
  assert.deepEqual(tertaut('Keragaman antarkecamatan, lalu ragam di dalam rantai.', sudah).filter(t => /ragam/i.test(t[1])), [['Ragam (varians)', 'ragam']]);
  assert.deepEqual(tertaut('Ragam itu lagi.', sudah), []);
  assert.deepEqual(tertaut('Hitung log posterior.'), [['Log posterior', 'log posterior']]);
  assert.deepEqual(tertaut('Prior lognormal.').map(t => t[0]), ['Prior', 'Distribusi lognormal']);
  assert.deepEqual(tertaut('Standar pabrik.'), []);
});

test('marking terms never changes the text itself', () => {
  for (const m of HALAMAN) for (const [k, t] of Object.entries(bagian(m))) {
    const teks = polos(t);
    assert.equal(potong(teks, new Set()).map(p => (Array.isArray(p) ? p[1] : p)).join(''), teks, `${m.id}, ${k}`);
  }
});

test('no technical word on a page is left without a meaning', () => {
  const sulit = [/lognormal/, /Poisson/, /binomial/i, /binomial negatif/i, /data tiruan/i, /predictive check/i, /inverse-gamma/, /\blogit\b/, /log posterior/i, /turunan/i, /gradien/i, /kuantil/i, /\bCDF\b/, /\bragam\b/i, /simpangan/i, /\bsd\b/, /standard error|\bSE\b/i, /kovariat/i, /konjugat/i, /regresi logistik/i, /\b(?:ber)?korelasi/i, /autokorelasi/i, /proposal/i, /divergen/i, /efek acak/i, /\bNUTS\b/, /\bStan\b/, /\bMCMC\b/, /\bESS\b/, /R-hat/, /kepadatan peluang/i, /interval kredibel/i, /Monte Carlo/, /Σ/, /∝/, / ~ /];
  for (const m of HALAMAN) {
    const teks = polos(Object.values(bagian(m)).join(' . ')), arti = tertaut(teks).flat();
    for (const re of sulit) if (re.test(teks)) assert.ok(arti.some(a => re.test(` ${a} `)), `${m.id}: ${re} has no meaning attached`);
  }
});

test('every glossary entry is short, unique and used somewhere', () => {
  const semua = polos(MODUL.flatMap(m => Object.values(bagian(m))).join(' . ')), dipakai = new Set(potong(semua, new Set()).filter(Array.isArray).map(p => p[0]));
  assert.equal(new Set(ISTILAH.map(t => t[0])).size, ISTILAH.length);
  ISTILAH.forEach(([n, arti], i) => {
    assert.ok(arti.split(/\s+/).length <= 32, `${n} is too long`);
    assert.ok(dipakai.has(i), `${n} never appears in a module`);
  });
});

test('each setting has one right guess, worked out from the lab', () => {
  for (const m of HALAMAN) {
    const jawab = m.efek.map(e => tebakan(m, e));
    jawab.forEach((t, i) => {
      assert.ok(Number.isInteger(t.benar) && t.opsi[t.benar], `${m.id} ${i}: no right choice`);
      assert.ok(t.kenapa.length > 40 && !/NaN|undefined|–%/.test(t.q + t.hasil + t.kenapa), `${m.id} ${i}: ${t.q} ${t.hasil} ${t.kenapa}`);
    });
    assert.ok(new Set(jawab.map(t => t.opsi[t.benar])).size > 1, `${m.id}: every guess has the same answer`);
  }
});

test('a symbol at the start of a line keeps its lower case', () => {
  for (const m of HALAMAN) for (const e of m.efek) { const t = tebakan(m, e); assert.ok(!/[Α-Ω]/.test(t.q + t.hasil), `${m.id}: ${t.q} ${t.hasil}`); }
});

test('the surprising settings come out as statistics says they should', () => {
  const pilih = (id, ubah) => { const m = HALAMAN.find(q => q.id === id), t = tebakan(m, m.efek.find(e => e.ubah.startsWith(ubah))); return t.opsi[t.benar]; };
  assert.equal(pilih('bayes', 'Sensitivitas naik'), 'Hampir tetap'); // false positives stay
  assert.equal(pilih('beta', 'Tidak ada kejadian'), 'Turun, tetapi di atas 0%'); // the prior keeps it off zero
  assert.equal(pilih('sampel', 'Sampel 100 kali'), 'Sepersepuluh'); // error shrinks with the square root
  assert.equal(pilih('sampel', 'Ganti pertanyaan'), 'Hampir tetap'); // and does not depend on the question
  assert.equal(pilih('importance', 'Proposal terlalu lebar'), 'Hampir tetap'); // wasteful, still right
  assert.equal(pilih('metropolis', 'Langkah sangat kecil'), 'Naik'); // acceptance, not quality
  assert.equal(pilih('gibbs', 'Galat lebih besar'), 'Hampir tetap'); // correlation comes from x alone
  assert.equal(pilih('hmc', 'Lintasan terlalu panjang'), 'Hampir tetap'); // five times the work for nothing
  assert.equal(pilih('hierarki', 'Sukamaju tercatat 80%'), 'Naik'); // one outlier inflates tau
  assert.equal(pilih('cek', 'Ganti model'), 'Naik'); // clumped patients make busy weeks more likely
  assert.equal(pilih('cek', 'Prior sangat lebar'), 'Hampir tetap'); // absurd, yet twelve weeks of data overrule it
  assert.equal(pilih('cek', 'Prior lain yang wajar'), 'Hampir tetap'); // a stable answer from the wrong model
  assert.equal(pilih('cek', 'Prior yakin tetapi keliru'), 'Turun');
  assert.equal(pilih('semua', 'Laplace'), 'Hampir tetap'); // its error is a wrong shape, not too few draws
  assert.equal(pilih('semua', 'Data bertentangan'), 'Turun'); // draws from the prior rarely land where the posterior is
});

test('fake data expose the Poisson model and clear the clumped one', () => {
  const m = MODUL.find(q => q.id === 'cek'), hasil = set => m.hitung({ ...awal(m), ...set }), poisson = hasil({}), gerombol = hasil({ model: 'nb' });
  assert.ok(poisson.kosong < .05 && poisson.ramai < .05, 'the Poisson model should fail both checks');
  assert.ok(gerombol.kosong > .2 && gerombol.ramai > .2, 'the clumped model should pass both checks');
  assert.ok(gerombol.kurang > 5 * poisson.kurang, 'the failed check should matter for the decision');
  assert.ok(hasil({ s: 10 }).mustahil > .1 && poisson.mustahil === 0, 'only the wide prior should imagine impossible weeks');
  const rendah = hasil({ pusat: .5, s: .1 });
  assert.ok(rendah.kosong > .05 && rendah.ramai < .05, 'one check can pass while the other fails');
});

test('on the shared page every method finds the same posterior', () => {
  for (const y of [5, 9, 12]) for (const seed of [1, 2]) {
    const R = SATU.hitung({ ...awal(SATU), N: 10000, y, seed });
    assert.equal(R.cara.length, 6);
    for (const c of R.cara) assert.ok(Math.abs(c.p - R.exact) <= (c.id === 'laplace' ? .03 : 4 * c.lazim), `${c.id} with y = ${y}: ${c.p} against ${R.exact}`);
  }
});

test('the shared page stays readable at the ends of its sliders', () => {
  const [N, y] = ['N', 'y'].map(k => SATU.kontrol.find(c => c.k === k));
  for (const n of [N.min, N.max]) for (const v of [y.min, y.max]) {
    const S = { ...awal(SATU), N: n, y: v }, R = SATU.hitung(S), teks = [SATU.kata(S, R), ...SATU.angka(S, R).flat(2), ...SATU.grafik.flatMap(g => [typeof g.baca === 'function' ? g.baca(S, R) : g.baca, g.html ? g.html(S, R) : ''])].join(' ');
    assert.ok(!/NaN|undefined|Infinity|∞/.test(teks), `N = ${n}, y = ${v}: ${teks.match(/.{0,60}(NaN|undefined|Infinity|∞).{0,20}/)?.[0]}`);
  }
});

test('a step of Metropolis is never worth more than an independent draw', () => {
  // Estimated from a handful of steps it would jump around, even above N
  for (const N of [10, 20, 50, 1000]) for (const y of [2, 9, 15]) for (const seed of [1, 2, 3]) {
    const R = SATU.hitung({ ...awal(SATU), N, y, seed }), nilai = R.metropolis.ess / N;
    assert.ok(nilai > .1 && nilai < .45, `N = ${N}, y = ${y}, seed = ${seed}: ${nilai}`);
  }
});

test('the start page and the README know every page', () => {
  const jumlah = { 11: 'Sebelas', 12: 'Dua belas', 13: 'Tiga belas' }[MODUL.length], readme = read('README.md');
  assert.ok(read('src/app.js').includes(`<h2>${jumlah} modul`), `the start page should say ${jumlah}`);
  for (const m of HALAMAN) assert.ok(readme.includes(`#${m.id})`), `the README misses ${m.nama}`);
});

test('every module asks three questions, and every choice explains itself', () => {
  for (const m of MODUL) {
    assert.equal(m.kuis.length, 3, m.id);
    for (const k of m.kuis) {
      assert.equal(k.opsi.length, 3, `${m.id}: ${k.q}`);
      assert.ok(k.opsi[k.benar], `${m.id}: ${k.q}`);
      assert.equal(new Set(k.opsi.map(o => o[1])).size, 3, `${m.id}: ${k.q}`);
      for (const [o, sebab] of k.opsi) assert.ok(o && sebab?.length > 25, `${m.id}: ${o}`);
    }
    assert.equal(new Set(m.kuis.map(k => k.benar)).size, 3, `${m.id}: the right answers sit in a predictable place`);
  }
});

test('numbers quoted from R are in the R output', () => {
  for (const m of HALAMAN) {
    const hasil = read(`R/output/${m.r}.txt`).replace(/[^\d.]+/g, ' ').split(' ').filter(Boolean).map(Number);
    for (const l of m.solusi(m.hitung(awal(m))).langkah.map(polos)) for (const [, kalimat] of l.matchAll(/(Pada keluaran R,.*?)(?=\. |\.$|$)/g))
      for (const [t] of kalimat.replace(/interval 95%/g, '').matchAll(/\d[\d.]*(?:,\d+)?%?/g)) {
        const v = parseFloat(t.replace(/\./g, '').replace(',', '.')), d = 10 ** -(t.match(/,(\d+)/)?.[1].length ?? 0) / 2 + 1e-9, mentah = m.kontrol.some(c => c.val === v) || [t.replace(/\./g, '').replace(',', '.'), String(v / 100)].some(q => read(`R/${m.r}.R`).includes(q));
        assert.ok(mentah || hasil.some(h => Math.abs(h - v) <= d || ((t.endsWith('%') || kalimat.includes(' poin')) && Math.abs(100 * h - v) <= d)), `${m.id}: ${t} in "${kalimat}"`);
      }
  }
});

test('no two legend entries of a chart look the same', () => {
  // The heat maps are painted on a canvas, which Node does not have
  const el = { append() {}, remove() {}, getContext: () => ({ createImageData: () => ({ data: new Uint8ClampedArray(4e4 + 1e4) }), putImageData() {} }), toDataURL: () => '' };
  Object.assign(globalThis, { document: { documentElement: el, body: el, createElement: () => ({ ...el }) }, getComputedStyle: () => ({ color: 'rgb(0, 0, 0)', getPropertyValue: () => '' }) });
  for (const m of HALAMAN) for (const set of [{}, ...m.efek.map(e => e.set)]) {
    const S = { ...awal(m), ...set }, R = m.hitung(S);
    for (const g of m.grafik.filter(q => q.spec)) {
      const legenda = new Map([g.spec(S, R)].flat().flatMap(s => s.layers).filter(l => l.name).map(l => [l.name, KEY[l.t](l)]));
      assert.equal(new Set(legenda.values()).size, legenda.size, `${m.id}, ${g.judul}: ${[...legenda.keys()]}`);
    }
  }
});

test('on a phone the title of the x axis stays inside the chart, and stays readable', () => {
  for (const m of HALAMAN) { const S = awal(m), R = m.hitung(S);
    for (const g of m.grafik.filter(q => q.spec)) for (const s of [g.spec(S, R)].flat()) for (const W of [268, 338]) {
      const { x, ukuran } = judulX(s, W), separuh = 7 * s.x.lab.length * ukuran / 14 / 2; // about 7 pixels a letter at size 14
      assert.ok(x - separuh >= -1 && x + separuh <= W + 1, `${m.id}, ${s.x.lab}: from ${x - separuh} to ${x + separuh} of ${W}`);
      assert.ok(ukuran >= 10.5, `${m.id}, ${s.x.lab}: ${ukuran} is too small`);
    }
  }
});

test('each history line and table row points at something that exists', () => {
  for (const m of MODUL) for (const l of SEJARAH[m.id].lini) for (const k of l[3]) assert.ok(REF[k], `${m.id}: ${k}`);
  for (const r of PILIH.tabel) assert.ok(MODUL.some(m => m.id === r[4]), r[0]);
});

test('the page puts the lab right after the idea, and the history near the end', () => {
  const app = read('src/app.js'), urut = ['cerita', 'ide', 'lab', 'efek', 'pseudo', 'r', 'solusi', 'sejarah', 'kuis'].map(k => app.indexOf(`<section id="s-${k}"`));
  assert.ok(urut.every((v, i) => v > (urut[i - 1] ?? 0)), String(urut));
});

test('no page address doubles as the id of an element', () => {
  // The browser would scroll to that element instead of the top of the page
  for (const id of ['mulai', 'pilih', ...HALAMAN.map(m => m.id)]) for (const f of ['src/app.js', 'src/runr.js', 'src/template.html']) assert.ok(!read(f).includes(`id="${id}"`), `${f}: ${id}`);
});

test('underlines are written so that Safari 17 shows them', () => {
  // It drops the text-decoration shorthand as soon as a style or a colour is added, and the pressable words then look like plain text
  for (const [, v] of read('src/style.css').matchAll(/text-decoration:\s*([^;}]+)/g)) assert.ok(!/\s/.test(v.trim()), v);
});

test('the text uses no long dashes', () => {
  for (const f of ['istilah', 'modules', 'history', 'runr', 'app']) assert.ok(!/—|\s–\s(?!\$)/.test(read(`src/${f}.js`).replace(/&nbsp;–&nbsp;/g, '')), f);
});
