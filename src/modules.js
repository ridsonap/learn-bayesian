/* Content of the twelve modules, and of the page where all methods share one question. Every number in the text is computed, never typed twice. */
const w = (c, t) => `<span class="w" style="--c:var(--${c})">${t}</span>`;
const PRIOR = w('prior', 'prior'), LIK = w('data', 'likelihood'), POST = w('post', 'posterior');
const K = KASUS;
const line = (f, lo, hi, n = 241) => seq(lo, hi, n).map(x => [x, f(x)]);
const logSlider = d => ({ log: true, step: 0.01, fmt: v => fmt(v, d) });
const nilaiEss = e => (Number.isFinite(e) ? fmt(e, e < 20 ? 1 : 0) : '–');
const chainMean = v => (v.length ? mean(v) : NaN);

// Guess first: `ukur` lists what can be read off the lab as [name, value, format, "is this about the same?"].
// In `efek`, the first entry of `lihat` is what the reader guesses. The right answer is worked out here, not typed.
const awal = m => Object.fromEntries(m.kontrol.map(c => [c.k, c.val]));
const dekat = d => (a, b) => Math.abs(b - a) <= d, sekitar = r => (a, b) => Math.abs(b / a - 1) <= r;
const besar = t => t.replace(/^[a-z]/, c => c.toUpperCase()); // a capital τ would read as a T
function tebakan(m, e, R0 = m.hitung(awal(m))) {
  const S0 = awal(m), S = { ...S0, ...e.set }, R = m.hitung(S), [nama, nilai, tampil, sama] = m.ukur[e.lihat[0]], a = nilai(R0, S0), b = nilai(R, S);
  return {
    q: e.soal ? e.soal.q(R0) : `${besar(nama)} sekarang ${tampil(a)}. Setelah diubah, nilainya akan:`,
    opsi: e.soal ? e.soal.opsi : ['Naik', 'Turun', 'Hampir tetap'],
    benar: e.soal ? e.soal.benar(R, R0) : sama(a, b) ? 2 : b > a ? 0 : 1,
    hasil: e.lihat.map(k => { const [n, f, t] = m.ukur[k]; return `${besar(n)}: ${t(f(R0, S0))} → <b>${t(f(R, S))}</b>`; }).join('<br>'),
    kenapa: typeof e.kenapa === 'function' ? e.kenapa(R) : e.kenapa,
  };
}
const lewat80 = G => gridPosterior(G, 6, 9, t => (t < .5 ? 0 : 1)).above(.8); // bus case, asked again in its questions

// Exact answers used as the reference line for the samplers
const EX = {
  klinik: gridDensity(lpKlinik, -6, 8, 1401),
  antre: gridDensity(lpAntre, 0.005, 40, 8000),
};
const HAMA = (() => {
  const xs = seq(-3, 5, 101), ys = seq(-6, 30, 101), z = ys.flatMap(b => xs.map(a => Math.exp(lpHama([a, b])))), T = sum(z);
  const gx = seq(-6, 8, 141), gy = seq(-20, 60, 321); let q = 0, ma = 0, mb = 0;
  for (const a of gx) for (const b of gy) { const p = Math.exp(lpHama([a, b])); q += p; ma += p * a; mb += p * b; }
  return { xs, ys, z, T, a: ma / q, b: mb / q, segs: [0.5, 0.95].map(p => contourSegs(z, xs, ys, massLevel(z, p))) };
})();
// Weekly counts: both models are worked out once. Fake weeks are sorted into bins at 1, 3, 10, 30 and so on
const PEKAN = {}, pekan = nb => (PEKAN[nb] ??= countModel(K.pekan, nb)), WARGA = 30000;
const kurang = (nb, pusat, s, stok) => { const M = pekan(nb), p = countWeights(M, pusat, s); return 1 - sum(M.map((r, i) => p[i] * sum(r.pmf.slice(0, stok + 1)))); };
const WADAH = [0, 1, 2, 3, 4, 5].flatMap(d => [10 ** d, 3 * 10 ** d]).map((lo, i, a) => { const hi = a[i + 1] ?? 1e6; return { lo, hi, x0: Math.log10(lo), x1: Math.log10(hi), nama: `${fmt(lo, 0)} sampai ${fmt(hi - 1, 0)}` }; });
WADAH.unshift({ lo: 0, hi: 1, x0: -.95, x1: -.35, nama: '0' }); WADAH.push({ lo: 1e6, hi: Infinity, x0: 6, x1: 6.5, nama: '1 juta atau lebih' });
const sering = p => (p < .001 ? 'hampir tidak pernah' : p > .6 ? 'di sebagian besar pekan' : `sekitar sekali dalam ${fmt(1 / p, 0)} pekan`);
const heat = {};
function hamaImage() {
  const c = getComputedStyle(document.documentElement).getPropertyValue('--post'), probe = Object.assign(document.createElement('i'), { style: 'color:var(--post)' });
  document.body.append(probe); const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); probe.remove();
  const key = rgb.join();
  if (!heat[key]) {
    const n = HAMA.xs.length, cv = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = cv.getContext('2d'), im = x.createImageData(n, n), top = Math.max(...HAMA.z);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = 4 * ((n - 1 - j) * n + i); im.data.set([rgb[0], rgb[1], rgb[2], 150 * HAMA.z[j * n + i] / top], o); }
    x.putImageData(im, 0, 0); heat[key] = cv.toDataURL();
  }
  return heat[key];
}

const acfChart = (draws, nama) => ({
  judul: 'Seberapa mirip sampel dengan sampel sebelumnya', full: false,
  baca: '<b>Sumbu&nbsp;X</b>: jarak antarsampel dalam iterasi (lag). <b>Sumbu&nbsp;Y</b>: korelasinya, dari −1 sampai 1. Makin cepat turun ke nol, makin banyak informasi baru di tiap sampel.',
  spec(S, R) { const p = acf(draws(R), 40).filter(q => Number.isFinite(q[1])); return { h: 250, x: { min: -.7, max: 40.7, lab: 'Lag (iterasi)' }, y: { min: Math.min(-.2, ...p.map(q => q[1])) * 1.2, max: 1.04, lab: 'Autokorelasi' }, layers: [{ t: 'stems', name: nama, p }] }; },
});

const MODUL = [
/* ---------------------------------------------------------------- 1 */
{
  id: 'bayes', grup: 'Dasar', nama: 'Teorema Bayes', r: '01_teorema_bayes', tanya: 'Hasil tes positif. Seberapa mungkin orang itu benar-benar sakit?',
  cerita: `<p>Puskesmas mengadakan skrining penyakit yang diderita <b>2%</b> warga. Tesnya cukup baik: <b>90%</b> orang sakit mendapat hasil positif, dan <b>92%</b> orang sehat mendapat hasil negatif.</p><p>Bu Ratna mendapat hasil positif. Ia bertanya, “Jadi saya 90% pasti sakit?” Petugas perlu menjawab dengan benar, lalu memutuskan apakah tes kedua diperlukan.</p>`,
  ide: `<p>90% adalah peluang <i>positif jika sakit</i>. Bu Ratna menanyakan kebalikannya: peluang <i>sakit jika positif</i>. Teorema Bayes membalik arah itu dengan memperhitungkan seberapa langka penyakitnya.</p><div class="eq">${w('post', 'P(sakit | positif)')} = ${w('data', 'P(positif | sakit)')} × ${w('prior', 'P(sakit)')} ÷ P(positif)</div><p>Di sini ${PRIOR} adalah keyakinan sebelum tes, ${LIK} adalah seberapa cocok hasil tes dengan tiap kemungkinan, dan ${POST} adalah keyakinan sesudahnya. Pembagi P(positif) menghitung <i>semua</i> orang yang positif, termasuk yang sehat.</p>`,
  kontrol: [
    { k: 'prev', label: 'Prevalensi (prior)', ket: 'Bagian warga yang sakit', min: 0.001, max: 0.5, step: 0.001, val: 0.02, fmt: v => pct(v) },
    { k: 'sens', label: 'Sensitivitas', ket: 'Orang sakit yang hasilnya positif', min: 0.5, max: 1, step: 0.005, val: 0.9, fmt: v => pct(v) },
    { k: 'spec', label: 'Spesifisitas', ket: 'Orang sehat yang hasilnya negatif', min: 0.5, max: 1, step: 0.005, val: 0.92, fmt: v => pct(v) },
    { k: 'hasil', label: 'Hasil tes', opsi: [['pos', 'Positif'], ['neg', 'Negatif']], val: 'pos' },
  ],
  hitung(S) {
    const pos = S.hasil === 'pos', post = bayesTest(S.prev, S.sens, S.spec, pos);
    const sick = Math.round(1000 * S.prev), tp = Math.round(sick * S.sens), fp = Math.round((1000 - sick) * (1 - S.spec));
    return { post, pos, sick, tp, fn: sick - tp, fp, tn: 1000 - sick - fp };
  },
  angka: (S, R) => [[pct(R.post), `posterior: peluang sakit setelah tes ${R.pos ? 'positif' : 'negatif'}`], [pct(S.prev), 'prior: peluang sakit sebelum tes'], [R.post > S.prev ? '× ' + fmt(R.post / S.prev, 1) : '÷ ' + fmt(S.prev / R.post, 1), 'perubahan keyakinan karena tes']],
  kata: (S, R) => R.pos
    ? `Dari 1.000 warga, ${R.tp} orang sakit dan ${R.fp} orang sehat sama-sama mendapat hasil positif. ${R.fp > R.tp ? 'Yang positif kebanyakan justru sehat, karena jumlah orang sehat jauh lebih besar.' : 'Yang positif kebanyakan memang sakit.'}`
    : `Dari 1.000 warga, ${R.tn} orang sehat dan ${R.fn} orang sakit mendapat hasil negatif. Hasil negatif ${R.post < 0.01 ? 'hampir menyingkirkan penyakit ini.' : 'menurunkan kemungkinan sakit, tetapi belum menyingkirkannya.'}`,
  grafik: [
    { judul: 'Seribu warga, dikelompokkan menurut kondisi dan hasil tes', full: true, baca: S => 'Satu kotak mewakili satu orang; grafik ini tidak memakai sumbu. ' + (S.hasil === 'pos' ? 'Posterior setelah hasil positif = kotak “sakit, positif” dibagi semua kotak positif, baik yang sakit maupun yang sehat.' : 'Posterior setelah hasil negatif = kotak “sakit, negatif” dibagi semua kotak negatif, baik yang sakit maupun yang sehat.'),
      legend: `<span><svg width="12" height="12"><rect width="12" height="12" style="fill:var(--post)"/></svg>Sakit, positif</span><span><svg width="12" height="12"><rect x="1" y="1" width="10" height="10" style="fill:none;stroke:var(--post);stroke-width:2"/></svg>Sakit, negatif</span><span><svg width="12" height="12"><rect width="12" height="12" style="fill:var(--algo)"/></svg>Sehat, positif (keliru)</span><span><svg width="12" height="12"><rect width="12" height="12" style="fill:var(--grid)"/></svg>Sehat, negatif</span>`,
      html(S, R) {
        const kind = [...Array(R.tp).fill(0), ...Array(R.fn).fill(1), ...Array(R.fp).fill(2), ...Array(Math.max(0, R.tn)).fill(3)], st = ['fill:var(--post)', 'fill:none;stroke:var(--post);stroke-width:2', 'fill:var(--algo)', 'fill:var(--grid)'];
        const path = [0, 1, 2, 3].map(q => `<path d="${kind.map((v, i) => { if (v !== q) return ''; const x = Math.floor(i / 20) * 14, y = (i % 20) * 11, a = q === 1 ? 1 : 0; return `M${x + a} ${y + a}h${10 - 2 * a}v${8 - 2 * a}h${-(10 - 2 * a)}z`; }).join('')}" style="${st[q]}"/>`).join('');
        return `<svg viewBox="0 0 700 220" style="width:100%;display:block;margin:8px 0" role="img" aria-label="${R.tp} sakit positif, ${R.fn} sakit negatif, ${R.fp} sehat positif, ${R.tn} sehat negatif">${path}</svg><p style="font-size:15px">Sakit dan positif <b>${R.tp}</b>, sakit tetapi negatif <b>${R.fn}</b>, sehat tetapi positif <b>${R.fp}</b>, sehat dan negatif <b>${R.tn}</b>.</p>`;
      } },
    { judul: 'Tes yang sama memberi jawaban berbeda untuk prior berbeda', full: true, baca: '<b>Sumbu&nbsp;X</b>: peluang sakit sebelum tes. <b>Sumbu&nbsp;Y</b>: peluang sakit setelah hasil tes diketahui. Jika tes tidak berguna, kurva akan menempel pada garis putus-putus.',
      spec: (S, R) => ({ x: { min: 0, max: 0.5, lab: 'Prior: peluang sakit sebelum tes', ticks: [0, .1, .2, .3, .4, .5].map(v => ({ v, label: pct(v, 0) })) }, y: { max: 1, lab: 'Posterior: peluang sakit', ticks: [0, .25, .5, .75, 1].map(v => ({ v, label: pct(v, 0) })) }, tip: x => [['Prior', pct(x)], ['Posterior', pct(bayesTest(x, S.sens, S.spec, R.pos))]],
        layers: [{ t: 'line', dash: 1, name: 'Tes tanpa informasi', p: [[0, 0], [0.5, 0.5]] }, { t: 'line', c: 'post', sw: 3, name: `Posterior setelah hasil ${R.pos ? 'positif' : 'negatif'}`, p: line(x => bayesTest(x, S.sens, S.spec, R.pos), 0, 0.5) }, { t: 'dots', c: 'post', r: 6, p: [[S.prev, R.post]], label: pct(R.post), at: [S.prev + .004, R.pos ? R.post - .06 : S.prev + .06], right: S.prev < .25 }] }) },
  ],
  ukur: { post: ['peluang sakit setelah tes', R => R.post, v => pct(v), dekat(.03)] },
  efek: [
    { ubah: 'Prevalensi naik ke 20%', set: { prev: 0.2 }, lihat: ['post'], kenapa: 'Tesnya sama, tetapi orang sehat yang bisa keliru positif lebih sedikit. Karena itu tes lebih dapat dipercaya pada kelompok berisiko tinggi.' },
    { ubah: 'Spesifisitas naik ke 99%', set: { spec: 0.99 }, lihat: ['post'], kenapa: 'Positif palsu turun tajam. Untuk penyakit langka, spesifisitas paling menentukan arti hasil positif.' },
    { ubah: 'Sensitivitas naik ke 99%', set: { sens: 0.99 }, lihat: ['post'], kenapa: 'Jumlah positif palsu tetap, padahal merekalah sebagian besar yang positif. Sensitivitas lebih berpengaruh pada arti hasil negatif.' },
    { ubah: 'Hasil tes negatif', set: { hasil: 'neg' }, lihat: ['post'], kenapa: 'Orang sakit jarang mendapat hasil negatif, dan sejak awal penyakitnya memang langka.' },
  ],
  pseudo: `prior        ← {prev}
P(+ | sakit) ← {sens}
P(+ | sehat) ← 1 − {spec}

bukti        ← P(+ | sakit) × prior + P(+ | sehat) × (1 − prior)
posterior    ← P(+ | sakit) × prior / bukti

jika ada tes berikutnya:
    prior ← posterior, lalu ulangi`,
  solusi() {
    const p1 = bayesTest(.02, .9, .92), p2 = bayesTest(p1, .9, .92);
    return { langkah: ['Bayangkan 10.000 warga. Yang sakit 2%, yaitu 200 orang, dan yang sehat 9.800 orang.', 'Dari 200 orang sakit, 90% positif: 180 orang. Dari 9.800 orang sehat, 8% positif: 784 orang.', `Jadi ada 964 orang positif, dan yang benar-benar sakit 180 orang: 180 ÷ 964 = <b>${pct(p1)}</b>.`, `Lakukan tes kedua dengan posterior tadi sebagai prior baru. Jika positif lagi, peluangnya menjadi <b>${pct(p2)}</b>. Hitungan ini menganggap kekeliruan kedua tes saling bebas; bila penyebab kelirunya sama, kenaikannya lebih kecil.`],
      jawab: `Bu Ratna belum pasti sakit. Peluangnya ${pct(p1)}, bukan 90%, sehingga tes kedua layak dilakukan sebelum memulai pengobatan.` };
  },
  kuis: [
    { q: 'Penyakit menjadi makin langka, sedangkan tesnya tetap sama. Apa yang terjadi pada peluang sakit setelah hasil positif?', benar: 0, opsi: [
      ['Turun', 'Prior turun, sehingga porsi positif palsu di antara semua hasil positif membesar. Geser prevalensi ke kiri di lab untuk melihatnya.'],
      ['Tetap, karena tesnya sama', 'Tesnya memang sama, tetapi orang yang dites berbeda. Makin sedikit yang sakit, makin banyak hasil positif yang berasal dari orang sehat.'],
      ['Naik', 'Arahnya terbalik. Penyakit yang lebih langka berarti keyakinan awalnya lebih rendah, dan hasil positif mengangkatnya dari titik yang lebih rendah itu.']] },
    { q: 'Sensitivitas sebuah tes 95%. Kalimat mana yang benar?', benar: 2, opsi: [
      ['Orang yang hasilnya positif berpeluang 95% sakit', 'Ini kebalikannya. Peluang sakit jika positif juga bergantung pada kelangkaan penyakitnya, jadi bisa jauh di bawah 95%.'],
      ['Dari 100 orang yang dites, 95 mendapat hasil yang benar', 'Sensitivitas hanya menghitung orang sakit. Ketepatan untuk orang sehat diukur oleh spesifisitas.'],
      ['Dari 100 orang sakit, sekitar 95 mendapat hasil positif', 'Sensitivitas adalah peluang positif jika sakit. Untuk membalik arahnya, diperlukan teorema Bayes.']] },
    { q: 'Bu Ratna menjalani tes kedua. Prior mana yang dipakai untuk menghitungnya?', benar: 1, opsi: [
      ['2%, prevalensi di masyarakat', 'Angka itu berlaku sebelum ada hasil tes. Memakainya lagi berarti melupakan hasil tes pertama.'],
      [`${pct(bayesTest(.02, .9, .92))}, posterior dari tes pertama`, `Posterior tes pertama menjadi prior tes kedua. Jika hasilnya positif lagi, peluangnya naik ke ${pct(bayesTest(bayesTest(.02, .9, .92), .9, .92))}.`],
      ['50%, supaya netral', 'Prior 50% membuang dua hal yang sudah diketahui: penyakitnya langka, dan tes pertamanya positif.']] },
  ],
},
/* ---------------------------------------------------------------- 2 */
{
  id: 'beta', grup: 'Dasar', nama: 'Prior ke posterior', r: '02_beta_binomial', tanya: 'Bagaimana pengetahuan lama digabung dengan data baru yang sedikit?',
  cerita: `<p>Dinas kesehatan akan memberi bantuan sanitasi ke sebuah desa jika proporsi rumah tangga tanpa sanitasi layak <b>lebih dari 30%</b>. Petugas mengunjungi 20 rumah tangga, dan <b>9</b> di antaranya tidak punya sanitasi layak.</p><p>Desa-desa sekitar biasanya berada di kisaran 20%. Informasi itu setara dengan pernah mengamati sekitar 10 rumah tangga. Seberapa yakin dinas bahwa desa ini melewati batas?</p>`,
  ide: `<p>Proporsi yang dicari disebut θ (teta), nilainya antara 0 dan 1. Pengetahuan lama ditulis sebagai distribusi Beta(a, b). Bacalah a dan b sebagai catatan lama: a kejadian “ya” dan b kejadian “tidak”.</p><div class="eq">${w('post', 'posterior')} ${SEBANDING} ${w('data', 'likelihood')} × ${w('prior', 'prior')}<br>Beta(a, b) + data (y dari n) → Beta(a + y, b + n − y)</div><p>Prior ini disebut <i>konjugat</i>: posteriornya tetap berbentuk Beta, sehingga cukup dijumlahkan. Tanda ${SEBANDING} berarti “sebanding dengan”; tinggi kurva kemudian disesuaikan agar luasnya 1.</p>`,
  kontrol: [
    { k: 'a', label: 'a, “ya” dari catatan lama', ket: 'Bersama b menentukan letak prior', min: 0.5, max: 60, step: 0.5, val: 2, fmt: v => fmt(v, 1) },
    { k: 'b', label: 'b, “tidak” dari catatan lama', ket: 'a + b menentukan kekuatan prior', min: 0.5, max: 100, step: 0.5, val: 8, fmt: v => fmt(v, 1) },
    { k: 'n', label: 'n, rumah tangga dikunjungi', min: 0, max: 200, step: 1, val: 20, fmt: v => fmt(v, 0) },
    { k: 'y', label: 'y, tanpa sanitasi layak', min: 0, max: S => S.n, step: 1, val: 9, fmt: v => fmt(v, 0) },
    { k: 'batas', label: 'Batas keputusan', min: 0.05, max: 0.95, step: 0.01, val: 0.3, fmt: v => pct(v, 0) },
  ],
  hitung(S) { const A = S.a + S.y, B = S.b + S.n - S.y; return { A, B, rata: A / (A + B), lo: betaInv(.025, A, B), hi: betaInv(.975, A, B), lewat: 1 - betaCdf(S.batas, A, B), w: (S.a + S.b) / (S.a + S.b + S.n), p0: S.a / (S.a + S.b), ph: S.n ? S.y / S.n : NaN }; },
  angka: (S, R) => [[pct(R.rata), 'rata-rata posterior'], [`${pct(R.lo, 0)} – ${pct(R.hi, 0)}`, 'interval kredibel 95%'], [pct(R.lewat), `peluang θ di atas ${pct(S.batas, 0)}`], [pct(R.w, 0), 'bobot prior dalam rata-rata']],
  kata: (S, R) => S.n === 0 ? 'Belum ada data, jadi posterior persis sama dengan prior.' : `Rata-rata posterior ${pct(R.rata)} terletak di antara prior (${pct(R.p0)}) dan data (${pct(R.ph)}). ${R.w > 0.5 ? 'Prior masih lebih kuat daripada data karena a + b lebih besar daripada n.' : 'Data lebih menentukan karena n lebih besar daripada a + b.'}`,
  grafik: [
    { judul: 'Tiga kurva dalam satu gambar', full: true, baca: (S) => `<b>Sumbu&nbsp;X</b>: nilai θ yang mungkin. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Peluang dibaca dari <i>luas</i> di bawah kurva, bukan tingginya, sehingga tinggi boleh melebihi 1. Bagian biru yang diarsir adalah P(θ > ${pct(S.batas, 0)}).`,
      spec(S, R) {
        const P = line(x => betaPdf(x, S.a, S.b), .002, .998, 400), L = line(x => betaPdf(x, S.y + 1, S.n - S.y + 1), 0, 1, 401), Q = line(x => betaPdf(x, R.A, R.B), .002, .998, 400);
        return { h: 330, x: { min: 0, max: 1, lab: 'θ, proporsi rumah tangga tanpa sanitasi layak', short: 'θ' }, y: { lab: 'Kepadatan peluang', max: 1.12 * Math.max(...L.map(p => p[1]), ...Q.map(p => p[1]), Math.min(12, ...[Math.max(...P.map(p => p[1]))])) },
          layers: [{ t: 'line', c: 'post', areaOnly: 1, fill: .2, p: line(x => betaPdf(x, R.A, R.B), Math.max(S.batas, .002), .998, 200) }, { t: 'line', c: 'prior', name: 'Prior', p: P }, ...(S.n ? [{ t: 'line', c: 'data', name: 'Likelihood (luas disamakan jadi 1)', p: L }] : []), { t: 'line', c: 'post', sw: 3, name: 'Posterior', p: Q }, { t: 'v', x: S.batas, label: `batas ${pct(S.batas, 0)}` }] };
      } },
    { judul: 'Makin banyak data, makin kecil peran prior', full: true, baca: '<b>Sumbu&nbsp;X</b>: banyaknya rumah tangga yang dikunjungi, dengan persentase data dianggap tetap. <b>Sumbu&nbsp;Y</b>: rata-rata posterior. Kurva bergerak dari garis prior menuju garis data.',
      spec(S, R) {
        const ph = S.n ? R.ph : .45, f = n => (S.a + ph * n) / (S.a + S.b + n);
        return { h: 260, x: { min: 0, max: 200, lab: 'n, banyaknya rumah tangga yang dikunjungi', short: 'n' }, y: { min: 0, max: Math.min(1, Math.max(ph, R.p0) * 1.25 + .05), lab: 'Rata-rata posterior θ' }, layers: [{ t: 'line', c: 'prior', dash: 1, name: 'Rata-rata prior', p: [[0, R.p0], [200, R.p0]] }, { t: 'line', c: 'data', dash: 1, name: 'Proporsi data', p: [[0, ph], [200, ph]] }, { t: 'line', c: 'post', sw: 3, name: 'Rata-rata posterior', p: line(f, 0, 200, 101) }, { t: 'dots', c: 'post', r: 6, p: [[S.n, R.rata]] }] };
      } },
  ],
  ukur: { rata: ['rata-rata posterior', R => R.rata, v => pct(v), dekat(.02)], lebar: ['lebar interval 95%', R => R.hi - R.lo, v => fmt(100 * v, 0) + ' poin', dekat(.02)], bobot: ['bobot prior', R => R.w, v => pct(v, 0)] },
  efek: [
    { ubah: 'Prior 10 kali lebih kuat: a = 20, b = 80', set: { a: 20, b: 80 }, lihat: ['rata', 'bobot'], kenapa: 'Rata-rata prior tetap 20%, tetapi kini setara 100 pengamatan lama. Dua puluh data baru sulit menggesernya.' },
    { ubah: 'Prior datar: a = 1, b = 1', set: { a: 1, b: 1 }, lihat: ['rata', 'bobot'], kenapa: 'Semua nilai θ dianggap sama mungkin, sehingga posterior hampir sama dengan likelihood dan mendekati proporsi data, 45%.' },
    { ubah: 'Data 10 kali lebih banyak: 90 dari 200', set: { n: 200, y: 90 }, lihat: ['lebar', 'bobot'], kenapa: 'Persentasenya tetap 45%, tetapi keyakinan bertambah: interval menyempit dan prior nyaris tidak terasa.' },
    { ubah: 'Tidak ada kejadian: 0 dari 20', set: { y: 0 }, lihat: ['rata'], soal: { q: R0 => `Proporsi data menjadi 0%. Rata-rata posterior, yang sekarang ${pct(R0.rata)}, akan:`, opsi: ['Tepat 0%', 'Turun, tetapi di atas 0%', 'Hampir tetap'], benar: (R, R0) => (R.rata <= 0 ? 0 : R0.rata - R.rata > .02 ? 1 : 2) }, kenapa: 'Catatan lama masih menyumbang 2 “ya”, sehingga posterior tidak menyimpulkan mustahil. Interval klasik p ± 1,96 × SE akan memberi lebar nol.' },
  ],
  pseudo: `a ← {a};  b ← {b}                 # prior, setara a + b pengamatan lama
y ← {y} kejadian dari n ← {n}     # data baru

a_baru ← a + y
b_baru ← b + (n − y)

rata-rata      ← a_baru / (a_baru + b_baru)
interval 95%   ← kuantil Beta(a_baru, b_baru) di 0,025 dan 0,975
P(θ > {batas}) ← 1 − CDF Beta(a_baru, b_baru) di {batas}`,
  solusi(R) {
    return { langkah: ['Tulis pengetahuan lama sebagai Beta(2, 8): rata-ratanya 2 ÷ 10 = 20%, dan bobotnya setara 10 rumah tangga.', 'Tambahkan data. a menjadi 2 + 9 = 11, dan b menjadi 8 + 11 = 19. Posteriornya Beta(11, 19).', `Rata-rata posterior 11 ÷ 30 = <b>${pct(R.rata)}</b>, dengan interval kredibel 95% dari ${pct(R.lo)} sampai ${pct(R.hi)}.`, `Luas posterior di atas 30% adalah <b>${pct(R.lewat)}</b>.`],
      jawab: `Dinas ${pct(R.lewat, 0)} yakin desa ini melewati batas 30%. Apakah itu cukup bergantung pada kerugian jika keliru: bila salah memberi bantuan tidak mahal, jalankan; bila mahal, kunjungi lebih banyak rumah tangga dulu.` };
  },
  kuis: [
    { q: 'Prior Beta(2, 8) dan Beta(20, 80) sama-sama berata-rata 20%. Mana yang lebih kuat menarik posterior ke arah 20%?', benar: 2, opsi: [
      ['Beta(2, 8)', 'Beta(2, 8) hanya setara 10 pengamatan, sehingga data baru mudah menggesernya.'],
      ['Sama kuat', 'Rata-ratanya sama, tetapi kekuatannya berbeda. Bandingkan jumlah a + b keduanya.'],
      ['Beta(20, 80)', 'Kekuatan prior ditentukan oleh a + b. Beta(20, 80) setara 100 pengamatan, sedangkan Beta(2, 8) hanya 10.']] },
    { q: `Interval kredibel 95% untuk θ adalah ${pct(betaInv(.025, 11, 19), 0)} sampai ${pct(betaInv(.975, 11, 19), 0)}. Apa artinya?`, benar: 0, opsi: [
      ['θ berada di rentang itu dengan peluang 95%', 'Interval kredibel memang dibaca langsung seperti ini, asalkan model dan priornya diterima.'],
      ['95% desa lain punya θ di rentang itu', 'Rentang ini tentang satu desa yang disurvei. Sebaran antardesa adalah pertanyaan lain.'],
      ['Jika survei diulang terus, 95% intervalnya memuat θ', 'Itu arti interval kepercayaan klasik. Yang dinilai di sana adalah cara membuat intervalnya, bukan satu interval ini.']] },
    { q: 'Priornya Beta(2, 8), lalu datang data 4 “ya” dari 10. Apa posteriornya?', benar: 1, opsi: [
      ['Beta(4, 6)', 'Itu baru datanya. Catatan lama, 2 “ya” dan 8 “tidak”, belum ikut dijumlahkan.'],
      ['Beta(6, 14)', '2 + 4 = 6 untuk “ya”, dan 8 + 6 = 14 untuk “tidak”.'],
      ['Beta(6, 18)', 'Bagian “ya” sudah tepat. Untuk “tidak”, yang ditambahkan adalah 10 − 4 = 6, sedangkan di sini ditambahkan 10.']] },
  ],
},
/* ---------------------------------------------------------------- 3 */
{
  id: 'grid', grup: 'Menghitung langsung', nama: 'Aproksimasi grid', r: '03_grid', tanya: 'Bagaimana jika prior tidak punya rumus posterior yang rapi?',
  cerita: `<p>Operator bus mengklaim armadanya tepat waktu <b>setidaknya 80%</b>. Anda mencatat 9 perjalanan, dan <b>6</b> di antaranya tepat waktu.</p><p>Dari kontrak, Anda yakin ketepatan bus tidak mungkin di bawah 50%. Prior seperti ini terpotong di 0,5 dan tidak berbentuk Beta, sehingga cara menjumlahkan a dan b tidak berlaku. Seberapa masuk akal klaim operator?</p>`,
  ide: `<p>Posterior selalu bisa dihitung titik demi titik. Buat deretan nilai θ, hitung ${PRIOR} × ${LIK} di tiap titik, lalu bagi dengan jumlahnya supaya totalnya 1.</p><div class="eq">${w('post', 'p(θᵢ)')} = ${w('prior', 'prior(θᵢ)')} × ${w('data', 'likelihood(θᵢ)')} ÷ Σⱼ prior(θⱼ) × likelihood(θⱼ)</div><p>Cara ini menerima prior bentuk apa pun. Harganya, banyaknya hitungan berlipat setiap kali ada parameter tambahan.</p>`,
  kontrol: [
    { k: 'G', label: 'Banyak titik grid', min: 5, max: 200, step: 1, val: 21, fmt: v => fmt(v, 0) },
    { k: 'n', label: 'n, perjalanan dicatat', min: 1, max: 60, step: 1, val: 9, fmt: v => fmt(v, 0) },
    { k: 'y', label: 'y, tepat waktu', min: 0, max: S => S.n, step: 1, val: 6, fmt: v => fmt(v, 0) },
    { k: 'prior', label: 'Bentuk prior', opsi: [['potong', 'Nol di bawah 0,5'], ['datar', 'Datar'], ['segitiga', 'Segitiga']], val: 'potong' },
  ],
  hitung(S) {
    const f = { potong: t => (t < .5 ? 0 : 1), datar: () => 1, segitiga: t => 1 - Math.abs(2 * t - 1) }[S.prior], area = S.prior === 'datar' ? 1 : .5;
    const g = gridPosterior(S.G, S.y, S.n, f), ex = gridDensity(t => Math.log(f(t)) + Math.log(betaPdf(t, S.y + 1, S.n - S.y + 1)), 0, 1, 4001);
    return { g, ex, exact: ex.mean, prior: line(t => f(t) / area, 0, 1, 401), lewat: ex.expect(t => (t > .8 ? 1 : 0)) };
  },
  angka: (S, R) => [[R.g.ok ? pct(R.g.mean) : '–', 'rata-rata posterior dari grid'], [pct(R.exact), 'nilai eksak (4.001 titik)'], [R.g.ok ? fmt(100 * Math.abs(R.g.mean - R.exact), 2) + ' poin' : '–', 'galat karena grid kasar'], [R.g.ok ? pct(R.g.above(.8)) : '–', `P(θ > 80%) dari grid; eksaknya ${pct(R.lewat)}`]],
  kata: (S, R) => !R.g.ok ? 'Tidak ada titik grid dengan peluang di atas nol. Tambah jumlah titik.' : S.G < 12 ? `Jarak antartitik ${fmt(1 / (S.G - 1), 2)}, terlalu lebar untuk mengikuti lekuk kurva. Perhatikan P(θ > 80%), yang paling mudah meleset.` : `Jarak antartitik ${fmt(1 / (S.G - 1), 3)}. Batang mengikuti kurva eksak, dan galatnya mengecil jika titik ditambah.`,
  grafik: [
    { judul: 'Posterior sebagai deretan titik', full: true, baca: '<b>Sumbu&nbsp;X</b>: nilai θ yang mungkin. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Tinggi tiap titik adalah peluangnya dibagi jarak antartitik, supaya bisa dibandingkan dengan kurva eksak.',
      spec: (S, R) => ({ h: 330, x: { min: -.015, max: 1.015, lab: 'θ, peluang bus tepat waktu', short: 'θ', ticks: [0, .2, .4, .6, .8, 1].map(v => ({ v, label: fmt(v, 1) })) }, y: { lab: 'Kepadatan peluang' }, layers: [{ t: 'line', c: 'prior', name: 'Prior', p: R.prior }, { t: 'line', c: 'post', sw: 3, name: 'Posterior eksak', p: R.ex.points.filter((_, i) => i % 10 === 0) }, { t: 'stems', name: 'Hasil grid', p: R.g.x.map((x, i) => [x, R.g.p[i] * (S.G - 1)]) }, { t: 'v', x: .8, label: 'klaim 80%' }] }) },
    { judul: 'Mengapa grid tidak dipakai untuk model besar', full: true, baca: '<b>Sumbu&nbsp;X</b>: banyaknya parameter dalam model. <b>Sumbu&nbsp;Y</b>: banyaknya titik yang harus dihitung, dalam skala logaritma (tiap garis naik 1.000 kali lipat).',
      spec(S) {
        const p = [1, 2, 3, 4, 5, 6].map(k => [k, k * Math.log10(S.G)]);
        return { h: 260, x: { min: .7, max: 6.3, lab: 'Banyak parameter', ticks: p.map(([v]) => ({ v, label: v })) }, y: { min: 0, max: 14.5, lab: 'Titik yang dihitung', wide: 84, ticks: [[0, '1'], [3, 'ribu'], [6, 'juta'], [9, 'miliar'], [12, 'triliun']].map(([v, label]) => ({ v, label })) }, tip: x => { const k = clamp(Math.round(x), 1, 6); return [['Parameter', k], ['Titik', fmt(S.G ** k, 0)]]; }, table: () => ({ head: ['Banyak parameter', 'Titik yang dihitung'], rows: p.map(([k]) => [k, fmt(S.G ** k, 0)]) }), layers: [{ t: 'line', p }, { t: 'dots', p, r: 5, label: `${S.G} titik per parameter` }] };
      } },
  ],
  ukur: { rata: ['rata-rata posterior', R => R.g.mean, v => pct(v), dekat(.02)], lewat: ['P(θ > 80%) dari grid', R => R.g.above(.8), v => pct(v), dekat(.01)] },
  efek: [
    { ubah: 'Titik grid hanya 5', set: { G: 5 }, lihat: ['lewat'], kenapa: 'Tidak ada titik di antara 0,75 dan 1, sehingga peluang di atas 80% terhitung nol. Kesimpulannya salah karena alat hitungnya, padahal datanya sama.' },
    { ubah: 'Titik grid 200', set: { G: 200 }, lihat: ['lewat'], kenapa: R => `Hasilnya mendekati nilai eksak, ${pct(R.lewat)}. Untuk satu parameter, biaya 200 titik tetap sepele.` },
    { ubah: 'Prior datar', set: { prior: 'datar' }, lihat: ['rata'], kenapa: 'Nilai di bawah 50% kini diperbolehkan, sehingga rata-rata tertarik ke bawah.' },
    { ubah: 'Data 40 dari 60', set: { n: 60, y: 40 }, lihat: ['rata', 'lewat'], kenapa: R => `Persentasenya sama, jadi pusatnya hampir tidak bergeser. Yang berubah adalah lebarnya: posterior menyempit, dan grid yang tadinya cukup kini hanya punya beberapa titik di daerah penting. P(θ > 80%) eksaknya ${pct(R.lewat)}.` },
  ],
  pseudo: `titik ← {G} nilai θ berjarak sama dari 0 sampai 1

untuk setiap θ di titik:
    w[θ] ← prior(θ) × θ^{y} × (1 − θ)^({n} − {y})

p ← w / jumlah(w)                  # supaya totalnya 1

rata-rata  ← jumlah(θ × p)
P(θ > 0,8) ← jumlah(p untuk θ > 0,8)`,
  solusi(R) {
    return { langkah: ['Buat titik θ dari 0 sampai 1. Beri prior 0 untuk θ di bawah 0,5 dan 1 untuk sisanya.', 'Di tiap titik, kalikan prior dengan likelihood binomial θ⁶ × (1 − θ)³.', 'Bagi semua hasil dengan jumlahnya. Kini tiap titik punya peluang, dan totalnya 1.', `Dengan 21 titik, rata-ratanya ${pct(R.g.mean)}. Dengan grid sangat rapat, ${pct(R.exact)}. Jumlahkan peluang titik di atas 0,8: eksaknya <b>${pct(R.lewat)}</b>.`],
      jawab: `Klaim “setidaknya 80%” hanya punya peluang sekitar ${pct(R.lewat, 0)}. Klaim itu lemah, tetapi 9 perjalanan belum cukup untuk menolaknya mentah-mentah.` };
  },
  kuis: [
    { q: 'Model punya 6 parameter dan Anda memakai 100 titik per parameter. Berapa titik yang harus dihitung?', benar: 2, opsi: [
      ['600', 'Itu kalau tiap parameter dihitung sendiri-sendiri. Grid memuat semua kombinasi, jadi 100 dikalikan enam kali.'],
      ['1 juta', '1 juta adalah 100 pangkat 3, yaitu untuk 3 parameter.'],
      ['1 triliun', '100 pangkat 6 = 10¹², yaitu satu triliun. Karena itu model berparameter banyak memakai cara lain, misalnya MCMC.']] },
    { q: 'Mengapa hasil prior × likelihood di semua titik dibagi dengan jumlahnya?', benar: 0, opsi: [
      ['Supaya semua peluang berjumlah 1', 'Hasil kalinya baru menunjukkan perbandingan antartitik. Setelah dibagi jumlahnya, angka-angka itu menjadi peluang.'],
      ['Supaya puncaknya berada di nilai yang benar', 'Letak puncak tidak berubah, karena semua titik dibagi dengan angka yang sama.'],
      ['Supaya pengaruh prior hilang', 'Prior tetap ikut menentukan bentuknya. Pembagian ini hanya mengubah skala.']] },
    { q: `Dengan 5 titik, P(θ > 80%) terhitung ${pct(lewat80(5), 0)}, padahal eksaknya ${pct(lewat80(10001))}. Apa sebabnya?`, benar: 1, opsi: [
      ['Datanya hanya 9 perjalanan', `Data yang sama memberi ${pct(lewat80(200))} jika titiknya 200. Jadi yang kurang adalah titiknya.`],
      ['Tidak ada titik di antara 75% dan 100%', 'Satu-satunya titik di atas 80% adalah 100%, dan di sana likelihood nol karena ada bus yang terlambat.'],
      ['Priornya nol di bawah 50%', 'Prior itu hanya menghapus nilai di bawah 50%, sedangkan yang ditanyakan adalah daerah di atas 80%.']] },
  ],
},
/* ---------------------------------------------------------------- 4 */
{
  id: 'sampel', grup: 'Menghitung langsung', nama: 'Dari rumus ke sampel', r: '03b_sampel', tanya: 'Bagaimana angka acak bisa menjawab pertanyaan yang tidak punya rumus?',
  cerita: `<p>Dana sanitasi ternyata hanya cukup untuk <b>satu desa</b> dulu. Di desa pertama, 9 dari 20 rumah tangga tidak punya sanitasi layak. Di desa kedua, 12 dari 40. Untuk keduanya, dinas memakai prior yang sama: Beta(2, 8).</p><p>Pertanyaan tentang satu desa sudah terjawab di modul <a href="#beta">Prior ke posterior</a> dengan satu fungsi R, <code>pbeta()</code>. Sekarang pertanyaannya lain: <b>seberapa yakin dinas bahwa desa pertama lebih parah daripada desa kedua?</b> R tidak punya fungsi bawaan untuk itu.</p>`,
  ide: `<p>Sebuah distribusi bisa diwakili oleh banyak angka acak yang diambil darinya. Angka-angka itu disebut <i>sampel</i>. Nilai yang lebih mungkin lebih sering terambil, sehingga peluang suatu kejadian kira-kira sama dengan <b>bagian sampel yang memenuhinya</b>.</p><div class="eq">P(θ > 30%) ≈ banyaknya sampel di atas 30% ÷ N<br>P(θ₁ > θ₂) ≈ banyaknya pasangan dengan θ₁ > θ₂ ÷ N</div><p>Pertanyaan yang lebih rumit tidak membuat caranya lebih sulit. Ambil sampel, lalu hitung berapa kali jawabannya “ya”. Cara ini bernama <i>Monte Carlo</i>. Harganya adalah galat acak, yang besarnya sekitar √(p × (1 − p) ÷ N). Karena N ada di dalam akar, galat sepersepuluh memerlukan sampel 100 kali lipat.</p>`,
  kontrol: [
    { k: 'tanya', label: 'Pertanyaan', opsi: [['batas', 'Satu desa'], ['dua', 'Dua desa']], val: 'batas' },
    { k: 'N', label: 'N, banyak sampel', min: 10, max: 10000, val: 100, ...logSlider(0) },
    { k: 'batas', label: 'Batas untuk satu desa', min: 0.05, max: 0.95, step: 0.01, val: 0.3, fmt: v => pct(v, 0), mati: S => S.tanya === 'dua' },
    { k: 'y2', label: 'Desa kedua, tanpa sanitasi layak', ket: 'Dari 40 rumah tangga', min: 0, max: 40, step: 1, val: 12, fmt: v => fmt(v, 0), mati: S => S.tanya === 'batas' },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) {
    const N = Math.round(S.N), dua = S.tanya === 'dua', c = 2 + S.y2, d = 48 - S.y2;
    const t1 = betaDraws(N, 11, 19, rng(S.seed)), t2 = betaDraws(N, c, d, rng(S.seed + 7e6)), ya = t1.map((t, i) => t > (dua ? t2[i] : S.batas));
    const exact = dua ? betaBeats(11, 19, c, d) : 1 - betaCdf(S.batas, 11, 19); let k = 0;
    const jalan = ya.map((v, i) => [i + 1, (k += v) / (i + 1)]);
    return { N, dua, c, t1, t2, ya, k, jalan, est: k / N, exact, se: Math.sqrt(exact * (1 - exact) / N) };
  },
  angka: (S, R) => [[pct(R.est), R.dua ? 'pasangan sampel dengan θ₁ > θ₂' : `sampel di atas ${pct(S.batas, 0)}`], [pct(R.exact), 'nilai eksak'], [fmt(100 * Math.abs(R.est - R.exact), 1) + ' poin', 'selisih keduanya'], [fmt(100 * R.se, 1) + ' poin', `galat baku untuk ${fmt(R.N, 0)} sampel`]],
  kata: (S, R) => `Dari ${fmt(R.N, 0)} ${R.dua ? 'pasang sampel' : 'sampel'}, ${fmt(R.k, 0)} ${R.dua ? 'menunjukkan desa pertama lebih parah' : `berada di atas ${pct(S.batas, 0)}`}: ${fmt(R.k, 0)}&nbsp;÷&nbsp;${fmt(R.N, 0)} = ${pct(R.est)}. ${Math.abs(R.est - R.exact) > 2 * R.se ? 'Kali ini melesetnya lebih jauh daripada biasanya. Itu bisa terjadi sesekali.' : `Tekan “Acak ulang” beberapa kali: perkiraannya biasanya tetap dalam jarak ${fmt(200 * R.se, 1)} poin dari nilai eksak.`}`,
  grafik: [
    { judul: 'Sampel, dan bagian yang menjawab “ya”', full: true, baca: (S, R) => R.dua
      ? `<b>Sumbu&nbsp;X</b>: θ₁, proporsi di desa pertama. <b>Sumbu&nbsp;Y</b>: θ₂, proporsi di desa kedua. Satu titik mewakili satu pasang sampel. Di bawah garis miring, desa pertama lebih parah.${R.N > 2000 ? ' Yang digambar hanya 2.000 pasang pertama.' : ''}`
      : '<b>Sumbu&nbsp;X</b>: θ₁, proporsi rumah tangga tanpa sanitasi layak di desa pertama. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Batang yang lebih gelap adalah sampel di atas batas. Makin banyak sampel, makin rapat batangnya mengikuti kurva.',
      spec(S, R) {
        const table = () => ({ head: ['Sampel ke-', 'θ₁', ...(R.dua ? ['θ₂', 'θ₁ > θ₂'] : [`Di atas ${pct(S.batas, 0)}`])], rows: R.t1.slice(0, 20).map((t, i) => [i + 1, pct(t), ...(R.dua ? [pct(R.t2[i])] : []), R.ya[i] ? 'ya' : 'tidak']) });
        if (R.dua) {
          const hi = Math.min(1, Math.max(.7, R.c / 50 + .25)), p = R.t1.slice(0, 2000).map((t, i) => [t, R.t2[i]]), r = R.N > 500 ? 1.8 : 3;
          return { h: 380, table, x: { min: 0, max: hi, lab: 'θ₁, proporsi di desa pertama', short: 'θ₁' }, y: { min: 0, max: hi, lab: 'θ₂, proporsi di desa kedua' }, tip: (x, y) => [['θ₁', pct(x)], ['θ₂', pct(y)], ['Lebih parah', x > y ? 'desa pertama' : 'desa kedua']],
            layers: [{ t: 'dots', c: 'muted', ring: false, r, o: .45, name: 'Desa kedua lebih parah', p: p.filter((_, i) => !R.ya[i]) }, { t: 'dots', ring: false, r, o: .8, name: 'Desa pertama lebih parah', p: p.filter((_, i) => R.ya[i]) }, { t: 'line', dash: 1, p: [[0, 0], [hi, hi]], label: 'θ₁ = θ₂', at: [.93 * hi, .93 * hi] }] };
        }
        const h = R.N < 50 ? .05 : R.N < 500 ? .04 : .02, lo = S.batas - h * Math.ceil(S.batas / h), n = Math.ceil((1 - lo) / h), b = histogram(R.t1, lo, lo + n * h, n), kurva = line(x => betaPdf(x, 11, 19), 0, 1);
        return { h: 330, table, x: { min: 0, max: 1, lab: 'θ₁, proporsi tanpa sanitasi layak di desa pertama', short: 'θ₁' }, y: { lab: 'Kepadatan peluang', max: 1.35 * Math.max(...kurva.map(q => q[1])) },
          layers: [{ t: 'bars', name: 'Sampel di bawah batas', o: .22, b: b.filter(q => q[0] < S.batas - 1e-9) }, { t: 'bars', name: 'Sampel di atas batas', o: .6, b: b.filter(q => q[0] >= S.batas - 1e-9) }, { t: 'line', c: 'post', sw: 3, name: 'Posterior eksak', p: kurva }, { t: 'v', x: S.batas, label: `batas ${pct(S.batas, 0)}` }] };
      } },
    { judul: 'Perkiraan dari sampel pertama sampai ke-N', full: true, baca: '<b>Sumbu&nbsp;X</b>: banyaknya sampel yang sudah dipakai; tiap angka 10 kali lipat angka sebelumnya. <b>Sumbu&nbsp;Y</b>: perkiraan peluang sampai saat itu. Sekitar 95% perkiraan jatuh di antara dua garis putus-putus, yang menyempit perlahan.',
      spec(S, R) {
        const e = n => 1.96 * Math.sqrt(R.exact * (1 - R.exact) / n), min = Math.max(0, R.exact - .35), max = Math.min(1, R.exact + .35), tepi = t => line(x => clamp(R.exact + t * e(10 ** x), 0, 1), .5, 4);
        const p = R.jalan.filter(([n], i) => n <= 300 || i % 20 === 0 || n === R.N).map(([n, v]) => [Math.log10(n), v]);
        return { h: 270, x: { min: 0, max: 4, lab: 'Banyak sampel yang sudah dipakai', ticks: [0, 1, 2, 3, 4].map(v => ({ v, label: fmt(10 ** v, 0) })) }, y: { min, max, lab: 'Perkiraan peluang', ticks: seq(0, 1, 11).filter(v => v >= min - 1e-9 && v <= max + 1e-9).map(v => ({ v, label: pct(v, 0) })) },
          tip: x => { const n = clamp(Math.round(10 ** x), 1, R.N); return [['Sampel', fmt(n, 0)], ['Perkiraan', pct(R.jalan[n - 1][1])], ['Eksak', pct(R.exact)]]; },
          table: () => ({ head: ['Banyak sampel', 'Perkiraan', 'Galat baku (poin)'], rows: [...[10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(n => n < R.N), R.N].map(n => [fmt(n, 0), pct(R.jalan[n - 1][1]), fmt(100 * e(n) / 1.96, 1)]) }),
          layers: [{ t: 'line', dash: 1, sw: 1.5, o: .6, name: 'Kisaran 95% perkiraan', p: tepi(1) }, { t: 'line', dash: 1, sw: 1.5, o: .6, p: tepi(-1) }, { t: 'line', name: 'Perkiraan', p }, { t: 'line', c: 'post', sw: 2.5, name: 'Nilai eksak', p: [[0, R.exact], [4, R.exact]] }, { t: 'dots', r: 5, p: [p.at(-1)] }] };
      } },
  ],
  ukur: { galat: ['galat baku', R => R.se, v => fmt(100 * v, 1) + ' poin', sekitar(.2)], p: ['peluang θ₁ di atas batas', R => R.exact, v => pct(v), dekat(.02)] },
  efek: [
    { ubah: 'Sampel hanya 10', set: { N: 10 }, lihat: ['galat'], kenapa: 'Dengan 10 sampel, satu sampel saja sudah menggeser perkiraan 10 poin. Jawabannya hanya kasar.' },
    { ubah: 'Sampel 100 kali lipat: 10.000', set: { N: 10000 }, lihat: ['galat'], soal: { q: R0 => `Galat baku sekarang ${fmt(100 * R0.se, 1)} poin. Setelah diubah, galatnya menjadi kira-kira:`, opsi: ['Seperseratus', 'Sepersepuluh', 'Separuh'], benar: (R, R0) => [.01, .1, .5].reduce((a, v, i, z) => (Math.abs(R.se / R0.se - v) < Math.abs(R.se / R0.se - z[a]) ? i : a), 0) }, kenapa: 'Galat mengecil menurut akar dari N, dan akar dari 100 adalah 10. Karena itu tambahan ketelitian makin lama makin mahal.' },
    { ubah: 'Batas dinaikkan ke 40%', set: { batas: 0.4 }, lihat: ['p'], kenapa: 'Sampelnya sama persis, hanya garis batasnya yang bergeser. Lebih sedikit sampel yang melewatinya.' },
    { ubah: 'Ganti pertanyaan: bandingkan dua desa', set: { tanya: 'dua' }, lihat: ['galat'], kenapa: 'Caranya tetap menghitung berapa kali jawabannya “ya”. Galatnya hanya bergantung pada N dan peluangnya, bukan pada rumitnya pertanyaan.' },
  ],
  pseudo: `N  ← {N}
θ₁ ← N angka acak dari Beta(2 + 9, 8 + 11)       # desa pertama
θ₂ ← N angka acak dari Beta(2 + {y2}, 8 + 40 − {y2})  # desa kedua

P(θ₁ > {batas}) ≈ banyaknya θ₁ yang di atas {batas} / N
P(θ₁ > θ₂)  ≈ banyaknya pasangan dengan θ₁ > θ₂ / N

galat baku ← akar( p × (1 − p) / N )            # p = peluang di atas`,
  catatan: 'Cara ini memerlukan fungsi yang langsung mengambil sampel dari posteriornya, seperti <code>rbeta()</code>. Importance sampling dan MCMC di modul-modul berikutnya dipakai ketika fungsi seperti itu tidak ada.',
  solusi() {
    const p = 1 - betaCdf(.3, 11, 19), q = betaBeats(11, 19, 14, 36);
    return { langkah: [`Hitung kedua posterior. Desa pertama Beta(11, 19) dengan rata-rata ${pct(11 / 30)}, desa kedua Beta(14, 36) dengan rata-rata ${pct(14 / 50)}.`, `Uji caranya pada pertanyaan yang jawabannya sudah diketahui: P(θ₁ > 30%) = ${pct(p)} menurut <code>pbeta()</code>. Pada keluaran R, 10 sampel memberi 80%, 100 sampel memberi 87%, dan 10.000 sampel memberi 77,2%. Yang 100 kebetulan lebih meleset daripada yang 10. Galat baku menunjukkan besar meleset yang lazim, dan sesekali hasilnya lebih jauh dari itu.`, `Ambil 10.000 pasang sampel, satu angka dari tiap desa, lalu hitung berapa kali desa pertama lebih besar. Pada keluaran R, bagiannya 78,8%. Hitungan eksaknya <b>${pct(q)}</b>.`, 'Pasangan yang sama menjawab pertanyaan lain. Kurangkan θ₂ dari θ₁ di tiap pasangan. Pada keluaran R, selisihnya rata-rata 8,7 poin, dengan interval 95% dari −12 sampai 30 poin.'],
      jawab: `Dinas ${pct(q, 0)} yakin desa pertama lebih parah. Jika harus memilih sekarang, pilih desa pertama. Peluang kelirunya masih sekitar 1 dari ${fmt(1 / (1 - q), 0)}, jadi bila sempat, tambah kunjungan di sana, karena sampelnya baru 20.` };
  },
  kuis: [
    { q: 'Dari 1.000 sampel posterior, 230 bernilai di bawah 30%. Berapa perkiraan P(θ > 30%)?', benar: 2, opsi: [
      ['23%', 'Itu bagian yang di bawah 30%. Yang ditanyakan adalah bagian di atasnya.'],
      ['30%', '30% adalah batasnya. Peluangnya dibaca dari banyaknya sampel yang melewati batas itu.'],
      ['77%', 'Yang di atas 30% ada 770 dari 1.000 sampel, jadi perkiraannya 77%.']] },
    { q: 'Dengan 100 sampel, galat baku perkiraannya 4 poin. Berapa sampel yang diperlukan supaya menjadi 1 poin?', benar: 1, opsi: [
      ['400', 'Sampel 4 kali lipat hanya membagi dua galatnya menjadi 2 poin, karena galat mengecil menurut akar dari N.'],
      ['1.600', 'Galatnya harus menjadi seperempat, sehingga sampelnya perlu 4² = 16 kali lipat.'],
      ['10.000', 'Sampel 100 kali lipat membuat galatnya sepersepuluh, yaitu 0,4 poin. Itu lebih teliti daripada yang diminta.']] },
    { q: 'Anda menambah sampel acak dari 100 menjadi 10.000. Apa yang mengecil?', benar: 0, opsi: [
      ['Galat hitungan komputer', 'Posteriornya tetap, karena datanya tetap 20 rumah tangga. Yang bertambah teliti hanya cara membacanya.'],
      ['Ketidakpastian tentang θ', 'Ketidakpastian tentang θ berasal dari sedikitnya rumah tangga yang dikunjungi. Angka acak dari komputer tidak menguranginya.'],
      ['Pengaruh prior', 'Pengaruh prior mengecil jika data surveinya bertambah. Sampel acak tidak membawa informasi baru tentang desa.']] },
  ],
},
/* ---------------------------------------------------------------- 5 */
{
  id: 'importance', grup: 'Menghitung langsung', nama: 'Importance sampling', r: '04_importance_sampling', tanya: 'Bisakah sampel dari distribusi yang salah dipakai untuk menjawab pertanyaan yang benar?',
  cerita: `<p>Sebuah klinik mencoba terapi baru pada 12 pasien, dan <b>9</b> sembuh. Dokter senior bersikap skeptis: menurutnya peluang sembuh sekitar 50%, dan nilai ekstrem jarang terjadi. Sikap itu ditulis sebagai prior normal pada skala logit.</p><p>Tidak ada fungsi R siap pakai untuk mengambil sampel dari posterior ini. Mengambil sampel dari distribusi normal biasa mudah. Berapa peluang sembuh terapi ini?</p>`,
  ide: `<p>Ambil sampel dari distribusi mudah q (disebut <i>proposal</i>), lalu beri bobot pada tiap sampel. Sampel yang terlalu jarang diambil dibanding ${POST} mendapat bobot besar, dan sebaliknya.</p><div class="eq">bobotᵢ ${SEBANDING} ${w('post', 'posterior(ηᵢ)')} ÷ q(ηᵢ)<br>ukuran sampel efektif (ESS) = 1 ÷ Σ bobotᵢ²</div><p>η (eta) adalah logit dari θ: η = log(θ ÷ (1 − θ)). η = 0 berarti peluang 50%, η = 1 berarti 73%, η = 2 berarti 88%.</p>`,
  kontrol: [
    { k: 'm', label: 'Pusat proposal', ket: 'Di mana sampel diambil', min: -4, max: 5, step: 0.1, val: 0.7, fmt: v => fmt(v, 1) },
    { k: 's', label: 'Lebar proposal (sd)', ket: 'Seberapa menyebar sampelnya', min: 0.1, max: 6, val: 0.8, ...logSlider(2) },
    { k: 'N', label: 'Banyak sampel', min: 50, max: 4000, step: 50, val: 1000, fmt: v => fmt(v, 0) },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) {
    const r = importanceSampling(lpKlinik, S.m, S.s, S.N, rng(S.seed)), h = .2, b = Array.from({ length: 50 }, (_, i) => [-4 + i * h, -4 + (i + 1) * h, 0]);
    r.x.forEach((x, i) => { const k = Math.floor((x + 4) / h); if (k >= 0 && k < 50) b[k][2] += r.p[i] / h; });
    return { ...r, est: r.expect(plogis), exact: EX.klinik.expect(plogis), b };
  },
  angka: (S, R) => [[pct(R.est), 'estimasi peluang sembuh'], [pct(R.exact), 'nilai eksak'], [`${nilaiEss(R.ess)}`, `ESS dari ${fmt(S.N, 0)} sampel`, R.ess > 0.3 * S.N ? ['ok', 'Efisien'] : R.ess > 100 ? null : ['no', 'Terlalu sedikit']], [pct(R.max), 'bobot satu sampel terbesar']],
  kata: (S, R) => R.max > .1 ? `Satu sampel memegang ${pct(R.max, 0)} dari seluruh bobot. Estimasi praktis ditentukan oleh segelintir titik, jadi jangan dipercaya.` : S.s < .35 ? 'Proposal lebih sempit daripada posterior. Ekornya jarang terambil, sehingga ESS dan estimasi berubah jauh setiap kali diacak ulang.' : R.ess / S.N < .3 ? `Banyak sampel jatuh di daerah yang hampir mustahil dan mendapat bobot nyaris nol. Dari ${fmt(S.N, 0)} sampel, yang berguna setara ${nilaiEss(R.ess)}.` : 'Proposal menutupi posterior dan sedikit lebih lebar. Bobot sampel hampir merata, dan ini kondisi yang dicari.',
  grafik: [
    { judul: 'Proposal, posterior, dan sampel yang sudah dibobot', full: true, baca: '<b>Sumbu&nbsp;X</b>: η, yaitu logit peluang sembuh. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Batang abu-abu harus mengikuti kurva biru jika pembobotan berhasil.',
      spec: (S, R) => ({ h: 330, x: { min: -4, max: 6, lab: 'η, logit peluang sembuh', short: 'η' }, y: { lab: 'Kepadatan peluang', max: 1.1 * Math.min(2.4, Math.max(.75, normPdf(0, 0, S.s), ...R.b.map(b => b[2]))) }, tip: x => [['η', fmt(x)], ['Peluang sembuh', pct(plogis(x))], ['Posterior', fmt(at(EX.klinik.points, x))], ['Proposal', fmt(normPdf(x, S.m, S.s))]], layers: [{ t: 'bars', name: 'Sampel berbobot', b: R.b }, { t: 'line', dash: 1, name: 'Proposal q', p: line(x => normPdf(x, S.m, S.s), -4, 6, 401) }, { t: 'line', c: 'post', sw: 3, name: 'Posterior eksak', p: EX.klinik.points.filter((p, i) => i % 5 === 0 && p[0] >= -4 && p[0] <= 6) }] }) },
    { judul: 'Bobot tiap sampel', full: true, baca: '<b>Sumbu&nbsp;X</b>: posisi sampel (η). <b>Sumbu&nbsp;Y</b>: bobot relatif, dengan 1 berarti bobot rata-rata. Titik yang jauh di atas yang lain menandakan masalah.',
      spec(S, R) { const p = R.x.map((x, i) => [x, R.p[i] * S.N]), top = Math.max(...p.map(d => d[1])); return { h: 250, x: { min: -4, max: 6, lab: 'η, posisi sampel', short: 'η' }, y: { lab: 'Bobot (1 = rata-rata)', max: top * 1.12 }, layers: [{ t: 'h', y: 1 }, { t: 'dots', ring: false, r: 2.5, o: .5, name: 'Sampel', p }] }; } },
  ],
  ukur: { est: ['estimasi peluang sembuh', R => R.est, v => pct(v), dekat(.02)], ess: ['ESS', R => R.ess, nilaiEss, sekitar(.2)], maks: ['bobot satu sampel terbesar', R => R.max, v => pct(v, v < .01 ? 2 : 1), dekat(.01)] },
  efek: [
    { ubah: 'Proposal terlalu lebar: sd = 4', set: { s: 4 }, lihat: ['est', 'ess'], kenapa: 'Banyak sampel terbuang di daerah berpeluang rendah, sehingga ESS turun. Estimasinya tetap benar, hanya boros.' },
    { ubah: 'Proposal salah tempat: pusat −2, sd 0,6', set: { m: -2, s: 0.6 }, lihat: ['est', 'ess'], kenapa: 'Hampir tidak ada sampel di puncak posterior. Beberapa titik terluar menanggung seluruh bobot, dan estimasinya meleset.' },
    { ubah: 'Proposal terlalu sempit: sd = 0,2', set: { s: 0.2 }, lihat: ['maks', 'ess'], kenapa: 'Ekor posterior jarang terambil, dan begitu terambil bobotnya melonjak. ESS ikut tidak stabil: di lab, tekan “Acak ulang” dan lihat nilainya berubah jauh. Karena itu proposal sebaiknya lebih lebar daripada target.' },
    { ubah: 'Sampel hanya 50', set: { N: 50 }, lihat: ['ess'], kenapa: 'Bobotnya sehat, tetapi informasinya sedikit dan galat acaknya besar. Tekan “Acak ulang” di lab dan lihat estimasinya berpindah.' },
  ],
  pseudo: `ulangi untuk i = 1 sampai {N}:
    η[i]     ← sampel acak dari Normal({m}, {s})
    log_w[i] ← log posterior(η[i]) − log q(η[i])

w ← exp(log_w − maks(log_w))       # mencegah angka terlalu kecil
w ← w / jumlah(w)

estimasi ← jumlah(w × logit⁻¹(η))
ESS      ← 1 / jumlah(w²)`,
  solusi(R) {
    return { langkah: ['Tulis log posterior: log binomial(9 dari 12) ditambah log Normal(0, 1) untuk η. Konstanta boleh diabaikan karena bobot dinormalkan.', 'Pilih proposal Normal(0,7; 0,8). Pusatnya dekat puncak posterior dan sedikit lebih lebar.', `Hitung bobot, lalu rata-ratakan peluang sembuh dengan bobot itu. Hasilnya mendekati nilai eksak <b>${pct(R.exact)}</b>.`, 'Periksa ESS. Pada keluaran R, proposal yang baik memberi ESS sekitar 1.632 dari 2.000, sedangkan proposal yang salah tempat hanya sekitar 9.'],
      jawab: `Peluang sembuh diperkirakan ${pct(R.exact, 0)}. Angka ini di bawah 75% dari data mentah (9 dari 12) karena sikap skeptis dokter ikut diperhitungkan.` };
  },
  kuis: [
    { q: 'Importance sampling dengan 2.000 sampel menghasilkan ESS = 9. Apa artinya?', benar: 0, opsi: [
      ['Ketelitiannya setara 9 sampel bebas, jadi proposal harus diganti', 'ESS mengukur banyaknya informasi, sedangkan 2.000 hanya banyaknya baris. Bobot terkumpul di beberapa sampel karena proposal jauh dari posterior.'],
      ['Sembilan sampel rusak dan harus dibuang', 'ESS tidak menghitung sampel rusak. Angkanya kecil karena hampir seluruh bobot dipegang oleh beberapa sampel.'],
      ['Hasilnya tetap akurat karena 2.000 sampel sudah banyak', 'Banyaknya sampel tidak menolong jika hampir semuanya berbobot nol. Di lab, coba pusat −2 dan sd 0,6.']] },
    { q: 'Posteriornya belum diketahui persis. Proposal seperti apa yang paling aman?', benar: 1, opsi: [
      ['Sedikit lebih sempit daripada posterior', 'Ekor posterior jadi jarang terambil. Sekali terambil, bobotnya melonjak dan estimasinya terguncang.'],
      ['Sedikit lebih lebar daripada posterior', 'Semua daerah penting terjangkau, dan sampel yang terbuang masih sedikit.'],
      ['Selebar mungkin', 'Estimasinya masih benar, tetapi sebagian besar sampel jatuh di daerah yang hampir mustahil dan terbuang.']] },
    { q: 'Sebuah sampel jatuh di daerah yang peluang posteriornya tinggi, tetapi jarang diusulkan. Berapa bobotnya?', benar: 2, opsi: [
      ['Kecil, karena jarang muncul', 'Justru karena jarang muncul, ia harus mewakili nilai-nilai serupa yang tidak terambil.'],
      ['Sama dengan sampel lain', 'Bobot hanya seragam jika proposal sama persis dengan posterior.'],
      ['Besar', 'Bobot = posterior ÷ proposal. Yang dibagi besar, dan pembaginya kecil.']] },
  ],
},
/* ---------------------------------------------------------------- 6 */
{
  id: 'laplace', grup: 'Menghitung langsung', nama: 'Aproksimasi Laplace', r: '05_laplace', tanya: 'Kapan posterior boleh diganti dengan kurva normal?',
  cerita: `<p>Pabrik garam memeriksa <b>20</b> kemasan dari tiap batch. Pada batch ini, <b>2</b> kemasan kurang berat. Ada ribuan batch per hari, sehingga proporsi cacat dan intervalnya harus dihitung sangat cepat, tanpa simulasi.</p><p>Insinyur mutu mengusulkan cara singkat: anggap posteriornya normal. Apakah aman?</p>`,
  ide: `<p>Cari puncak ${POST}, ukur seberapa tajam lengkungannya di sana, lalu tempelkan kurva normal dengan puncak dan lengkungan yang sama.</p><div class="eq">pusat = nilai yang memaksimalkan log posterior<br>sd = 1 ÷ √(−turunan kedua log posterior di pusat)</div><p>Setara dengan mengganti log posterior oleh parabola. Hasilnya bergantung pada <i>skala</i> parameter. Metode INLA memperluas gagasan ini untuk model dengan banyak efek acak.</p>`,
  kontrol: [
    { k: 'n', label: 'n, kemasan diperiksa', min: 2, max: 300, step: 1, val: 20, fmt: v => fmt(v, 0) },
    { k: 'y', label: 'y, kurang berat', min: 0, max: S => S.n, step: 1, val: 2, fmt: v => fmt(v, 0) },
    { k: 'skala', label: 'Parabola ditempel pada skala', opsi: [['theta', 'θ langsung'], ['logit', 'logit(θ)']], val: 'theta' },
  ],
  hitung(S) {
    const A = S.y + 1, B = S.n - S.y + 1, l = laplaceBinomial(S.y, S.n, S.skala), th = S.skala === 'theta', ex = [betaInv(.025, A, B), betaInv(.975, A, B)];
    if (!l) return { A, B, l, th, ex };
    const d = th ? x => normPdf(x, l.mode, l.sd) : x => (x <= 0 || x >= 1 ? 0 : normPdf(logit(x), l.mode, l.sd) / (x * (1 - x)));
    const back = th ? x => x : plogis, h = 1 / 4000;
    return { A, B, l, th, ex, d, ci: [back(l.mode - 1.96 * l.sd), back(l.mode + 1.96 * l.sd)], bocor: th ? normCdf(0, l.mode, l.sd) + 1 - normCdf(1, l.mode, l.sd) : 0, tv: .5 * sum(seq(-.5 + h / 2, 1.5 - h / 2, 8000).map(x => Math.abs(d(x) - betaPdf(x, A, B)))) * h };
  },
  angka: (S, R) => [[`${fmt(100 * R.ex[0], 1)}&nbsp;–&nbsp;${pct(R.ex[1])}`, 'interval 95% eksak'], [R.l ? `${fmt(100 * R.ci[0], 1)}&nbsp;–&nbsp;${pct(R.ci[1])}` : 'gagal', 'interval 95% Laplace', R.l && R.ci[0] >= 0 && R.ci[1] <= 1 ? null : ['no', 'Tidak masuk akal']], [R.l ? pct(R.bocor) : '–', 'peluang di luar 0–100%'], [R.l ? pct(R.tv) : '–', 'luas yang tidak tumpang tindih']],
  kata: (S, R) => !R.l ? 'Puncak posterior tepat di tepi (0% atau 100%), sehingga lengkungannya tidak bisa dipakai. Pindah ke skala logit.' : R.bocor > .005 ? `Kurva normal memberi peluang ${pct(R.bocor)} pada proporsi di luar 0–100%, yang mustahil. Skala logit menghilangkan masalah ini.` : R.tv > .08 ? 'Tidak ada peluang yang bocor, tetapi bentuknya masih berbeda karena posterior condong. Tambah n untuk mendekatkannya.' : 'Kedua kurva hampir berimpit. Dengan data sebanyak ini, Laplace cukup untuk keperluan sehari-hari.',
  grafik: [
    { judul: 'Posterior asli dan kurva penggantinya', full: true, baca: '<b>Sumbu&nbsp;X</b>: proporsi kemasan kurang berat. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Garis putus-putus di kiri angka 0 berarti aproksimasi memberi peluang pada proporsi negatif.',
      spec(S, R) { const hi = Math.min(1, R.ex[1] * 1.7 + .02), lo = -Math.min(.25, hi * .25); return { h: 330, x: { min: lo, max: hi, lab: 'θ, proporsi kemasan kurang berat', short: 'θ' }, y: { lab: 'Kepadatan peluang' }, layers: [{ t: 'line', c: 'post', sw: 3, fill: .12, name: 'Posterior eksak', p: line(x => betaPdf(x, R.A, R.B), 0, hi, 301) }, ...(R.l ? [{ t: 'line', dash: 1, name: 'Aproksimasi Laplace', p: line(R.d, lo, hi, 401) }] : []), { t: 'v', x: 0, label: 'batas 0%' }] }; } },
    { judul: 'Asal-usulnya: parabola pada log posterior', full: true, baca: (S) => `<b>Sumbu&nbsp;X</b>: parameter pada skala ${S.skala === 'theta' ? 'θ' : 'logit(θ)'}. <b>Sumbu&nbsp;Y</b>: log posterior dikurangi nilai puncaknya. Makin mirip kurva biru dengan parabola, makin baik aproksimasinya.`,
      spec(S, R) {
        if (!R.l) return { h: 240, x: { min: 0, max: 1, lab: 'θ' }, y: { min: -8, max: .6, lab: 'Log posterior (relatif)' }, layers: [{ t: 'line', c: 'post', sw: 3, name: 'Log posterior', p: line(x => S.y === 0 ? S.n * Math.log1p(-x) : S.n * Math.log(x), .0005, .9995, 300) }] };
        const { mode: m, sd } = R.l, f = R.th ? x => S.y * Math.log(x) + (S.n - S.y) * Math.log1p(-x) : e => (S.y + 1) * e - (S.n + 2) * log1pexp(e), lo = m - 4 * sd, hi = m + 4 * sd;
        return { h: 250, x: { min: lo, max: hi, lab: R.th ? 'θ, proporsi kurang berat' : 'logit(θ)', short: R.th ? 'θ' : 'logit(θ)' }, y: { min: -8, max: .6, lab: 'Log posterior (relatif)' }, layers: [{ t: 'line', c: 'post', sw: 3, name: 'Log posterior', p: line(x => Math.max(-30, f(x) - f(m)), R.th ? Math.max(lo, 1e-4) : lo, R.th ? Math.min(hi, 1 - 1e-4) : hi) }, { t: 'line', dash: 1, name: 'Parabola pengganti', p: line(x => -.5 * ((x - m) / sd) ** 2, lo, hi) }] };
      } },
  ],
  ukur: { bawah: ['batas bawah interval Laplace', R => R.ci[0], v => pct(v), dekat(.005)], beda: ['luas yang tidak tumpang tindih', R => R.tv, v => pct(v), dekat(.01)], interval: ['interval Laplace', R => R, R => (R.l ? `${pct(R.ci[0], 0)} sampai ${pct(R.ci[1], 0)}` : 'tidak bisa dihitung')] },
  efek: [
    { ubah: 'Pindah ke skala logit', set: { skala: 'logit' }, lihat: ['bawah', 'beda'], kenapa: 'Logit bebas bergerak dari minus sampai plus tak hingga. Setelah dikembalikan ke proporsi, intervalnya tidak pernah keluar dari 0–100%.' },
    { ubah: 'Tidak ada cacat: y = 0', set: { y: 0 }, lihat: ['interval'], soal: { q: R0 => `Interval Laplace sekarang ${pct(R0.ci[0], 0)} sampai ${pct(R0.ci[1], 0)}. Setelah diubah, intervalnya:`, opsi: ['Bergeser ke sekitar 0%', 'Tidak bisa dihitung', 'Hampir tetap'], benar: R => (R.l ? 0 : 1) }, kenapa: 'Pada skala θ, puncaknya di tepi dan tidak punya lengkungan yang bisa diukur. Di skala logit, metode ini tetap jalan.' },
    { ubah: 'Data 10 kali lipat: 20 dari 200', set: { n: 200, y: 20 }, lihat: ['beda'], kenapa: 'Makin banyak data, posterior makin mendekati normal (teorema Bernstein–von Mises), sehingga kedua kurva makin berimpit.' },
    { ubah: 'Cacat 10 dari 20', set: { y: 10 }, lihat: ['beda'], kenapa: 'Posterior simetris di sekitar 50%, sehingga kurva normal cocok walaupun n kecil.' },
  ],
  pseudo: `skala ← {skala};  data: {y} dari {n}

m   ← nilai parameter yang memaksimalkan log posterior
H   ← turunan kedua log posterior di m
sd  ← 1 / akar(−H)

posterior ≈ Normal(m, sd)
interval  ← m ± 1,96 × sd
jika memakai skala logit: kembalikan interval ke skala θ`,
  solusi(R) {
    const l = laplaceBinomial(2, 20, 'logit'), c = [plogis(l.mode - 1.96 * l.sd), plogis(l.mode + 1.96 * l.sd)];
    return { langkah: [`Pada skala θ, puncaknya 2 ÷ 20 = 10% dan sd-nya √(0,1 × 0,9 ÷ 20) = ${fmt(R.l.sd, 3)}.`, `Intervalnya ${pct(R.ci[0])} sampai ${pct(R.ci[1])}. Batas bawahnya negatif, padahal proporsi tidak mungkin negatif.`, `Ulangi pada skala logit: puncak ${fmt(l.mode)}, sd ${fmt(l.sd)}. Setelah dikembalikan ke θ, intervalnya <b>${pct(c[0])} sampai ${pct(c[1])}</b>.`, `Bandingkan dengan interval eksak ${pct(R.ex[0])} sampai ${pct(R.ex[1])}. Skala logit masuk akal, tetapi sedikit bergeser ke atas.`],
      jawab: 'Cara cepat ini aman asalkan dihitung pada skala logit dan n tidak terlalu kecil. Pada skala proporsi langsung, hasilnya bisa mustahil.' };
  },
  kuis: [
    { q: 'Dari 20 kemasan, tidak ada yang cacat. Mengapa Laplace pada skala θ gagal?', benar: 1, opsi: [
      ['Datanya terlalu sedikit untuk metode apa pun', 'Posterior eksaknya tetap bisa dihitung, yaitu Beta(1, 21). Yang gagal hanya parabolanya.'],
      ['Puncak posteriornya tepat di tepi θ = 0', 'Laplace membutuhkan puncak di bagian dalam, tempat turunan pertamanya nol. Pada skala logit, puncaknya kembali berada di dalam.'],
      ['Priornya tidak normal', 'Laplace tidak mensyaratkan prior normal. Yang didekati dengan kurva normal adalah posteriornya.']] },
    { q: 'Interval Laplace sebuah proporsi ternyata −3% sampai 23%. Apa langkah terbaik?', benar: 2, opsi: [
      ['Potong saja di 0%', 'Memotong hanya menutupi gejalanya. Bentuk kurvanya tetap keliru, termasuk batas atasnya.'],
      ['Laporkan apa adanya', 'Proporsi negatif tidak mungkin terjadi, jadi pembaca laporan akan meragukan seluruh hasilnya.'],
      ['Ulangi pada skala logit', 'Interval dari skala logit, setelah dikembalikan ke proporsi, selalu berada di antara 0% dan 100%.']] },
    { q: 'Kapan aproksimasi Laplace paling bisa dipercaya?', benar: 0, opsi: [
      ['Datanya banyak dan puncaknya jauh dari tepi', 'Dalam keadaan itu posterior hampir berbentuk normal, sehingga parabola cocok dengan log posteriornya.'],
      ['Datanya sedikit, sehingga hitungannya ringan', 'Hitungannya ringan berapa pun datanya. Dengan data sedikit, posterior sering condong dan kurva normal meleset.'],
      ['Posteriornya punya dua puncak', 'Laplace hanya menempel di satu puncak, sehingga puncak yang lain hilang dari hasilnya.']] },
  ],
},
/* ---------------------------------------------------------------- 7 */
{
  id: 'metropolis', grup: 'MCMC', nama: 'Metropolis–Hastings', r: '06_metropolis', tanya: 'Bagaimana menjelajahi posterior hanya dengan membandingkan dua titik?',
  cerita: `<p>Puskesmas mencatat pengunjung selama tujuh jam: <b>4, 7, 3, 6, 5, 8, 4</b>. Loket kedua dibuka jika rata-rata sebenarnya melebihi <b>6 orang per jam</b>.</p><p>Tahun lalu rata-ratanya sekitar 4, dan kepala puskesmas menuangkannya sebagai prior lognormal. Kombinasi Poisson dan lognormal tidak punya rumus posterior yang rapi. Perlukah loket kedua?</p>`,
  ide: `<p>Bayangkan berjalan di bukit dalam kabut. Anda tidak melihat petanya, tetapi bisa membandingkan ketinggian tempat berdiri dengan satu titik usulan. Usulan yang lebih tinggi selalu diterima. Usulan yang lebih rendah kadang diterima.</p><div class="eq">rasio = ${w('post', 'posterior(usulan)')} ÷ ${w('post', 'posterior(sekarang)')}<br>terima usulan dengan peluang min(1, rasio)</div><p>Dalam jangka panjang, lama Anda berada di suatu tempat sebanding dengan tinggi posterior di sana. Pembagi yang sulit dihitung hilang karena yang dipakai hanya rasio.</p>`,
  jalan: { k: 't', max: 5000 },
  kontrol: [
    { k: 'sd', label: 'Lebar langkah (sd usulan)', ket: 'Seberapa jauh usulan dari posisi sekarang', min: 0.05, max: 20, val: 2, ...logSlider(2) },
    { k: 'start', label: 'Titik awal λ', min: 0.5, max: 20, step: 0.5, val: 10, fmt: v => fmt(v, 1) },
    { k: 't', label: 'Iterasi dijalankan', min: 1, max: 5000, step: 1, val: 2000, fmt: v => fmt(v, 0) },
    { k: 'burn', label: 'Pemanasan dibuang', ket: 'Paling banyak separuh iterasi', min: 0, max: 1000, step: 10, val: 200, fmt: v => fmt(v, 0) },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) { const r = metropolis(lpAntre, S.start, S.sd, S.t, rng(S.seed)), burn = Math.min(S.burn, S.t >> 1), keep = r.draws.slice(burn); return { ...r, burn, keep, rata: chainMean(keep), ess: keep.length > 20 ? essMean([keep]) : NaN, exact: EX.antre.mean, now: r.draws.at(-1) }; },
  angka: (S, R) => [[pct(R.accept, 0), 'usulan diterima', R.accept > .8 ? ['no', 'Langkah terlalu kecil'] : R.accept < .15 ? ['no', 'Langkah terlalu besar'] : ['ok', 'Wajar']], [nilaiEss(R.ess), `ESS dari ${fmt(R.keep.length, 0)} sampel`], [fmt(R.rata), 'rata-rata λ dari sampel'], [fmt(R.exact), 'rata-rata λ eksak']],
  kata: (S, R) => { const s = R.step; return `Iterasi ${fmt(S.t, 0)}: dari λ = ${fmt(s.from)} diusulkan λ = ${fmt(s.prop)}. ${s.prop <= 0 ? 'Rata-rata tidak mungkin negatif, jadi <b>ditolak</b>.' : s.ratio >= 1 ? 'Posterior di sana lebih tinggi, jadi langsung <b>diterima</b>.' : `Peluang diterima ${pct(s.ratio, 0)}, dan angka acaknya ${fmt(s.u)}, jadi <b>${s.ok ? 'diterima' : 'ditolak'}</b>.${s.ok ? '' : ' Posisi lama dicatat sekali lagi.'}`}`; },
  grafik: [
    { judul: 'Tempat yang sudah dikunjungi dibanding posterior sebenarnya', full: true, baca: '<b>Sumbu&nbsp;X</b>: λ, rata-rata pengunjung per jam. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Kurva usulan hanya menunjukkan bentuk dan lebarnya; tingginya tidak berskala.',
      spec(S, R) {
        const hi = Math.max(11, R.now * 1.08, S.t < 60 ? Math.max(...R.draws) * 1.05 : 0), y = 1.25 * Math.max(...EX.antre.y), f = R.step.from, p = R.step.prop;
        return { h: 330, x: { min: 0, max: hi, lab: 'λ, rata-rata pengunjung per jam', short: 'λ' }, y: { lab: 'Kepadatan peluang', max: y }, layers: [...(R.keep.length ? [{ t: 'bars', name: 'Sampel', b: histogram(R.keep, 0, hi, 55) }] : []), { t: 'line', c: 'post', sw: 3, name: 'Posterior eksak', p: EX.antre.points.filter((q, i) => i % 12 === 0 && q[0] <= hi) }, { t: 'line', dash: 1, tip: false, free: 1, name: 'Bentuk usulan', p: line(x => .35 * y * Math.exp(-.5 * ((x - f) / S.sd) ** 2), 0, hi, 401) }, R.step.ok ? { t: 'dots', c: 'post', tip: false, r: 6, name: 'Usulan diterima', p: [[p, y * .03]] } : { t: 'cross', c: 'bad', tip: false, name: 'Usulan ditolak', p: [[p, y * .03]] }] };
      } },
    { judul: 'Jejak rantai dari waktu ke waktu', full: true, baca: '<b>Sumbu&nbsp;X</b>: iterasi ke berapa. <b>Sumbu&nbsp;Y</b>: nilai λ pada iterasi itu. Jejak yang sehat tampak seperti ulat bulu yang mendatar. Garis tegak menandai akhir pemanasan.',
      spec(S, R) { const hi = Math.max(10, S.start * 1.05, ...R.draws); return { h: 250, x: { min: 0, max: Math.max(10, S.t), lab: 'Iterasi ke-', short: 'Iterasi' }, y: { min: 0, max: hi, lab: 'λ, pengunjung per jam' }, layers: [{ t: 'line', sw: S.t > 800 ? 1 : 1.6, name: 'Nilai λ', p: [[0, S.start], ...R.draws.map((v, i) => [i + 1, v])] }, { t: 'line', c: 'post', dash: 1, name: 'Rata-rata eksak', p: [[0, R.exact], [Math.max(10, S.t), R.exact]] }, ...(R.burn ? [{ t: 'v', x: R.burn, label: 'akhir pemanasan' }] : [])] }; } },
    { ...acfChart(R => (R.keep.length > 45 ? R.keep : R.draws), 'Autokorelasi λ'), full: true },
  ],
  ukur: { terima: ['usulan yang diterima', R => R.accept, v => pct(v, 0), dekat(.05)], ess: ['ESS', R => R.ess, nilaiEss, sekitar(.2)], rata: ['rata-rata λ dari sampel', R => R.rata, v => fmt(v), dekat(.15)] },
  efek: [
    { ubah: 'Langkah sangat kecil: sd = 0,1', set: { sd: 0.1 }, lihat: ['terima', 'ess'], kenapa: 'Usulan yang dekat hampir selalu diterima, tetapi rantai hanya merayap dan ESS-nya jatuh. Penerimaan tinggi bukan tanda bagus.' },
    { ubah: 'Langkah sangat besar: sd = 15', set: { sd: 15 }, lihat: ['ess', 'terima'], kenapa: 'Usulan sering jatuh di daerah berpeluang nyaris nol, sehingga rantai diam di tempat. Jejaknya tampak bertangga.' },
    { ubah: 'Mulai jauh, tanpa pemanasan, langkah kecil', set: { start: 20, burn: 0, sd: 0.2 }, lihat: ['rata'], kenapa: R => `Perjalanan dari titik awal ikut dihitung sebagai sampel dan menarik rata-rata ke atas. Eksaknya ${fmt(R.exact)}.` },
    { ubah: 'Baru 100 iterasi', set: { t: 100, burn: 20 }, lihat: ['ess'], kenapa: 'Histogramnya masih kasar. Aturan mainnya benar, hanya belum cukup lama.' },
  ],
  pseudo: `λ ← {start}                                  # titik awal

ulangi {t} kali:
    usulan ← λ + Normal(0, {sd})
    rasio  ← posterior(usulan) / posterior(λ)
    u      ← bilangan acak antara 0 dan 1
    jika u < rasio:
        λ ← usulan                          # pindah
    simpan λ                                # jika ditolak, nilai lama disimpan lagi

buang {burn} sampel pertama`,
  catatan: 'Usulan di sini simetris, sehingga faktor koreksi Hastings bernilai 1. Untuk usulan tidak simetris, kalikan rasio dengan q(λ | usulan) ÷ q(usulan | λ).',
  solusi() {
    const e = EX.antre, p6 = e.expect(v => (v > 6 ? 1 : 0));
    return { langkah: ['Tulis log posterior: jumlah log Poisson dari tujuh data, ditambah log lognormal(log 4; 0,5). Jika λ ≤ 0, isi dengan minus tak hingga.', 'Coba beberapa lebar langkah. Pada keluaran R, sd = 2 menghasilkan penerimaan 43% dan ESS terbesar. Untuk satu parameter, penerimaan sekitar 44% mendekati optimal; untuk banyak parameter, sekitar 23%.', `Jalankan 20.000 iterasi dan buang 1.000 pertama. Rata-rata posteriornya mendekati nilai eksak <b>${fmt(e.mean)}</b>, dengan interval 95% dari ${fmt(e.quantile(.025))} sampai ${fmt(e.quantile(.975))}.`, `Hitung proporsi sampel di atas 6: sekitar <b>${pct(p6, 0)}</b>.`],
      jawab: `Peluang rata-rata pengunjung melebihi 6 orang per jam hanya ${pct(p6, 0)}. Loket kedua belum perlu dibuka.` };
  },
  kuis: [
    { q: 'Sebuah rantai Metropolis menerima 95% usulan. Apakah itu pertanda baik?', benar: 1, opsi: [
      ['Ya, makin tinggi makin baik', 'Penerimaan tinggi mudah didapat dengan langkah yang sangat kecil, padahal rantainya hampir tidak bergerak.'],
      ['Belum tentu, langkahnya mungkin terlalu kecil', 'Langkah kecil hampir selalu diterima karena tinggi posterior nyaris sama. Lihat ESS dan autokorelasinya juga, jangan hanya tingkat penerimaan.'],
      ['Tidak, artinya posteriornya salah', 'Tingkat penerimaan menilai lebar langkah. Posteriornya sendiri tidak dinilai di sini.']] },
    { q: 'Sebuah usulan ditolak. Apa yang dicatat pada iterasi itu?', benar: 0, opsi: [
      ['Posisi lama, sekali lagi', 'Tinggal lebih lama di daerah berpeluang tinggi itulah yang membuat sampelnya mewakili posterior.'],
      ['Tidak ada, iterasinya dilewati', 'Jika penolakan tidak dicatat, daerah berpeluang tinggi tampak lebih jarang dikunjungi daripada seharusnya.'],
      ['Usulan yang ditolak itu', 'Titik itu tidak pernah dikunjungi, jadi tidak boleh ikut dihitung.']] },
    { q: 'Mengapa Metropolis tidak perlu menghitung P(data), pembagi dalam teorema Bayes?', benar: 2, opsi: [
      ['Karena nilainya selalu 1', 'P(data) jarang bernilai 1. Justru bagian inilah yang biasanya paling sulit dihitung.'],
      ['Karena sudah termasuk dalam prior', 'Prior ditulis sebelum data ada, jadi tidak memuat P(data).'],
      ['Karena hilang ketika dua posterior dibandingkan', 'Kedua posterior punya pembagi yang sama. Dalam rasio, pembagi itu saling menghapus.']] },
  ],
},
/* ---------------------------------------------------------------- 8 */
{
  id: 'gibbs', grup: 'MCMC', nama: 'Gibbs sampling', r: '07_gibbs', tanya: 'Bagaimana jika parameter disampel bergiliran, satu per satu?',
  cerita: `<p>Penyuluh pertanian mencoba delapan dosis pupuk, dari <b>20 sampai 55 kg</b> per petak, lalu mencatat hasil panen dalam kuintal per hektare. Ia ingin tahu berapa tambahan hasil untuk setiap tambahan 1 kg pupuk.</p><p>Modelnya garis lurus: hasil = α + β × pupuk + galat. Ada dua parameter yang belum diketahui. Setelah dicoba, rantainya bergerak lambat sekali. Mengapa?</p>`,
  ide: `<p>Mengambil α dan β sekaligus bisa sulit. Namun jika β dianggap diketahui, α tinggal mengikuti distribusi normal biasa, dan sebaliknya. Gibbs sampling bergantian mengambil satu parameter dengan parameter lain ditahan.</p><div class="eq">α baru ~ ${w('post', 'p(α | β sekarang, data)')}<br>β baru ~ ${w('post', 'p(β | α baru, data)')}</div><p>Tidak ada usulan yang ditolak. Kelemahannya, langkah selalu sejajar sumbu. Jika kedua parameter berkorelasi kuat, posterior berbentuk lorong miring yang sempit, dan rantai hanya bisa bergerak zig-zag kecil.</p>`,
  jalan: { k: 't', max: 1500 },
  kontrol: [
    { k: 'c', label: 'Pemusatan pupuk', ket: '0 = pupuk asli, 1 = dikurangi rata-rata', min: 0, max: 1, step: 0.05, val: 0, fmt: v => fmt(v, 2) },
    { k: 'sigma', label: 'σ, simpangan galat', ket: 'Dianggap diketahui', min: 0.5, max: 10, step: 0.5, val: 3, fmt: v => fmt(v, 1) },
    { k: 'b0', label: 'Titik awal β', min: -0.5, max: 1.5, step: 0.05, val: 0, fmt: v => fmt(v, 2) },
    { k: 't', label: 'Iterasi dijalankan', min: 1, max: 1500, step: 1, val: 300, fmt: v => fmt(v, 0) },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) { const x = K.pupuk.map(v => v - S.c * mean(K.pupuk)), r = gibbsRegression(K.hasil, x, S.sigma, S.t, S.b0, rng(S.seed)), burn = Math.min(50, Math.floor(S.t / 4)), keep = r.b.slice(burn); return { ...r, burn, keep, ex: regressionPosterior(K.hasil, x, S.sigma), rata: mean(keep), ess: keep.length > 20 ? essMean([keep]) : NaN, shift: S.c * mean(K.pupuk) }; },
  angka: (S, R) => [[fmt(R.ex.rho), 'korelasi α dan β dalam posterior', Math.abs(R.ex.rho) > .8 ? ['no', 'Lorong sempit'] : ['ok', 'Mudah dijelajahi']], [nilaiEss(R.ess), `ESS β dari ${fmt(R.keep.length, 0)} sampel`], [fmt(R.rata, 3), 'rata-rata β dari sampel'], [fmt(R.ex.b, 3), 'rata-rata β eksak']],
  kata: (S, R) => `Setiap langkah mewarisi ${pct(R.ex.rho ** 2, 0)} dari simpangan β sebelumnya (kuadrat korelasi). ${Math.abs(R.ex.rho) > .8 ? 'Rantai perlu banyak iterasi untuk menyusuri lorong dari ujung ke ujung.' : Math.abs(R.ex.rho) < .1 ? 'Kedua parameter praktis bebas, sehingga tiap sampel hampir sepenuhnya baru.' : 'Geser pemusatan ke 1 untuk menghilangkan sisa korelasinya.'}`,
  grafik: [
    { judul: 'Langkah bergantian di bidang α dan β', full: true, baca: (S, R) => `<b>Sumbu&nbsp;X</b>: α, hasil panen saat pupuk = ${fmt(R.shift, 1)} kg. <b>Sumbu&nbsp;Y</b>: β, tambahan hasil per 1 kg pupuk. Elips biru memuat 50% dan 95% posterior. Garis menunjukkan 40 langkah pertama.`,
      spec(S, R) {
        const { a, b, sa, sb, rho } = R.ex, el = q => { const r = Math.sqrt(-2 * Math.log(1 - q)); return seq(0, 2 * Math.PI, 121).map(t => [a + sa * r * Math.cos(t), b + sb * r * (rho * Math.cos(t) + Math.sqrt(1 - rho * rho) * Math.sin(t))]); };
        const zig = [[R.a[0], S.b0]]; for (let i = 0; i < Math.min(40, S.t); i++) { if (i) zig.push([R.a[i], R.b[i - 1]]); zig.push([R.a[i], R.b[i]]); }
        const xs = [a - 3.4 * sa, a + 3.4 * sa, ...zig.map(p => p[0])], ys = [b - 3.4 * sb, b + 3.4 * sb, ...zig.map(p => p[1])], pad = v => { const l = Math.min(...v), h = Math.max(...v), d = .04 * (h - l); return { min: l - d, max: h + d }; };
        return { h: 380, x: { ...pad(xs), lab: `α, hasil saat pupuk ${fmt(R.shift, 1)} kg (kuintal/ha)` }, y: { ...pad(ys), lab: 'β, tambahan hasil per kg pupuk' }, tip: (x, y) => [['α', fmt(x, 1)], ['β', fmt(y, 3)]], table: () => ({ head: ['Iterasi', 'α', 'β'], rows: R.a.slice(0, 40).map((v, i) => [i + 1, fmt(v), fmt(R.b[i], 3)]) }),
          layers: [{ t: 'line', c: 'post', name: 'Posterior eksak (50% dan 95%)', fill: 0, p: el(.95) }, { t: 'line', c: 'post', p: el(.5) }, { t: 'dots', ring: false, r: 2, o: .4, name: 'Sampel', p: R.a.map((v, i) => [v, R.b[i]]) }, { t: 'line', sw: 1.3, name: '40 langkah pertama', p: zig }, { t: 'dots', r: 6, p: [zig[0]], label: 'titik awal' }] };
      } },
    { judul: 'Jejak β', baca: '<b>Sumbu&nbsp;X</b>: iterasi ke berapa. <b>Sumbu&nbsp;Y</b>: nilai β. Gelombang panjang menandakan rantai bergerak lambat.',
      spec: (S, R) => { const lo = Math.min(...R.b, R.ex.b - 3.5 * R.ex.sb), hi = Math.max(...R.b, R.ex.b + 3.5 * R.ex.sb); return { h: 250, x: { min: 0, max: Math.max(10, S.t), lab: 'Iterasi ke-', short: 'Iterasi' }, y: { min: lo, max: hi, lab: 'β, hasil per kg pupuk' }, layers: [{ t: 'line', sw: 1.3, name: 'Nilai β', p: R.b.map((v, i) => [i + 1, v]) }, { t: 'line', c: 'post', dash: 1, name: 'Rata-rata eksak', p: [[0, R.ex.b], [Math.max(10, S.t), R.ex.b]] }] }; } },
    acfChart(R => R.keep.length > 45 ? R.keep : R.b, 'Autokorelasi β'),
  ],
  ukur: { ess: ['ESS β', R => R.ess, nilaiEss, sekitar(.2)], rho: ['korelasi α dan β', R => R.ex.rho, v => fmt(v), dekat(.02)], rata: ['rata-rata β dari sampel', R => R.rata, v => fmt(v, 3), dekat(.01)] },
  efek: [
    { ubah: 'Pupuk dikurangi rata-ratanya (pemusatan = 1)', set: { c: 1 }, lihat: ['ess', 'rho'], kenapa: 'α kini berarti hasil pada dosis rata-rata, tepat di tengah data, dan tidak lagi berkorelasi dengan β. Makna β tetap sama.' },
    { ubah: 'Galat lebih besar: σ = 8', set: { sigma: 8 }, lihat: ['rho'], kenapa: 'Posterior melebar ke segala arah, tetapi bentuk miringnya sama. Korelasi ditentukan oleh letak data pupuk, bukan σ.' },
    { ubah: 'Mulai dari β = 1,5', set: { b0: 1.5 }, lihat: ['rata'], kenapa: R => `Rantai memang mulai jauh dari posterior, tetapi perjalanan itu selesai dalam ${R.burn} iterasi pertama, yang sudah dibuang sebagai pemanasan. Jika ikut dihitung, rata-ratanya menjadi ${fmt(mean(R.b), 3)}.` },
    { ubah: 'Hanya 30 iterasi', set: { t: 30 }, lihat: ['ess'], kenapa: 'Pada lorong sempit, 30 iterasi belum menjangkau seluruh elips. Rata-ratanya belum dapat dipercaya.' },
  ],
  pseudo: `x ← pupuk − {c} × rata-rata(pupuk)
β ← {b0}

ulangi {t} kali:
    α ← Normal( rata-rata(y − β·x),  {sigma} / √n )
    β ← Normal( Σ x·(y − α) / Σ x²,  {sigma} / √(Σ x²) )
    simpan (α, β)`,
  catatan: 'Prior α dan β di sini datar, sehingga rata-rata posteriornya sama dengan kuadrat terkecil. Jika σ juga tidak diketahui, tambahkan satu langkah: ambil σ² dari distribusi inverse-gamma.',
  solusi() {
    const e = regressionPosterior(K.hasil, K.pupuk, 3), lo = e.b - 1.96 * e.sb, hi = e.b + 1.96 * e.sb;
    return { langkah: [`Dengan pupuk apa adanya, korelasi α dan β adalah ${fmt(e.rho)}. Pada keluaran R, 3.500 iterasi hanya setara 89 sampel bebas.`, 'Kurangi pupuk dengan rata-ratanya (37,5 kg). Modelnya sama, hanya makna α yang berubah. Korelasinya menjadi nol, dan ESS naik ke sekitar 3.558.', `Rata-rata posterior β adalah <b>${fmt(e.b, 3)}</b>, dengan interval 95% dari ${fmt(lo)} sampai ${fmt(hi)}.`, 'Periksa dengan <code>lm()</code>: koefisiennya sama, sesuai harapan untuk prior datar.'],
      jawab: `Tiap tambahan 1 kg pupuk menambah sekitar ${fmt(e.b)} kuintal per hektare, dengan kisaran ${fmt(lo)} sampai ${fmt(hi)}, berlaku untuk dosis 20–55 kg. Rantai yang lambat disebabkan oleh parameterisasi, bukan oleh datanya.` };
  },
  kuis: [
    { q: 'Korelasi α dan β dalam posterior −0,96, dan Gibbs berjalan sangat lambat. Perbaikan termurah apa yang dicoba lebih dulu?', benar: 0, opsi: [
      ['Memusatkan variabel x', 'Memusatkan x menghilangkan korelasinya tanpa mengubah model.'],
      ['Menambah iterasi 100 kali lipat', 'Ini bisa menolong, tetapi mahal. Penyebab lambatnya, yaitu korelasi, tetap ada.'],
      ['Menghapus α dari model', 'Tanpa α, garisnya dipaksa lewat titik nol. Modelnya menjadi lain, dan β ikut berubah.']] },
    { q: 'Apa yang harus tersedia supaya Gibbs sampling bisa dipakai?', benar: 1, opsi: [
      ['Gradien log posterior', 'Gradien dibutuhkan oleh HMC. Gibbs tidak memakainya.'],
      ['Distribusi bersyarat tiap parameter', 'Gibbs mengambil satu parameter dengan yang lain ditahan. Distribusi bersyarat itulah yang harus mudah diambil sampelnya.'],
      ['Proposal yang lebih lebar daripada posterior', 'Itu saran untuk importance sampling. Gibbs tidak memakai proposal.']] },
    { q: 'Berapa banyak langkah Gibbs yang ditolak?', benar: 2, opsi: [
      ['Sekitar separuhnya', 'Penolakan seperti itu ada pada Metropolis, yang usulannya bisa salah tempat.'],
      ['Tergantung lebar langkahnya', 'Gibbs tidak punya lebar langkah yang harus disetel. Tiap nilai baru diambil langsung dari distribusi bersyaratnya.'],
      ['Tidak ada', 'Nilai baru berasal dari distribusi bersyarat yang tepat, jadi tidak ada yang perlu ditolak. Kelemahannya lain: geraknya bisa sangat pendek.']] },
  ],
},
/* ---------------------------------------------------------------- 9 */
{
  id: 'hmc', grup: 'MCMC', nama: 'Hamiltonian Monte Carlo', r: '08_hmc', tanya: 'Bagaimana Stan bisa melompat jauh tanpa sering ditolak?',
  cerita: `<p>Laboratorium menguji pestisida pada empat dosis, masing-masing pada 5 serangga. Yang mati berturut-turut <b>0, 1, 3, dan 5</b> ekor. Petani ingin tahu dosis yang mematikan separuh hama, atau LD50.</p><p>Modelnya regresi logistik dengan dua parameter. Posteriornya miring dan condong, sehingga langkah acak seperti Metropolis kurang efisien. <small>Angka uji ini berasal dari Racine dkk. (1986), contoh klasik dalam buku <i>Bayesian Data Analysis</i>; ceritanya disesuaikan.</small></p>`,
  ide: `<p>Balik posterior menjadi lembah: peluang tinggi berada di dasar. Letakkan bola, beri dorongan acak, lalu biarkan meluncur mengikuti kemiringan. Bola bisa pergi jauh tetapi tetap berada di daerah berpeluang tinggi.</p><div class="eq">H = −log ${w('post', 'posterior(q)')} + ½ × p²  <small>(q posisi, p dorongan)</small><br>terima dengan peluang min(1, exp(H awal − H akhir))</div><p>Gerakannya dihitung dengan langkah kecil bernama <i>leapfrog</i>, yang memakai gradien. Jika hitungannya tepat, H tidak berubah dan usulan selalu diterima. Penolakan muncul dari galat hitung.</p>`,
  jalan: { k: 't', max: 1500 },
  kontrol: [
    { k: 'eps', label: 'ε, ukuran langkah', ket: 'Kehalusan hitungan lintasan', min: 0.02, max: 4, val: 0.6, ...logSlider(2) },
    { k: 'L', label: 'L, banyak langkah', ket: 'Langkah leapfrog per iterasi', min: 1, max: 60, step: 1, val: 12, fmt: v => fmt(v, 0) },
    { k: 't', label: 'Iterasi dijalankan', min: 1, max: 1500, step: 1, val: 300, fmt: v => fmt(v, 0) },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) { const r = hmc(lpHama, gradHama, [0, 5], S.eps, S.L, S.t, rng(S.seed)), b = r.draws.slice(Math.min(50, S.t >> 2)).map(d => d[1]); return { ...r, bs: b, rata: mean(b), ess: b.length > 20 ? essMean([b]) : NaN, len: S.eps * S.L, grad: S.L * S.t }; },
  angka: (S, R) => [[pct(R.accept, 0), 'lintasan diterima', R.accept < .5 ? ['no', 'ε terlalu besar'] : ['ok', 'Wajar']], [nilaiEss(R.ess), `ESS β dari ${fmt(R.bs.length, 0)} sampel`, R.ess > R.bs.length ? ['ok', 'Lebih efisien dari sampel bebas'] : null], [Number.isFinite(R.ess) ? fmt(1000 * R.ess / R.grad, 1) : '–', 'ESS per 1.000 hitungan gradien'], [`${fmt(R.rata)} / ${fmt(HAMA.b)}`, 'rata-rata β: sampel / eksak']],
  kata: (S, R) => { const d = R.last.dh.at(-1), big = !Number.isFinite(d) || d > 1000; return `Iterasi ${fmt(S.t, 0)}: ${fmt(S.L, 0)} langkah sepanjang total ${fmt(R.len, 1)}. ${big ? 'Hitungan lintasan meledak (<i>divergen</i>), jadi <b>ditolak</b>. Perkecil ε.' : `Energi berubah ${fmt(d)}, sehingga peluang diterima ${pct(R.last.ratio, 0)} dan lintasan ini <b>${R.last.ok ? 'diterima' : 'ditolak'}</b>.`} ${!big && R.len < 1.5 ? 'Lintasannya pendek, sehingga geraknya mirip langkah acak.' : ''}`; },
  grafik: [
    { judul: 'Lintasan bola di atas posterior', full: true, baca: '<b>Sumbu&nbsp;X</b>: α, logit peluang mati pada log dosis 0. <b>Sumbu&nbsp;Y</b>: β, seberapa cepat kematian naik terhadap log dosis. Garis biru melingkupi 50% dan 95% posterior; daerah yang lebih biru berarti lebih mungkin.',
      spec: (S, R) => ({ h: 400, x: { min: -3, max: 5, lab: 'α, intersep (logit)' }, y: { min: -6, max: 30, lab: 'β, kemiringan terhadap log dosis' }, tip: (x, y) => [['α', fmt(x)], ['β', fmt(y, 1)]], table: () => ({ head: ['Langkah', 'α', 'β', 'H − H awal'], rows: R.last.path.map((p, i) => [i, fmt(p[0]), fmt(p[1]), fmt(R.last.dh[i])]) }),
        layers: [{ t: 'image', c: 'post', href: hamaImage(), x0: -3.04, x1: 5.04, y0: -6.18, y1: 30.18 }, { t: 'segs', c: 'post', name: 'Posterior eksak (50% dan 95%)', p: HAMA.segs[0] }, { t: 'segs', c: 'post', p: HAMA.segs[1] }, { t: 'dots', ring: false, r: 2, o: .4, name: 'Sampel', p: R.draws }, { t: 'line', name: 'Lintasan terakhir', p: R.last.path }, ...(S.L <= 40 ? [{ t: 'dots', r: 3, p: R.last.path.slice(0, -1) }] : []), R.last.ok ? { t: 'dots', c: 'post', r: 6, name: 'Ujung diterima', p: [R.last.path.at(-1)] } : { t: 'cross', c: 'bad', name: 'Ujung ditolak', p: [R.last.path.at(-1)] }] }) },
    { judul: 'Galat energi di sepanjang lintasan', baca: '<b>Sumbu&nbsp;X</b>: langkah leapfrog ke berapa. <b>Sumbu&nbsp;Y</b>: energi dikurangi energi awal. Nilai dekat nol berarti hitungan teliti. Garis yang melesat keluar gambar berarti divergen.',
      spec(S, R) { const v = R.last.dh.map((d, i) => [i, Number.isFinite(d) ? clamp(d, -50, 50) : 50]), m = clamp(1.15 * Math.max(...v.map(p => Math.abs(p[1]))), .5, 10); return { h: 250, x: { min: -.02 * S.L, max: 1.02 * S.L, lab: 'Langkah leapfrog ke-', short: 'Langkah', ticks: S.L < 6 ? seq(0, S.L, S.L + 1).map(q => ({ v: q, label: q })) : null }, y: { min: -m, max: m, lab: 'Energi − energi awal' }, layers: [{ t: 'h', y: 0 }, { t: 'line', name: 'Galat energi', p: v }, ...(S.L <= 40 ? [{ t: 'dots', r: 3, p: v }] : [])] }; } },
    { judul: 'Jejak β', baca: '<b>Sumbu&nbsp;X</b>: iterasi ke berapa. <b>Sumbu&nbsp;Y</b>: nilai β. Bandingkan dengan jejak Metropolis: di sini lompatannya jauh.',
      spec: (S, R) => ({ h: 250, x: { min: 0, max: Math.max(10, S.t), lab: 'Iterasi ke-', short: 'Iterasi' }, y: { min: -6, max: 30, lab: 'β, kemiringan' }, layers: [{ t: 'line', sw: 1.2, name: 'Nilai β', p: R.draws.map((d, i) => [i + 1, d[1]]) }, { t: 'line', c: 'post', dash: 1, name: 'Rata-rata eksak', p: [[0, HAMA.b], [Math.max(10, S.t), HAMA.b]] }] }) },
  ],
  ukur: { terima: ['lintasan yang diterima', R => R.accept, v => pct(v, 0), dekat(.05)], ess: ['ESS β', R => R.ess, nilaiEss, sekitar(.2)], hemat: ['ESS per 1.000 hitungan gradien', R => 1000 * R.ess / R.grad, v => fmt(v, 1)] },
  efek: [
    { ubah: 'Langkah terlalu besar: ε = 2,5', set: { eps: 2.5 }, lihat: ['terima'], kenapa: 'Hitungan lintasan tidak stabil dan energinya melonjak, sehingga hampir semua ditolak.' },
    { ubah: 'Langkah sangat halus: ε = 0,05', set: { eps: 0.05 }, lihat: ['ess', 'terima'], kenapa: 'Hampir selalu diterima, tetapi dengan L yang sama bola baru bergerak sedikit. Perlu L jauh lebih besar.' },
    { ubah: 'Hanya satu langkah: L = 1', set: { L: 1 }, lihat: ['ess'], kenapa: 'HMC kehilangan keunggulannya dan kembali menyerupai langkah acak yang dibantu gradien.' },
    { ubah: 'Lintasan terlalu panjang: L = 60', set: { L: 60 }, lihat: ['ess', 'hemat'], kenapa: 'Bola berbalik dan mengulang jalan yang sama, sehingga kerja lima kali lipat tidak menambah informasi. NUTS, algoritma bawaan Stan, berhenti otomatis sebelum berbalik.' },
  ],
  pseudo: `q ← posisi awal (α, β)

ulangi {t} kali:
    p ← dorongan acak Normal(0, 1) untuk tiap parameter
    q*, p* ← q, p
    ulangi {L} kali:                        # leapfrog
        p* ← p* + ({eps} / 2) × gradien log posterior(q*)
        q* ← q* + {eps} × p*
        p* ← p* + ({eps} / 2) × gradien log posterior(q*)
    ΔH ← H(q*, p*) − H(q, p)
    jika acak(0, 1) < exp(−ΔH):  q ← q*
    simpan q`,
  catatan: 'Stan menyetel ε dan skala tiap parameter selama pemanasan, lalu NUTS menentukan panjang lintasan. Dalam praktik Anda cukup menulis modelnya.',
  solusi: () => ({ langkah: ['Tulis log posterior dan gradiennya. Prior: α ~ Normal(0; 2) dan β ~ Normal(0; 10).', 'Jalankan HMC dengan ε = 0,6 dan L = 12. Pada keluaran R, 95% lintasan diterima.', 'LD50 adalah dosis saat peluang mati 50%, yaitu saat α + β × log dosis = 0. Maka log LD50 = −α ÷ β, dihitung untuk tiap sampel.', 'Rata-rata log LD50 sekitar <b>−0,08</b> dengan simpangan 0,11. Model yang sama di Stan memberi −0,09, selisih yang wajar untuk galat Monte Carlo.'],
    jawab: `Dosis yang mematikan separuh hama sekitar exp(−0,08) ≈ ${fmt(Math.exp(-.084))} satuan dosis. Ketidakpastiannya masih lumayan karena hanya 20 serangga yang diuji.` }),
  kuis: [
    { q: 'Hampir semua lintasan HMC ditolak dan galat energinya melonjak. Apa yang harus diubah?', benar: 1, opsi: [
      ['Memperbesar L', 'Tiap langkahnya tetap kasar, sehingga menambah jumlah langkah tidak memperbaiki hitungannya.'],
      ['Memperkecil ε', 'Lonjakan energi berarti langkah hitungnya terlalu kasar. Di Stan, padanannya adalah menaikkan <code>adapt_delta</code>, yang membuat ε lebih kecil.'],
      ['Menambah iterasi', 'Iterasi tambahan memakai langkah yang sama kasarnya, jadi tetap ditolak.']] },
    { q: 'Mengapa usulan HMC bisa jauh tetapi jarang ditolak?', benar: 0, opsi: [
      ['Usulannya mengikuti kemiringan posterior', 'Gradien mengarahkan lintasan, sehingga ujungnya tetap berada di daerah berpeluang tinggi.'],
      ['Syarat terimanya lebih longgar', 'Syaratnya sejenis dengan Metropolis: membandingkan keadaan awal dan akhir. Yang berbeda adalah cara membuat usulannya.'],
      ['Pemanasannya lebih lama', 'Pemanasan membantu menyetel ε. Lompatan yang jauh berasal dari lintasan yang dipandu gradien.']] },
    { q: 'Stan melaporkan beberapa <i>divergent transitions</i> setelah pemanasan. Apa artinya?', benar: 2, opsi: [
      ['Hasilnya aman selama R-hat di bawah 1,01', 'R-hat membandingkan rantai satu sama lain. Daerah yang terlewat oleh semua rantai tidak terlihat di sana.'],
      ['Iterasinya kurang banyak', 'Sebabnya adalah langkah yang terlalu kasar untuk lekuk posterior, dan itu tidak berubah jika iterasinya ditambah.'],
      ['Sebagian posterior mungkin tidak terjelajahi', 'Naikkan <code>adapt_delta</code> dulu. Jika masih muncul, ubah parameterisasi modelnya.']] },
  ],
},
/* ---------------------------------------------------------------- 10 */
{
  id: 'diagnostik', grup: 'MCMC', nama: 'Diagnostik: R-hat dan ESS', r: '09_diagnostik', tanya: 'Bagaimana tahu rantai MCMC sudah layak dipercaya?',
  cerita: `<p>Satu karung beras ditimbang dengan dua timbangan. Yang pertama menunjukkan <b>43 kg</b>, yang kedua <b>57 kg</b>. Masing-masing biasanya akurat sampai sekitar 1 kg, tetapi ada kemungkinan kecil salah satunya rusak, dan tidak diketahui yang mana.</p><p>Posteriornya punya dua puncak. Seorang analis menjalankan MCMC dan melaporkan “beratnya pasti 57 kg, rantainya stabil”. Bagaimana memeriksa klaim itu?</p>`,
  ide: `<p>Jalankan beberapa rantai dari titik awal yang berjauhan. Jika semuanya sudah menjelajahi ${POST} yang sama, mereka tidak akan bisa dibedakan.</p><div class="eq">R-hat ≈ √(ragam gabungan ÷ ragam di dalam rantai) → 1 jika rantai sepakat<br>ESS = banyaknya sampel bebas yang setara</div><p>Pedoman Vehtari dkk. (2021): R-hat di bawah <b>1,01</b> dan ESS di atas <b>400</b> untuk empat rantai. Halaman ini memakai rumus yang sama dengan package R <code>posterior</code>.</p>`,
  kontrol: [
    { k: 'd', label: 'Selisih kedua timbangan', ket: 'Jarak antara dua puncak (kg)', min: 0, max: 20, step: 1, val: 14, fmt: v => fmt(v, 0) + ' kg' },
    { k: 'sd', label: 'Lebar langkah (sd usulan)', min: 0.1, max: 30, val: 0.6, ...logSlider(2) },
    { k: 't', label: 'Iterasi per rantai', ket: 'Separuh awal dibuang', min: 200, max: 8000, step: 100, val: 4000, fmt: v => fmt(v, 0) },
    { k: 'awal', label: 'Titik awal empat rantai', opsi: [['sebar', 'Menyebar'], ['sama', 'Semua di kanan']], val: 'sebar' },
    { k: 'seed', acak: true, val: 8 },
  ],
  hitung(S) {
    const lp = lpTimbang(S.d), st = S.awal === 'sebar' ? [41, 47, 53, 59] : Array(4).fill(50 + S.d / 2), all = st.map((s, i) => metropolis(lp, s, S.sd, S.t, rng(S.seed * 10 + i)).draws), keep = all.map(c => c.slice(S.t / 2)), flat = keep.flat();
    return { st, all, keep, flat, rhat: rhat(keep), ess: essBulk(keep), p: mean(flat.map(v => (v > 50 ? 1 : 0))), ex: gridDensity(lp, 25, 75, 2001) };
  },
  angka: (S, R) => [[fmt(R.rhat, R.rhat < 1.1 ? 3 : 2), 'R-hat, target di bawah 1,01', R.rhat < 1.01 ? ['ok', 'Lolos'] : ['no', 'Belum lolos']], [nilaiEss(R.ess), 'ESS, target di atas 400', R.ess > 400 ? ['ok', 'Lolos'] : ['no', 'Belum lolos']], [pct(R.p, 0), 'P(berat > 50 kg) dari sampel'], ['50%', 'P(berat > 50 kg) eksak']],
  kata: (S, R) => S.d < 4 ? 'Kedua timbangan hampir sepakat, sehingga posterior hanya punya satu puncak dan mudah dijelajahi.' : Math.abs(R.p - .5) > .3 ? (R.rhat < 1.06 ? `<b>Ini jebakan.</b> R-hat ${fmt(R.rhat, 3)} tampak baik karena semua rantai sepakat, tetapi mereka hanya melihat satu puncak. Peluang ${pct(R.p, 0)} itu salah.` : 'Sebagian rantai belum pernah menyeberang ke puncak lain.') : R.rhat > 1.05 ? 'Rantai terjebak di puncak yang berbeda. R-hat yang besar menangkap perselisihan ini. Perhatikan P(berat > 50 kg): bisa saja kebetulan benar, tetapi hanya karena titik awalnya terbagi rata.' : 'Setiap rantai berpindah di antara kedua puncak, dan hasilnya mendekati nilai eksak.',
  grafik: [
    { judul: 'Jejak empat rantai', full: true, baca: '<b>Sumbu&nbsp;X</b>: iterasi ke berapa. <b>Sumbu&nbsp;Y</b>: berat karung menurut rantai itu, dalam kg. Skala keempat gambar sama. Rantai yang sepakat akan tampak serupa. Garis tegak menandai akhir pemanasan.',
      spec: (S, R) => R.all.map((c, i) => ({ h: 185, title: `Rantai ${i + 1}`, x: { min: 0, max: S.t, lab: 'Iterasi ke-', short: 'Iterasi' }, y: { min: 30, max: 70, lab: 'Berat (kg)' }, layers: [{ t: 'line', sw: 1, name: 'Nilai berat tiap rantai', p: [[0, R.st[i]], ...c.map((v, k) => [k + 1, v])] }, { t: 'v', x: S.t / 2 }, { t: 'line', p: [[0, 66]], sw: 0, label: `Rantai ${i + 1}`, right: 1, at: [0, 64] }] })) },
    { judul: 'Gabungan sampel dibanding posterior sebenarnya', full: true, baca: '<b>Sumbu&nbsp;X</b>: berat karung dalam kg. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Batang harus menutupi kedua puncak dengan tinggi yang sama.',
      spec: (S, R) => { const b = histogram(R.flat, 30, 70, 80); return { h: 280, x: { min: 30, max: 70, lab: 'Berat karung (kg)', short: 'Berat' }, y: { lab: 'Kepadatan peluang' }, layers: [{ t: 'bars', name: 'Sampel keempat rantai', b }, { t: 'line', c: 'post', sw: 3, name: 'Posterior eksak', p: R.ex.points.filter((p, i) => i % 4 === 0 && p[0] >= 30 && p[0] <= 70) }] }; } },
  ],
  ukur: { rhat: ['R-hat', R => R.rhat, v => fmt(v, v < 1.1 ? 3 : 2), dekat(.02)], ess: ['ESS', R => R.ess, nilaiEss, sekitar(.2)], p: ['P(berat > 50 kg) dari sampel', R => R.p, v => pct(v, 0)] },
  efek: [
    { ubah: 'Semua rantai mulai di kanan', set: { awal: 'sama' }, lihat: ['rhat', 'p'], kenapa: 'R-hat dan ESS sama-sama lolos, padahal jawabannya salah: semua rantai terjebak di puncak yang sama. Diagnostik hanya bisa mendeteksi masalah jika titik awalnya menyebar.' },
    { ubah: 'Langkah besar: sd = 14', set: { sd: 14 }, lihat: ['ess', 'rhat'], kenapa: 'Usulan bisa langsung melompat dari satu puncak ke puncak lain. Banyak yang ditolak, tetapi keempat rantai akhirnya sepakat.' },
    { ubah: 'Selisih timbangan hanya 2 kg', set: { d: 2 }, lihat: ['rhat', 'ess'], kenapa: 'Kedua puncak menyatu. Masalahnya hilang karena bentuk posteriornya kini sederhana.' },
    { ubah: 'Iterasi dua kali lipat', set: { t: 8000 }, lihat: ['ess', 'rhat'], kenapa: 'Perpindahan antarpuncak terlalu jarang, sehingga menunggu lebih lama tidak banyak menolong. Yang perlu diubah adalah langkahnya atau modelnya.' },
  ],
  pseudo: `jalankan 4 rantai dari titik awal berbeda, masing-masing {t} iterasi, sd usulan {sd}
buang separuh awal, lalu belah tiap rantai menjadi dua

W ← rata-rata ragam di dalam tiap belahan
B ← N × ragam dari rata-rata belahan          # N = panjang belahan
R-hat ← √( ((N − 1)/N × W + B/N) / W )

ESS ← total sampel / (1 + 2 × jumlah autokorelasi)

jika R-hat ≥ 1,01 atau ESS < 400:
    jangan pakai hasilnya dulu; periksa jejak, langkah, dan modelnya`,
  catatan: 'Versi lengkap dalam package <code>posterior</code> lebih dulu mengubah sampel menjadi peringkat yang dinormalkan, supaya tahan terhadap nilai ekstrem. Pseudocode di atas menunjukkan intinya.',
  solusi: () => ({ langkah: ['Jalankan empat rantai dari 41, 47, 53, dan 59 kg dengan langkah 0,6. R-hat sekitar 1,75 dan ESS sekitar 6, jadi hasilnya belum boleh dipakai.', 'Tiru cara analis: semua rantai mulai di 57 kg. R-hat menjadi 1,01 dan ESS 472, sehingga tampak layak, dengan P(berat > 50 kg) = 100%. Padahal jawaban eksaknya 50%.', 'Perbesar langkah menjadi 14 kg, sejauh jarak antarpuncak. R-hat turun ke 1,01 dan ESS naik ke sekitar 650. P(berat > 50 kg) menjadi 56%, jauh lebih dekat ke 50%.', 'Karena R-hat masih tepat di sekitar ambang, jalankan lebih lama sebelum melaporkan angka akhir.'],
    jawab: 'Klaim “pasti 57 kg” keliru. Data mendukung 43 kg dan 57 kg sama kuat, dan rantai analis hanya melihat satu sisi. Tindakan yang masuk akal: timbang sekali lagi dengan timbangan ketiga.' }),
  kuis: [
    { q: 'R-hat = 1,00, tetapi keempat rantai dimulai dari titik yang sama. Apa kesimpulannya?', benar: 1, opsi: [
      ['Rantai pasti sudah konvergen', 'R-hat hanya menunjukkan bahwa rantainya sepakat. Rantai yang terjebak di tempat yang sama juga sepakat.'],
      ['Belum bisa disimpulkan, ulangi dengan titik awal menyebar', 'R-hat membandingkan rantai satu sama lain, bukan dengan kebenaran. Titik awal yang berjauhan memberi masalah kesempatan untuk terlihat.'],
      ['Modelnya salah', 'R-hat tidak menilai model. Model yang salah pun bisa punya R-hat 1,00.']] },
    { q: 'R-hat 1,00, tetapi ESS hanya 120. Apa yang sebaiknya dilakukan?', benar: 0, opsi: [
      ['Jalankan lebih lama atau perbaiki langkahnya', 'Rantainya sepakat, tetapi informasinya masih di bawah pedoman 400. Hasilnya masih mudah bergeser jika diulang.'],
      ['Langsung laporkan, karena R-hat sudah lolos', 'R-hat saja belum cukup. Dengan ESS 120, batas interval 95% masih kasar.'],
      ['Tambah data survei', 'ESS mengukur ketelitian hitungan. Data baru mengubah posteriornya, tetapi tidak membuat rantai ini lebih efisien.']] },
    { q: 'Dua rantai menetap di sekitar 43 kg, dua lagi di sekitar 57 kg. Apa yang akan terlihat?', benar: 2, opsi: [
      ['R-hat mendekati 1, karena tiap rantai tampak stabil', 'Stabil sendiri-sendiri belum cukup. R-hat membandingkan antar-rantai, dan di sini selisihnya besar.'],
      ['ESS di atas 400, karena sampelnya banyak', 'ESS ikut jatuh jika rantai tidak sepakat, sebanyak apa pun sampelnya.'],
      ['R-hat jauh di atas 1,01', 'Ragam gabungannya jauh lebih besar daripada ragam di dalam tiap rantai. Inilah keadaan awal di lab.']] },
  ],
},
/* ---------------------------------------------------------------- 11 */
{
  id: 'cek', grup: 'Pemodelan', nama: 'Memeriksa prior dan model', r: '09b_cek_model', tanya: 'Bagaimana tahu prior dan modelnya masuk akal?',
  cerita: `<p>Sebuah puskesmas melayani <b>${fmt(WARGA, 0)} warga</b>. Tiap pasien keracunan makanan memerlukan satu paket infus, dan stoknya cukup untuk <b>5 pasien per pekan</b>. Dalam 12 pekan terakhir, jumlah pasiennya ${K.pekan.slice(0, -1).join(', ')}, dan ${K.pekan.at(-1)}. Rata-ratanya ${fmt(mean(K.pekan), 0)} per pekan.</p><p>Seorang staf memakai model Poisson dan melaporkan bahwa stok itu kurang <b>${sering(kurang(false, 3, 1, 5))}</b>. Padahal dalam 12 pekan tadi saja sudah ${K.pekan.filter(v => v > 5).length} kali kurang. Layakkah laporannya dipercaya?</p>`,
  ide: `<p>Hitungan yang teliti tetap memberi jawaban keliru jika ${PRIOR} atau modelnya tidak masuk akal. Keduanya bisa diperiksa dengan alat yang sama, yaitu <b>data tiruan</b>. Suruh model mengarang data, lalu nilai karangannya.</p><div class="eq">prior predictive check: ${PRIOR} → data tiruan → cocok dengan akal sehat?<br>posterior predictive check: ${POST} → data tiruan → cocok dengan ${w('data', 'data asli')}?</div><p>Model Poisson menganggap pasien datang sendiri-sendiri, dengan rata-rata λ per pekan. Keracunan makanan sering datang berombongan, misalnya setelah satu hajatan. Distribusi binomial negatif mengizinkan itu lewat satu angka tambahan, k. Makin kecil k, makin bergerombol.</p><p>R-hat dan ESS di modul sebelumnya memeriksa hitungannya. Yang diperiksa di sini adalah modelnya.</p>`,
  kontrol: [
    { k: 'model', label: 'Model', opsi: [['poisson', 'Poisson'], ['nb', 'Binomial negatif']], val: 'poisson' },
    { k: 'pusat', label: 'Pusat prior λ', ket: 'Dugaan pasien per pekan sebelum melihat data', min: 0.3, max: 30, val: 3, ...logSlider(1) },
    { k: 's', label: 'Lebar prior', ket: 'Simpangan baku di skala log. Dengan 1, λ bisa sekitar 7 kali lebih kecil atau lebih besar', min: 0.1, max: 10, val: 1, ...logSlider(1) },
    { k: 'stok', label: 'Stok infus per pekan', min: 1, max: 15, step: 1, val: 5, fmt: v => fmt(v, 0) + ' paket' },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) {
    const nb = S.model === 'nb', M = pekan(nb), Q = countPosterior(M, S.pusat, S.s), r = rng(S.seed), r2 = rng(S.seed + 7e6);
    const semu = Array.from({ length: 4000 }, () => countDraw(S.pusat * Math.exp(S.s * r.n()), nb ? Math.exp(r.n()) : Infinity, r));
    return { Q, wadah: WADAH.map(b => ({ ...b, bagian: mean(semu.map(v => +(v >= b.lo && v < b.hi))) })), mustahil: mean(semu.map(v => +(v > WARGA))),
      kosong: Q.emptyFrom(6), ramai: Q.busiestFrom(9), kurang: Q.over(S.stok), tiruan: [1, 2, 3].map(() => replicateWeeks(M, Q.p, 12, r2)) };
  },
  angka(S, R) {
    const uji = ok => (ok ? ['ok', 'Lolos'] : ['no', 'Tidak lolos']), wajar = p => uji(p >= .05 && p <= .95);
    return [[pct(R.kurang), `peluang stok ${S.stok} paket kurang dalam sepekan`], [pct(R.mustahil), 'pekan tiruan dari prior dengan pasien melebihi jumlah warga', uji(R.mustahil < .01)], [pct(R.kosong), 'data tiruan dari posterior dengan 6 pekan kosong atau lebih', wajar(R.kosong)], [pct(R.ramai), 'data tiruan dari posterior dengan pekan teramai 9 pasien atau lebih', wajar(R.ramai)]];
  },
  kata(S, R) {
    const n = [R.kosong, R.ramai].filter(p => p >= .05 && p <= .95).length;
    return `${R.mustahil >= .01 ? `Menurut prior ini, ${pct(R.mustahil, 0)} pekan berisi pasien lebih banyak daripada seluruh warga. ` : ''}${n === 2 ? `Kedua ciri data asli biasa muncul di data tiruannya. Menurut model ini, stok ${S.stok} paket kurang ${sering(R.kurang)}.` : `${n ? 'Satu ciri lolos, satu lagi tidak' : 'Kedua ciri data asli jarang muncul di data tiruannya'}. Model ini belum bisa meniru datanya, jadi peluang ${pct(R.kurang)} belum layak dipakai.`}`;
  },
  grafik: [
    { judul: 'Pekan tiruan dari prior', full: true, baca: `<b>Sumbu&nbsp;X</b>: pasien dalam satu pekan tiruan. Skalanya berlipat, jadi jarak dari 1 ke 10 sama dengan jarak dari 10 ke 100. <b>Sumbu&nbsp;Y</b>: bagian dari 4.000 pekan tiruan. Data asli belum dipakai di sini. Tanyakan pada diri sendiri apakah pekan seperti ini mungkin terjadi di tempat dengan ${fmt(WARGA, 0)} warga.`,
      spec: (S, R) => ({ h: 270, x: { min: -1, max: 6.6, lab: 'Pasien dalam satu pekan tiruan', ticks: [[-.65, '0'], [0, '1'], [1, '10'], [2, '100'], [3, '1.000'], [Math.log10(WARGA), fmt(WARGA, 0)], [6, '1 juta']].map(([v, label]) => ({ v, label })) }, y: { lab: 'Bagian pekan (%)' },
        tip: x => { const b = R.wadah.find(q => x >= q.x0 && x < q.x1); return b && [['Pasien', b.nama], ['Bagian pekan', pct(b.bagian)]]; },
        table: () => ({ head: ['Pasien dalam sepekan', 'Bagian pekan tiruan'], rows: R.wadah.map(b => [b.nama, pct(b.bagian)]) }),
        layers: [[false, 'prior', 'Pekan tiruan dari prior'], [true, 'bad', 'Pasien lebih banyak daripada semua warga']].map(([lebih, c, name]) => ({ t: 'bars', c, name, o: .6, b: R.wadah.filter(b => b.lo >= WARGA === lebih).map(b => [b.x0, b.x1, 100 * b.bagian]) })).concat({ t: 'v', x: Math.log10(WARGA), label: 'semua warga' }) }) },
    { judul: 'Data asli di antara data tiruan', full: true, baca: '<b>Sumbu&nbsp;X</b>: pekan ke berapa. <b>Sumbu&nbsp;Y</b>: banyaknya pasien. Titik di garis dasar berarti tidak ada pasien pada pekan itu, dan garis putus-putus adalah stoknya. Tiga gambar abu-abu dikarang model setelah mempelajari data. Jika modelnya cocok, data asli tidak tampak berbeda sendiri. Tekan “Acak ulang” untuk melihat karangan lain.',
      spec(S, R) {
        const semua = [K.pekan, ...R.tiruan], max = 1.25 * Math.max(9, ...semua.flat());
        return semua.map((y, i) => ({ h: 170, title: i ? `Data tiruan ${i}` : 'Data asli', x: { min: .4, max: 12.6, lab: 'Pekan ke-', ticks: [1, 3, 5, 7, 9, 11].map(v => ({ v, label: v })) }, y: { min: 0, max, lab: 'Pasien' },
          tip: x => { const j = clamp(Math.round(x), 1, 12); return [['Pekan ke-', j], ['Pasien', y[j - 1]]]; },
          table: () => ({ head: ['Pekan ke-', 'Data asli', 'Tiruan 1', 'Tiruan 2', 'Tiruan 3'], rows: K.pekan.map((_, j) => [j + 1, ...semua.map(v => v[j])]) }),
          layers: [{ t: 'bars', c: i ? 'algo' : 'data', o: i ? .45 : .8, name: i ? 'Data tiruan dari posterior' : 'Data asli', b: y.map((v, j) => [j + .62, j + 1.38, v]) }, { t: 'dots', c: i ? 'algo' : 'data', r: 2.5, ring: false, p: y.flatMap((v, j) => (v ? [] : [[j + 1, 0]])) }, { t: 'h', y: S.stok }, { t: 'line', sw: 0, p: [[.6, max]], at: [.6, .86 * max], right: 1, label: i ? `Data tiruan ${i}` : 'Data asli' }] }));
      } },
    { judul: 'Seberapa biasa data asli menurut modelnya', full: true, baca: '<b>Sumbu&nbsp;X</b>: ciri yang diperiksa. Gambar pertama memeriksa banyaknya pekan kosong, gambar kedua pekan teramainya. <b>Sumbu&nbsp;Y</b>: seberapa sering data tiruan menghasilkan nilai itu. Batang gelap menghitung data tiruan yang nilainya sama dengan data asli atau lebih. Jika jumlahnya di bawah 5% atau di atas 95%, data asli terlalu aneh untuk model ini.',
      spec(S, R) {
        let c = 0; const ujung = Math.max(14, R.Q.busiest.findIndex(p => (c += p) > .97) + 1 || 60), table = () => ({ head: ['Nilai', 'Peluang untuk pekan kosong', 'Peluang untuk pekan teramai'], rows: R.Q.busiest.slice(0, ujung + 1).map((p, j) => [j, j < 13 ? pct(R.Q.empty[j]) : '–', pct(p)]) });
        return [['Pekan tanpa pasien, dari 12 pekan', R.Q.empty, 6, 12], ['Pasien di pekan teramai', R.Q.busiest, 9, ujung]].map(([lab, p, asli, hi]) => ({ h: 230, table, title: lab, x: { min: -.6, max: hi + .6, lab }, y: { lab: 'Data tiruan (%)', max: 125 * Math.max(...p.slice(0, hi + 1)) },
          tip: x => { const j = clamp(Math.round(x), 0, hi); return [[lab, j], ['Data tiruan', pct(p[j])], ['Sebanyak itu atau lebih', pct(1 - sum(p.slice(0, j)))]]; },
          layers: [[false, .28, 'Di bawah data asli'], [true, .8, 'Sama dengan data asli atau lebih']].map(([lebih, o, name]) => ({ t: 'bars', c: 'post', o, name, b: p.slice(0, hi + 1).map((v, j) => [j - .5, j + .5, 100 * v]).filter((_, j) => j >= asli === lebih) })).concat({ t: 'v', c: 'data', x: asli, label: `data asli: ${asli}` }) }));
      } },
    { judul: 'Jawabannya jika priornya lain', full: true, baca: '<b>Sumbu&nbsp;X</b>: pusat prior λ, dari 0,3 sampai 30 pasien per pekan. <b>Sumbu&nbsp;Y</b>: peluang stok kurang dalam sepekan. Garis yang datar berarti jawabannya tidak banyak bergantung pada pusat priornya. Jarak antara kedua garis menunjukkan pengaruh pilihan model.',
      spec(S, R) {
        const xs = seq(Math.log10(.3), Math.log10(30), 41), garis = nb => xs.map(x => [x, 100 * kurang(nb, 10 ** x, S.s, S.stok)]), a = garis(false), b = garis(true), asli = 100 * mean(K.pekan.map(v => +(v > S.stok)));
        return { h: 270, x: { min: xs[0], max: xs[40], lab: 'Pusat prior λ (pasien per pekan)', ticks: [.3, 1, 3, 10, 30].map(v => ({ v: Math.log10(v), label: fmt(v, v < 1 ? 1 : 0) })) }, y: { min: 0, max: Math.min(105, 1.2 * Math.max(asli, 5, ...a.concat(b).map(q => q[1]))), lab: 'Peluang stok kurang (%)' },
          tip: x => [['Pusat prior λ', fmt(10 ** x, 1)], ...[['Poisson', false], ['Binomial negatif', true]].map(([n, nb]) => [n, pct(kurang(nb, 10 ** x, S.s, S.stok))])],
          table: () => ({ head: ['Pusat prior λ', 'Poisson', 'Binomial negatif'], rows: [.3, 1, 3, 9, 15, 30].map(c => [fmt(c, 1), pct(kurang(false, c, S.s, S.stok)), pct(kurang(true, c, S.s, S.stok))]) }),
          layers: [{ t: 'line', c: 'post', sw: 2.5, dash: 1, name: 'Poisson', p: a }, { t: 'line', c: 'post', sw: 3, name: 'Binomial negatif', p: b }, { t: 'h', c: 'data', y: asli, name: 'Bagian pekan asli yang melebihi stok' }, { t: 'dots', r: 6, name: 'Pengaturan sekarang', p: [[Math.log10(S.pusat), 100 * R.kurang]] }] };
      } },
  ],
  ukur: { kurang: ['peluang stok kurang', R => R.kurang, v => pct(v), dekat(.01)], kosong: ['data tiruan dengan 6 pekan kosong atau lebih', R => R.kosong, v => pct(v), dekat(.02)], ramai: ['data tiruan dengan pekan teramai 9 pasien atau lebih', R => R.ramai, v => pct(v), dekat(.02)], mustahil: ['pekan tiruan yang melebihi jumlah warga', R => R.mustahil, v => pct(v), dekat(.01)] },
  efek: [
    { ubah: 'Ganti model ke binomial negatif', set: { model: 'nb' }, lihat: ['kurang', 'kosong', 'ramai'], kenapa: 'Model ini mengizinkan pasien datang bergerombol, sehingga pekan kosong dan pekan yang sangat ramai sama-sama lebih sering. Kedua ciri data asli kini biasa muncul di data tiruannya.' },
    { ubah: 'Prior sangat lebar: 10', set: { s: 10 }, lihat: ['kurang', 'mustahil'], kenapa: 'Data 12 pekan cukup untuk mengalahkan prior ini, jadi jawabannya hampir sama. Tetapi prior yang dikira netral itu menganggap pekan dengan pasien melebihi jumlah warga sebagai hal biasa. Jika datanya lebih sedikit, anggapan seperti itu bisa ikut terbawa ke jawabannya.' },
    { ubah: 'Prior yakin tetapi keliru: pusat 0,5 dan lebar 0,1', set: { pusat: 0.5, s: 0.1 }, lihat: ['kurang', 'kosong', 'ramai'], kenapa: 'Prior sesempit ini hampir tidak bergeser oleh data. Cek pekan kosong lolos, karena dugaan pasien yang sedikit memang menghasilkan banyak pekan kosong. Yang menangkap masalahnya adalah cek pekan teramai. Karena itu, periksa lebih dari satu ciri.' },
    { ubah: 'Prior lain yang wajar: pusat 9', set: { pusat: 9 }, lihat: ['kurang', 'ramai'], kenapa: 'Jawabannya tidak bergantung pada pilihan prior yang wajar, dan itu baik. Tetapi modelnya masih Poisson dan ceknya masih gagal. Jawaban yang stabil belum tentu benar.' },
  ],
  pseudo: `# 1. sebelum melihat data
ulangi 4.000 kali:
    λ ← exp( Normal(log {pusat}, {s}) )              # satu nilai dari prior
    tiruan ← satu pekan dari model {model}
jika banyak tiruan yang mustahil: perbaiki priornya

# 2. setelah melihat data
ulangi 10.000 kali:
    λ ← satu nilai dari posterior
    tiruan ← 12 pekan dari model {model}
    catat banyaknya pekan kosong dan pasien di pekan teramai
jika ciri data asli jarang muncul: ganti modelnya

# 3. baru menjawab
P(kurang) ← bagian pekan tiruan yang butuh lebih dari {stok} paket
ulangi dengan prior lain yang wajar, lalu laporkan kisarannya`,
  catatan: 'Untuk binomial negatif, k juga diberi prior: log k ~ Normal(0, 1). Di R, <code>pp_check()</code> dari <code>brms</code> menggambar langkah kedua, dan <code>sample_prior = \'only\'</code> menjalankan langkah pertama. Untuk model buatan sendiri, <code>ppc_stat()</code> dari <code>bayesplot</code> membandingkan satu ciri data asli dengan data tiruannya.',
  solusi(R) {
    const nb = p => kurang(true, 3, 1, p), cukup = seq(1, 50, 50).find(c => nb(c) < .05);
    return { langkah: ['Periksa priornya dulu, tanpa data. Pada keluaran R, simpangan 1 memberi pekan tiruan dengan median 3 pasien, dan 97,5% pekannya paling banyak 22 pasien. Itu masuk akal. Dengan simpangan 10, 17,3% pekannya melebihi 30.000 pasien.', 'Hitung posterior model Poisson, lalu buat 10.000 data tiruan. Pada keluaran R, hanya 1,1% yang punya 6 pekan kosong atau lebih, dan hanya 0,5% yang pekan teramainya mencapai 9 pasien. Data asli terlalu bergerombol untuk model ini, jadi peluang 2,2% tadi tidak layak dipakai.', 'Ganti modelnya dengan binomial negatif. Pada keluaran R, kedua ciri itu muncul di 47,2% dan 51,3% data tiruan, dan peluang stok kurang menjadi 13,4%.', 'Coba prior lain yang wajar. Pada keluaran R, pusat 1 memberi 10,3% dan pusat 9 memberi 17,5%. Angkanya bergeser, tetapi keputusannya sama.'],
      jawab: `Laporan itu tidak layak dipercaya. Stok 5 paket kurang ${sering(nb(5))}, padahal model Poisson menyebut ${sering(R.kurang)}. Supaya peluangnya di bawah 5%, sediakan ${cukup} paket. Datanya baru 12 pekan, jadi terus catat dan hitung ulang.` };
  },
  kuis: [
    { q: 'Seorang teman memakai prior yang sangat lebar supaya netral. Data tiruannya sering berisi jutaan pasien. Apa artinya?', benar: 1, opsi: [
      ['Priornya aman, karena data akan menghapus pengaruhnya', 'Itu hanya terjadi jika datanya cukup banyak. Dengan sedikit data, nilai yang mustahil ikut mendapat peluang.'],
      ['Priornya menganggap kejadian mustahil sebagai hal biasa', 'Prior yang lebar juga membawa anggapan. Data tiruan memperlihatkannya dalam satuan yang bisa dinilai, yaitu jumlah pasien.'],
      ['Komputernya salah menghitung', 'Hitungannya benar. Yang perlu diperbaiki adalah prior yang dimasukkan.']] },
    { q: 'Ciri data asli biasa muncul di data tiruan dari posterior. Apa yang boleh disimpulkan?', benar: 2, opsi: [
      ['Modelnya benar', 'Model lain juga bisa lolos. Cek ini bisa menunjukkan ketidakcocokan, tetapi tidak bisa membuktikan bahwa modelnya benar.'],
      ['Algoritmanya sudah konvergen', 'Itu diperiksa dengan R-hat dan ESS. Data tiruan menilai modelnya.'],
      ['Modelnya belum terbukti salah untuk ciri yang diperiksa', 'Ciri lain, misalnya pola musiman, bisa saja tidak tertiru. Pilih ciri yang penting untuk keputusannya.']] },
    { q: 'Data tiruan dari posterior hampir tidak pernah menyerupai data asli. Apa langkah berikutnya?', benar: 0, opsi: [
      ['Cari model yang bisa meniru ciri yang hilang', 'Ketidakcocokannya menunjukkan apa yang kurang. Di kasus ini, modelnya perlu mengizinkan pasien datang bergerombol.'],
      ['Tambah iterasi MCMC', 'Iterasi tambahan membuat hitungannya lebih teliti, tetapi modelnya tetap tidak cocok.'],
      ['Buang pekan yang terlalu ramai', 'Pekan ramai itulah yang menghabiskan stok. Membuangnya membuat model tampak cocok, sedangkan risikonya tersembunyi.']] },
  ],
},
/* ---------------------------------------------------------------- 12 */
{
  id: 'hierarki', grup: 'Pemodelan', nama: 'Model hierarkis', r: '10_hierarkis', tanya: 'Bagaimana daerah bersampel kecil meminjam kekuatan dari daerah lain?',
  cerita: `<p>Kabupaten ingin memprioritaskan kecamatan termiskin. Survei mencakup sepuluh kecamatan dengan ukuran sampel sangat berbeda. Kecamatan <b>Sukamaju</b> tercatat miskin <b>33,3%</b>, tertinggi dari semuanya, tetapi angka itu hanya berasal dari <b>12 rumah tangga</b>.</p><p>Layakkah Sukamaju langsung ditempatkan di urutan pertama? <small>Data ini fiktif. Standard error-nya sudah dihaluskan dengan proporsi gabungan, karena SE langsung dari sampel sekecil itu tidak stabil.</small></p>`,
  ide: `<p>Ada dua pilihan ekstrem: percaya pada tiap angka apa adanya, atau menganggap semua kecamatan sama. Model hierarkis mengambil jalan tengah: tiap angka ditarik ke arah rata-rata, dan datanya sendiri yang menentukan seberapa jauh. Tarikan ini disebut <i>shrinkage</i>.</p><div class="eq">${w('data', 'y langsungᵢ')} ~ Normal(θᵢ, SEᵢ) &nbsp; ${w('prior', 'θᵢ')} ~ Normal(μ, τ)<br>${w('post', 'estimasiᵢ')} = γᵢ × yᵢ + (1 − γᵢ) × μ, dengan γᵢ = τ² ÷ (τ² + SEᵢ²)</div><p>τ (tau) adalah keragaman antarkecamatan yang sebenarnya. Ini bentuk paling sederhana dari model Fay–Herriot dalam <i>small area estimation</i>; dengan kovariat, μ diganti menjadi xᵢβ.</p>`,
  kontrol: [
    { k: 'mode', label: 'Cara memperlakukan τ', opsi: [['rata', 'Bayes penuh'], ['tetap', 'Pilih sendiri']], val: 'rata' },
    { k: 'tau', label: 'τ, keragaman antarkecamatan', ket: 'Berlaku jika dipilih sendiri', min: 0, max: 30, step: 0.1, val: 3.4, fmt: v => fmt(v, 1), mati: S => S.mode === 'rata' },
    { k: 'k', label: 'Pengali standard error', ket: 'Di atas 1 = data makin tidak teliti', min: 0.2, max: 3, step: 0.1, val: 1, fmt: v => '× ' + fmt(v, 1) },
    { k: 'y1', label: 'Angka langsung Sukamaju', min: 0, max: 80, step: 0.1, val: 33.3, fmt: v => fmt(v, 1) + '%' },
  ],
  hitung(S) {
    const y = [S.y1, ...K.kecY.slice(1)], se = K.kecSe.map(s => s * S.k), hb = hierarchicalBayes(y, se);
    if (S.mode === 'rata') return { y, se, ...hb, curve: hb.curve, pakai: hb.tau };
    const f = shrink(Math.max(S.tau, 1e-6), y, se);
    return { y, se, ...f, sd: f.v.map(Math.sqrt), curve: hb.curve, pakai: S.tau };
  },
  angka: (S, R) => { const o = R.theta.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])[0]; return [[fmt(R.theta[0], 1) + '%', `estimasi Sukamaju (langsung: ${fmt(R.y[0], 1)}%)`], [pct(R.gamma[0], 0), 'bobot data Sukamaju (γ)'], [fmt(R.pakai, 1), S.mode === 'rata' ? 'rata-rata posterior τ' : 'τ yang dipakai'], [K.kec[o[1]], `estimasi tertinggi, ${fmt(o[0], 1)}% ± ${fmt(R.sd[o[1]], 1)}`]]; },
  kata: (S, R) => S.mode === 'tetap' && S.tau < .15 ? 'τ = 0 berarti semua kecamatan dianggap identik. Perbedaan yang mungkin nyata ikut terhapus.' : S.mode === 'tetap' && S.tau > 20 ? 'τ sangat besar berarti kecamatan dianggap tidak ada hubungannya. Estimasi kembali ke angka langsung beserta semua derau sampel kecilnya.' : `Sukamaju, dengan 12 rumah tangga, ditarik ${fmt(Math.abs(R.y[0] - R.theta[0]), 1)} poin ke arah rata-rata. Padang Luas, dengan 200 rumah tangga, hanya bergeser ${fmt(Math.abs(R.y[9] - R.theta[9]), 1)} poin.`,
  grafik: [
    { judul: 'Dari angka langsung ke estimasi hierarkis', full: true, baca: '<b>Sumbu&nbsp;X</b>: persentase rumah tangga miskin. <b>Sumbu&nbsp;Y</b>: kecamatan, diurutkan dari sampel terkecil di atas; n adalah banyaknya rumah tangga. Garis penghubung menunjukkan seberapa jauh estimasi ditarik.',
      spec(S, R) {
        const yy = i => 10 - i, hi = Math.max(42, S.y1 + 4);
        return { h: 420, x: { min: 0, max: hi, lab: 'Persentase rumah tangga miskin (%)' }, y: { min: .4, max: 10.8, lab: 'Kecamatan (banyak sampel)', wide: 150, ticks: K.kec.map((n, i) => ({ v: yy(i), label: `${n} (${K.kecN[i]})` })) },
          tip: (x, y) => { const i = clamp(10 - Math.round(y), 0, 9); return [['Kecamatan', K.kec[i]], ['Sampel', K.kecN[i] + ' rumah tangga'], ['Langsung', `${fmt(R.y[i], 1)}% (SE ${fmt(R.se[i], 1)})`], ['Hierarkis', `${fmt(R.theta[i], 1)}% (sd ${fmt(R.sd[i], 1)})`]]; },
          table: () => ({ head: ['Kecamatan', 'n', 'Langsung (%)', 'SE', 'Hierarkis (%)', 'sd', 'Bobot data'], rows: K.kec.map((n, i) => [n, K.kecN[i], fmt(R.y[i], 1), fmt(R.se[i], 1), fmt(R.theta[i], 1), fmt(R.sd[i], 1), pct(R.gamma[i], 0)]) }),
          layers: [{ t: 'v', c: 'prior', x: R.mu, name: 'Rata-rata umum μ' }, { t: 'segs', p: R.y.map((v, i) => [v, yy(i), R.theta[i], yy(i)]), o: .5, sw: 2 }, { t: 'dots', c: 'data', r: 5, name: 'Angka langsung', p: R.y.map((v, i) => [v, yy(i)]) }, { t: 'dots', c: 'post', r: 5, name: 'Estimasi hierarkis', p: R.theta.map((v, i) => [v, yy(i)]) }] };
      } },
    { judul: 'Nilai τ yang didukung data', baca: '<b>Sumbu&nbsp;X</b>: τ, keragaman antarkecamatan dalam poin persen. <b>Sumbu&nbsp;Y</b>: kepadatan peluang. Bayes penuh merata-ratakan semua nilai ini, bukan memilih satu.',
      spec: (S, R) => ({ h: 260, x: { min: 0, max: 30, lab: 'τ, keragaman antarkecamatan (poin)', short: 'τ' }, y: { lab: 'Kepadatan peluang' }, layers: [{ t: 'line', c: 'prior', name: 'Prior τ', p: line(t => 2 * normPdf(t, 0, 10), 0, 30, 101) }, { t: 'line', c: 'post', sw: 3, fill: .12, name: 'Posterior τ', p: R.curve.filter((p, i) => i % 3 === 0 && p[0] <= 30) }, { t: 'v', x: R.pakai, label: S.mode === 'rata' ? 'rata-rata' : 'τ dipakai' }] }) },
    { judul: 'Bobot data menurut ketelitiannya', baca: '<b>Sumbu&nbsp;X</b>: standard error angka langsung. <b>Sumbu&nbsp;Y</b>: γ, bagian estimasi yang berasal dari data kecamatan itu sendiri. Titik adalah kesepuluh kecamatan.',
      spec(S, R) { const hi = Math.max(12, R.se[0] * 1.1), p = R.se.map((s, i) => [s, R.gamma[i]]); return { h: 260, x: { min: 0, max: hi, lab: 'Standard error (poin persen)' }, y: { min: 0, max: 1, lab: 'γ, bobot data sendiri' }, tip: x => { const i = R.se.reduce((a, s, j) => (Math.abs(s - x) < Math.abs(R.se[a] - x) ? j : a), 0); return [['Kecamatan', K.kec[i]], ['SE', fmt(R.se[i], 1)], ['Bobot data', pct(R.gamma[i], 0)]]; }, layers: [{ t: 'line', p: [...p].reverse(), o: .5 }, { t: 'dots', c: 'post', r: 5, name: 'Kecamatan', p }] }; } },
  ],
  ukur: { est: ['estimasi Sukamaju', R => R.theta[0], v => fmt(v, 1) + '%', dekat(1)], bobot: ['bobot data Sukamaju', R => R.gamma[0], v => pct(v, 0), dekat(.03)], tau: ['τ', R => R.pakai, v => fmt(v, 1) + ' poin'] },
  efek: [
    { ubah: 'τ = 0, semua dianggap sama', set: { mode: 'tetap', tau: 0 }, lihat: ['est'], kenapa: 'Semua estimasi jatuh ke rata-rata umum. Ini disebut penggabungan penuh.' },
    { ubah: 'τ = 30, semua dianggap terpisah', set: { mode: 'tetap', tau: 30 }, lihat: ['est'], kenapa: 'Hampir tidak ada tarikan. Kecamatan bersampel kecil kembali tampak ekstrem.' },
    { ubah: 'Survei lebih teliti: SE × 0,2', set: { k: 0.2 }, lihat: ['est', 'bobot'], kenapa: 'Data cukup kuat untuk berdiri sendiri, sehingga tarikan otomatis mengecil.' },
    { ubah: 'Sukamaju tercatat 80%', set: { y1: 80 }, lihat: ['bobot', 'tau'], kenapa: 'Satu nilai ekstrem membuat τ membesar, sehingga tarikan untuk <i>semua</i> kecamatan melemah. Periksa datanya, atau pakai efek acak berekor tebal.' },
  ],
  pseudo: `# cara: {mode};  τ = {tau} jika dipilih sendiri
untuk setiap nilai τ di grid:
    bobotᵢ ← 1 / (SEᵢ² + τ²)
    μ      ← Σ bobotᵢ·yᵢ / Σ bobotᵢ
    γᵢ     ← τ² / (τ² + SEᵢ²)
    θᵢ(τ)  ← γᵢ·yᵢ + (1 − γᵢ)·μ
    p(τ)   ← prior(τ) × likelihood(y | τ)

normalkan p(τ) supaya jumlahnya 1
estimasiᵢ ← Σ p(τ) × θᵢ(τ)                 # rata-rata atas semua τ`,
  catatan: 'SE dianggap diketahui, seperti lazimnya pada model tingkat area.',
  solusi(R) {
    const o = R.theta.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    return { langkah: [`Hitung keragaman antarkecamatan. Rata-rata posterior τ adalah ${fmt(R.tau, 1)} poin, jauh lebih kecil daripada SE Sukamaju (10,2 poin).`, `Karena itu data Sukamaju hanya mendapat bobot sekitar ${pct(R.gamma[0], 0)}, sedangkan Padang Luas ${pct(R.gamma[9], 0)}.`, `Estimasi Sukamaju turun dari 33,3% menjadi <b>${fmt(R.theta[0], 1)}%</b>, dengan simpangan ${fmt(R.sd[0], 1)} poin.`, `Tiga teratas kini ${o.slice(0, 3).map(([v, i]) => `${K.kec[i]} (${fmt(v, 1)}%)`).join(', ')}. Selisihnya jauh lebih kecil daripada ketidakpastiannya. Stan memberi angka yang sama sampai galat Monte Carlo.`],
      jawab: `Sukamaju masih di urutan teratas, tetapi hampir seri dengan ${K.kec[o[1][1]]} dan ${K.kec[o[2][1]]}. Angka 33,3% tidak layak menjadi dasar anggaran. Tambahkan sampel atau kovariat sebelum menetapkan peringkat.` };
  },
  kuis: [
    { q: 'Dua kecamatan sama-sama tercatat 30%. Yang satu dari 12 rumah tangga, yang lain dari 200. Mana yang lebih kuat ditarik ke rata-rata?', benar: 0, opsi: [
      ['Yang 12 rumah tangga', 'Sampel kecil berarti SE besar, sehingga γ kecil dan estimasinya lebih banyak meminjam dari kecamatan lain.'],
      ['Yang 200 rumah tangga', 'Sampel besar berarti SE kecil, sehingga datanya sendiri mendapat bobot lebih besar dan tarikannya lebih lemah.'],
      ['Sama kuat', 'Angkanya sama, tetapi ketelitiannya berbeda. Kekuatan tarikan ditentukan oleh SE.']] },
    { q: 'Data menunjukkan τ mendekati 0. Apa yang terjadi pada estimasi tiap kecamatan?', benar: 1, opsi: [
      ['Kembali ke angka langsungnya', 'Itu terjadi jika τ sangat besar, saat kecamatan dianggap tidak saling berhubungan.'],
      ['Mendekati rata-rata umum', 'τ kecil berarti kecamatan-kecamatan itu mirip. Perbedaan angka langsungnya dianggap kebetulan, sehingga estimasinya menyatu.'],
      ['Menjadi nol', 'τ mengukur keragaman antarkecamatan. Jika nol, semuanya sama, dan estimasinya berada di rata-rata umum.']] },
    { q: 'Mengapa estimasi Sukamaju lebih rendah daripada angka langsungnya?', benar: 2, opsi: [
      ['Warga Sukamaju sebenarnya lebih sejahtera', 'Model tidak tahu hal lain tentang Sukamaju. Yang dipertimbangkan hanya seberapa teliti angkanya.'],
      ['Survei di Sukamaju keliru', 'Surveinya tidak dianggap keliru. Sampel sekecil itu memang mudah menghasilkan angka ekstrem.'],
      ['Angka setinggi itu dari 12 rumah tangga bisa muncul karena kebetulan', 'Model menarik angka ekstrem ke arah rata-rata, sesuai dengan ketidaktelitiannya.']] },
  ],
},
];

// One question for every method. Built like a module, but without pseudocode, history or questions.
const CARA = [
  { id: 'grid', nama: 'Grid', pendek: 'Grid', baca: (S, R) => `Prior × likelihood dihitung di ${fmt(R.N, 0)} titik berjarak sama, lalu dibagi totalnya.` },
  { id: 'direct', nama: 'Sampel langsung', pendek: 'Sampel langsung', baca: (S, R) => `${fmt(R.N, 0)} angka acak diambil langsung dari Beta(${R.a}, ${R.b}).` },
  { id: 'importance', nama: 'Importance sampling', pendek: 'Importance', baca: (S, R, c) => `${fmt(R.N, 0)} angka acak diambil dari prior, lalu diberi bobot sesuai likelihood. Nilainya setara dengan ${nilaiEss(c.ess)} sampel bebas.` },
  { id: 'laplace', nama: 'Laplace', pendek: 'Laplace', baca: () => 'Kurva normal diletakkan di puncak posterior pada skala logit, lalu digambar lagi pada skala θ. Cara ini tidak memakai N.' },
  { id: 'metropolis', nama: 'Metropolis–Hastings', pendek: 'Metropolis', baca: (S, R, c) => `${fmt(R.N, 0)} langkah setelah 100 langkah pemanasan. Langkah yang berurutan mirip satu sama lain, sehingga nilainya setara dengan ${nilaiEss(c.ess)} sampel bebas.` },
  { id: 'hmc', nama: 'Hamiltonian Monte Carlo', pendek: 'HMC', baca: (S, R, c) => `Juga ${fmt(R.N, 0)} langkah setelah pemanasan, tetapi dipandu gradien. Nilainya setara dengan ${nilaiEss(c.ess)} sampel bebas${c.ess > 1.05 * R.N ? ', lebih banyak daripada langkahnya, karena langkah yang berurutan cenderung jatuh di sisi yang berlawanan' : ''}.` },
];
const poin = (v, d = 1) => fmt(100 * v, d) + ' poin', bertanda = v => (v > 0 ? '+' : '') + fmt(100 * v, Math.abs(v) < .001 ? 2 : 1);
const tumpuk = (x, w, n) => { const b = Array(n).fill(0); x.forEach((v, i) => { b[Math.min(n - 1, Math.floor(v * n))] += w ? w[i] : 1 / x.length; }); return b.map((v, i) => [i / n, (i + 1) / n, v * n]); };
const SATU = {
  id: 'semua', nama: 'Satu soal, semua cara', r: '11_satu_soal', tanya: 'Apakah semua algoritma menemukan posterior yang sama?',
  cerita: `<p>Tiap modul punya ceritanya sendiri, sehingga hasilnya sulit dibandingkan. Di sini semua cara mengerjakan <b>soal yang sama</b>, yaitu soal desa di modul <a href="#beta">Prior ke posterior</a>. Dari 20 rumah tangga, 9 tidak punya sanitasi layak, dan priornya Beta(2, 8). Berapa peluang bahwa proporsi di seluruh desa melebihi 30%?</p><p>Soal ini dipilih karena ada rumusnya. Setiap cara bisa dinilai dari seberapa jauh jawabannya meleset dari rumus itu.</p>`,
  ide: `<p>Semuanya mencari ${POST} yang sama, yaitu ${PRIOR} dikali ${LIK}. Yang berbeda adalah apa yang mereka perlukan, dan dari mana galatnya berasal.</p><div class="eq">${POST} = Beta(2 + 9, 8 + 11) = Beta(11, 19)<br>P(θ > 30%) = luas posterior di atas 30%</div><p>Grid dan Laplace tidak memakai angka acak, jadi hasilnya selalu sama jika diulang. Empat cara lain memakai angka acak, jadi hasilnya bergeser sedikit setiap kali diulang.</p><p>Gibbs sampling tidak ikut. Jika parameternya hanya satu, Gibbs sama saja dengan sampel langsung.</p>`,
  kontrol: [
    { k: 'N', label: 'N, banyak titik atau sampel', ket: 'Sama untuk semua cara, kecuali Laplace', min: 10, max: 10000, val: 1000, ...logSlider(0) },
    { k: 'y', label: 'Tanpa sanitasi layak', ket: 'Dari 20 rumah tangga', min: 0, max: 20, step: 1, val: 9, fmt: v => fmt(v, 0) },
    { k: 'seed', acak: true, val: 1 },
  ],
  hitung(S) {
    const N = Math.round(S.N), P = sharedProblem(S.y, 20, .3, N, S.seed), cara = CARA.map(c => ({ ...c, ...P[c.id], lazim: P[c.id].se, selisih: P[c.id].p - P.exact })), p = cara.map(c => c.p);
    return { ...P, N, cara, min: Math.min(...p), max: Math.max(...p) };
  },
  angka: (S, R) => [[pct(R.exact), 'jawaban eksak dari rumus'], [`${fmt(100 * R.min, 1)}–${pct(R.max)}`, 'rentang keenam jawaban'], [poin(R.direct.se), 'galat baku sampel langsung'], [poin(Math.abs(R.laplace.p - R.exact)), 'selisih Laplace, tidak bergantung pada N']],
  kata(S, R) {
    if (R.importance.ess < Math.min(100, R.N / 10)) return `Prior dan data bertentangan. Importance sampling di sini mengambil sampelnya dari prior, dan hanya sedikit yang jatuh di daerah posterior: ${fmt(R.N, 0)} sampel setara dengan ${nilaiEss(R.importance.ess)} sampel bebas. Cara lain tidak terganggu.`;
    return `Keenam cara menjawab ${pct(R.min)} sampai ${pct(R.max)}, sedangkan rumusnya memberi ${pct(R.exact)}. ${R.N < 100 ? 'Dengan N sekecil ini, hampir semuanya masih kasar. Naikkan N dan lihat jawabannya merapat.' : R.N < 3000 ? 'Tekan “Acak ulang” untuk melihat jawaban mana yang bergeser dan mana yang tetap.' : 'Dengan N sebesar ini, yang tidak ikut membaik adalah Laplace, karena galatnya berasal dari bentuk kurvanya.'}`;
  },
  grafik: [
    { judul: 'Enam jawaban untuk pertanyaan yang sama', full: true, baca: '<b>Sumbu&nbsp;X</b>: peluang bahwa proporsinya di atas 30%. <b>Sumbu&nbsp;Y</b>: cara menghitungnya. Titik adalah jawaban tiap cara. Untuk cara yang memakai angka acak, garisnya memuat sekitar 95% jawaban jika hitungannya diulang. Untuk grid, garisnya menunjukkan meleset terjauh. Laplace tidak punya garis, karena jawabannya selalu sama.<br>Enam gambar berikutnya memakai sumbu yang sama. <b>Sumbu&nbsp;X</b>: θ, proporsi rumah tangga tanpa sanitasi layak. <b>Sumbu&nbsp;Y</b>: kepadatan peluang.',
      spec(S, R) {
        const jauh = Math.max(.15, 1.15 * Math.max(...R.cara.map(c => Math.abs(c.selisih)))), min = Math.max(0, R.exact - jauh), max = Math.min(1, R.exact + jauh), ujung = (c, t) => 100 * clamp(R.exact + t * (c.id === 'grid' ? 1 : 1.96) * c.lazim, 0, 1);
        return { h: 310, x: { min: 100 * min, max: 100 * max, lab: 'P(θ > 30%), dalam persen' }, y: { min: .4, max: 6.6, lab: 'Cara', wide: 172, ticks: R.cara.map((c, i) => ({ v: 6 - i, label: `${c.pendek} <tspan style="fill:var(--ink);font-weight:600">${pct(c.p)}</tspan>` })) },
          tip: (x, y) => { const c = R.cara[clamp(6 - Math.round(y), 0, 5)]; return [['Cara', c.nama], ['Jawaban', pct(c.p)], ['Meleset', bertanda(c.selisih) + ' poin'], ...(c.lazim ? [[c.id === 'grid' ? 'Meleset terjauh' : 'Galat baku', poin(c.lazim, c.lazim < .001 ? 2 : 1)]] : [])]; },
          table: () => ({ head: ['Cara', 'P(θ > 30%)', 'Meleset (poin)', 'Meleset yang lazim (poin)', 'Setara sampel bebas'], rows: [['Rumus', pct(R.exact), '0', '0', '–'], ...R.cara.map(c => [c.nama, pct(c.p), bertanda(c.selisih), c.id === 'laplace' ? 'selalu sama' : (c.id === 'grid' ? 'paling jauh ' : '± ') + fmt(100 * c.lazim, c.lazim < .001 ? 2 : 1), c.ess ? nilaiEss(c.ess) : '–'])] }),
          layers: [{ t: 'v', c: 'post', x: 100 * R.exact, name: 'Jawaban eksak dari rumus' }, { t: 'segs', sw: 4, o: .35, name: 'Kisaran jika diulang', p: R.cara.flatMap((c, i) => (c.lazim ? [[ujung(c, -1), 6 - i, ujung(c, 1), 6 - i]] : [])) }, { t: 'dots', r: 6, name: 'Jawaban tiap cara', p: R.cara.map((c, i) => [100 * c.p, 6 - i]) }] };
      } },
    ...CARA.map((c, i) => ({ judul: c.nama, baca: (S, R) => { const q = R.cara[i]; return `${c.baca(S, R, q)} Jawabannya ${pct(q.p)}.`; },
      spec(S, R) {
        const q = R.cara[i], top = betaPdf(clamp((R.a - 1) / (R.a + R.b - 2), .001, .999), R.a, R.b), sampel = b => ({ t: 'bars', o: .4, name: q.id === 'importance' ? 'Sampel yang sudah diberi bobot' : 'Sampel', b });
        const hasil = q.id === 'grid' ? { ...(R.N > 80 ? { t: 'line', sw: 3, fill: .15 } : { t: 'stems' }), name: 'Titik grid', p: q.x.map((x, j) => [x, q.w[j] * (R.N - 1)]).filter((_, j) => j % Math.ceil(R.N / 250) === 0) } : q.id === 'laplace' ? { t: 'line', sw: 3, fill: .15, name: 'Kurva Laplace', p: line(x => (x > 0 && x < 1 ? normPdf(logit(x), q.peak, q.sd) / (x * (1 - x)) : 0), 0, 1) } : sampel(tumpuk(q.x, q.w, 20));
        return { h: 220, x: { min: 0, max: 1, lab: 'θ, proporsi di desa', short: 'θ', ticks: [0, .25, .5, .75, 1].map(v => ({ v, label: pct(v, 0) })) }, y: { min: 0, max: 1.6 * top, lab: 'Kepadatan peluang' }, layers: [hasil, { t: 'line', c: 'post', sw: 2.5, name: 'Posterior eksak', p: line(x => betaPdf(x, R.a, R.b), 0, 1) }, { t: 'v', x: .3, label: 'batas 30%' }] };
      } })),
  ],
  ukur: { laplace: ['selisih Laplace dari jawaban eksak', R => Math.abs(R.laplace.p - R.exact), v => poin(v), dekat(.002)], galat: ['galat baku sampel langsung', R => R.direct.se, v => poin(v), sekitar(.2)], grid: ['meleset terjauh grid', R => R.grid.se, v => poin(v, v < .001 ? 2 : 1), sekitar(.2)], is: ['sampel efektif importance sampling', R => R.importance.ess, nilaiEss, sekitar(.2)] },
  efek: [
    { ubah: 'Laplace dengan N sepuluh kali lipat: 10.000', set: { N: 10000 }, lihat: ['laplace'], kenapa: 'Laplace tidak memakai titik atau sampel, jadi N tidak berpengaruh. Galatnya berasal dari bentuk kurva normal yang tidak persis sama dengan posterior, dan baru mengecil jika datanya bertambah.' },
    { ubah: 'Sampel langsung dengan N sepuluh kali lipat: 10.000', set: { N: 10000 }, lihat: ['galat', 'grid'], soal: { q: R0 => `Galat baku sekarang ${poin(R0.direct.se)}. Setelah diubah, galatnya menjadi kira-kira:`, opsi: ['Sepersepuluh', 'Sepertiga', 'Separuh'], benar: (R, R0) => [.1, 1 / 3, .5].reduce((a, v, i, z) => (Math.abs(R.direct.se / R0.direct.se - v) < Math.abs(R.direct.se / R0.direct.se - z[a]) ? i : a), 0) }, kenapa: 'Galat dari angka acak mengecil menurut akar dari N, dan akar dari 10 sekitar 3,2. Galat grid mengecil sebanding dengan N, sehingga grid lebih cepat teliti selama parameternya sedikit.' },
    { ubah: 'Data bertentangan dengan prior: 18 dari 20', set: { y: 18 }, lihat: ['is'], kenapa: 'Prior menduga sekitar 20%, sedangkan datanya 90%. Sampel dari prior hampir tidak pernah jatuh di daerah posterior, sehingga jawabannya bertumpu pada segelintir sampel.' },
    { ubah: 'N hanya 20', set: { N: 20 }, lihat: ['laplace', 'galat', 'grid'], soal: { q: () => 'Dengan 20 titik atau sampel, cara mana yang biasanya paling dekat dengan jawaban eksak?', opsi: ['Laplace', 'Grid', 'Sampel langsung'], benar: R => [Math.abs(R.laplace.p - R.exact), R.grid.se, R.direct.se].reduce((a, v, i, z) => (v < z[a] ? i : a), 0) }, kenapa: 'Laplace hanya perlu mencari puncak dan mengukur lengkungannya, jadi hasilnya tidak bergantung pada N. Cara lain masih kasar jika N sekecil ini. Begitu N besar, urutannya berbalik.' },
  ],
  solusi: R => ({ langkah: [`Hitung dengan rumus. Posteriornya Beta(11, 19), dan <code>pbeta()</code> memberi P(θ > 30%) = <b>${pct(R.exact)}</b>.`, 'Jalankan cara lain, masing-masing dengan 10.000 titik atau sampel. Pada keluaran R, jawabannya berada di antara 76,4% dan 78,6%.', 'Bandingkan galatnya. Pada keluaran R, grid hanya meleset 0,01 poin, dan keempat cara yang memakai angka acak meleset 0,3 sampai 0,7 poin. Jika diulang tanpa <code>set.seed()</code>, galat keempatnya akan berubah.', 'Pada keluaran R, Laplace meleset 1,6 poin. Selisih ini tidak mengecil jika N ditambah.'],
    jawab: `Semua cara menemukan posterior yang sama: peluangnya sekitar ${pct(R.exact, 0)}. Untuk satu parameter, rumus atau grid sudah cukup. MCMC baru diperlukan ketika parameternya banyak, karena rumusnya sering tidak ada dan grid menjadi terlalu mahal.` }),
};

const PILIH = {
  tabel: [
    ['Rumus konjugat', 'Model sederhana, misalnya proporsi atau rata-rata', 'Terikat pada pasangan prior dan likelihood tertentu', '<code>pbeta()</code>, <code>qgamma()</code>', 'beta'],
    ['Grid', 'Satu atau dua parameter, prior bentuk apa pun', 'Biaya berlipat di setiap parameter tambahan', 'base R', 'grid'],
    ['Sampel langsung (Monte Carlo)', 'Pertanyaan apa pun tentang posterior yang bentuknya dikenal, misalnya Beta', 'Perlu fungsi pengambil sampelnya', '<code>rbeta()</code>, <code>rgamma()</code>', 'sampel'],
    ['Importance sampling', 'Mengganti prior tanpa mengulang komputasi, validasi silang', 'Gagal jika proposal jauh dari posterior', '<code>loo</code>', 'importance'],
    ['Laplace dan INLA', 'Data banyak, atau model spasial dan efek acak yang besar', 'Kurang teliti untuk posterior yang sangat condong', '<code>INLA</code>', 'laplace'],
    ['Metropolis–Hastings', 'Belajar, atau model yang tidak punya gradien', 'Lambat jika parameternya banyak', 'tulis sendiri', 'metropolis'],
    ['Gibbs', 'Distribusi bersyaratnya diketahui, atau ada parameter diskret', 'Lambat jika parameter berkorelasi kuat', '<code>rjags</code>, <code>nimble</code>', 'gibbs'],
    ['HMC dan NUTS', 'Pilihan umum untuk model dengan parameter kontinu', 'Perlu gradien; parameter diskret harus dijumlahkan habis', '<code>cmdstanr</code>, <code>brms</code>', 'hmc'],
  ],
};
