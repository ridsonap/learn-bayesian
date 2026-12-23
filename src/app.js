/* Page shell: navigation, controls, live updates, guesses, questions. */
const RSRC = JSON.parse(document.getElementById('rsrc').textContent);
const app = document.getElementById('isi'), nav = document.getElementById('nav'), pick = document.getElementById('pick');
const STATE = {}, TEPAT = {}, KUNCI_LS = 'belajar-bayes-lulus';
let lulus = new Set(), redraw = () => {}, timer = null;
try { lulus = new Set(JSON.parse(localStorage.getItem(KUNCI_LS) || '[]')); } catch { /* storage may be blocked */ }

const nilai = (c, v) => (c.opsi ? c.opsi.find(o => o[0] === v)[1] : c.fmt ? c.fmt(v) : v);
const grups = [...new Set(MODUL.map(m => m.grup))], HALAMAN = [...MODUL, SATU], RANGKUM = [SATU, { id: 'pilih', nama: 'Memilih algoritma' }];
const link = (id, t, extra = '') => `<a class="n" href="#${id}" data-id="${id}">${t}${extra}</a>`;

function gambarNav(id) {
  nav.innerHTML = link('mulai', 'Mulai') + grups.map(g => `<p>${g}</p>` + MODUL.filter(m => m.grup === g).map(m => link(m.id, m.nama, lulus.has(m.id) ? '<span>selesai</span>' : '')).join('')).join('') + '<p>Rangkuman</p>' + RANGKUM.map(m => link(m.id, m.nama)).join('');
  nav.querySelector(`[data-id="${id}"]`)?.setAttribute('aria-current', 'page');
  pick.innerHTML = `<option value="mulai">Mulai</option>` + grups.map(g => `<optgroup label="${g}">${MODUL.filter(m => m.grup === g).map(m => `<option value="${m.id}">${m.nama}${lulus.has(m.id) ? ' (selesai)' : ''}</option>`).join('')}</optgroup>`).join('') + `<optgroup label="Rangkuman">${RANGKUM.map(m => `<option value="${m.id}">${m.nama}</option>`).join('')}</optgroup>`;
  pick.value = id;
}
pick.onchange = () => { location.hash = pick.value; };

// R highlighter: strings and comments first, then keywords, calls and the rest
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const warnaiR = s => s.replace(/('(?:[^'\\]|\\.)*')|(#.*)|\b(function|for|in|if|else|return|library|TRUE|FALSE|NULL|NA|Inf)\b|([A-Za-z_.][\w.]*(?=\())|[^'#A-Za-z_.]+|[\w.]+|[\s\S]/g, (t, a, c, k, f) => (a ? `<span class="s">${esc(t)}</span>` : c ? `<span class="c">${esc(t)}</span>` : k ? `<span class="k">${t}</span>` : f ? `<span class="f">${t}</span>` : esc(t)));

const slider = (m, c) => {
  const id = `${m.id}-${c.k}`;
  if (c.acak) return '';
  if (c.opsi) return `<fieldset data-k="${c.k}"><legend>${c.label}</legend><div class="seg">${c.opsi.map(([v, t]) => `<label><input type="radio" name="${id}" value="${v}">${t}</label>`).join('')}</div></fieldset>`;
  return `<div data-k="${c.k}"><label for="${id}">${c.label}<output for="${id}"></output></label><input type="range" id="${id}">${c.ket ? `<small>${c.ket}</small>` : ''}</div>`;
};

const url = d => (d.startsWith('http') ? d : d.startsWith('arXiv') ? 'https://arxiv.org/abs/' + d.slice(6) : 'https://doi.org/' + d);
const cite = k => { const [t, d] = REF[k], s = t.match(/^.*?\(\d{4}\)/)[0]; return d ? `<a href="${url(d)}" target="_blank" rel="noopener">${s}</a>` : s; };

function halamanModul(m) {
  const S = STATE[m.id] ??= awal(m), D = awal(m), R0 = m.hitung(D), z = m.solusi(R0), urut = [{ id: 'mulai', nama: 'Mulai' }, ...MODUL, ...RANGKUM], i = urut.indexOf(m), r = RSRC[m.r], h = SEJARAH[m.id];
  const tebak = m.efek.map(e => tebakan(m, e, R0)), tepat = TEPAT[m.id] ??= new Set();
  const acak = m.kontrol.some(c => c.acak), sebelum = urut[i - 1], sesudah = urut[i + 1];
  const bagian = [['cerita', 'Cerita'], ['ide', 'Ide dan rumus'], ['lab', 'Lab'], ['efek', 'Kalau diubah'], ['pseudo', 'Pseudocode'], ['r', 'Kode R'], ['solusi', 'Penyelesaian'], ['sejarah', 'Sejarah'], ['kuis', 'Cek pemahaman']].filter(([k]) => (k === 'pseudo' ? m.pseudo : k === 'sejarah' ? h : k === 'kuis' ? m.kuis : true));
  app.innerHTML = `
  <header class="top wrap"><h1>${m.nama}</h1><p>${m.tanya}</p></header>
  <nav class="jump wrap" aria-label="Bagian halaman">${bagian.map(([k, t]) => `<button data-go="${k}">${t}</button>`).join('')}</nav>
  <section id="s-cerita" class="wrap"><h2>Cerita</h2><div class="text">${m.cerita}</div></section>
  <section id="s-ide" class="wrap" style="padding-top:0"><h2>Ide dan rumus</h2><div class="text">${m.ide}</div></section>
  <section id="s-lab" class="lab"><div class="wrap"><h2>Lab</h2><p class="petunjuk">Usap ke samping untuk pengaturan lain.</p><div class="labgrid">
    <div class="ctl">${m.jalan ? '<div class="btns"><button class="b main" id="putar">Putar</button><button class="b" id="satu">Satu langkah</button></div>' : ''}${m.kontrol.map(c => slider(m, c)).join('')}
      <div class="btns">${acak ? '<button class="b" id="acak">Acak ulang</button>' : ''}<button class="b" id="reset">Kembalikan nilai awal</button></div></div>
    <div><div class="nums"></div><p class="say" aria-live="polite"></p><div class="charts">${m.grafik.map(g => chartShell(g, g.full)).join('')}</div></div>
  </div></div></section>
  <section id="s-efek" class="wrap"><h2>Kalau nilainya diubah</h2><div class="codehead"><p>Tebak dulu ke mana angkanya bergerak. Jawaban dan alasannya muncul setelah Anda memilih.</p><button class="b" id="jawaban">Tampilkan semua jawaban</button></div>
    <ol class="tebak" role="list">${tebak.map((t, k) => `<li><h3>${m.efek[k].ubah}</h3><p>${t.q}</p><div class="btns" role="group" aria-label="Tebakan Anda">${t.opsi.map((o, j) => `<button class="b" data-j="${j}">${o}</button>`).join('')}</div><div aria-live="polite"><div class="hasil" hidden><p class="vonis"></p><p>${t.hasil}</p><p>${t.kenapa}</p><button class="b" data-efek="${k}" aria-label="Lihat di lab: ${m.efek[k].ubah}">Lihat di lab</button></div></div></li>`).join('')}</ol></section>
  ${m.pseudo ? `<section id="s-pseudo" class="wrap"><h2>Pseudocode</h2><p class="text" style="margin-bottom:12px">Angka yang disorot mengikuti slider di lab.</p><pre id="pseudo">${esc(m.pseudo).replace(/#.*/g, t => `<span class="c">${t}</span>`).replace(/\{(\w+)\}/g, '<span class="v" data-v="$1"></span>')}</pre>${m.catatan ? `<p class="text" style="margin-top:12px">${m.catatan}</p>` : ''}</section>` : ''}
  <section id="s-r" class="wrap"><h2>Kode R</h2><div class="codehead"><p>File: R/${m.r}.R${/cmdstanr/.test(r.kode) ? '. Bagian Stan memerlukan <code>cmdstanr</code> dan CmdStan.' : ''}</p><div class="btns"><button class="b" id="salin">Salin kode</button><button class="b" id="ubah">Ubah dan jalankan</button></div></div><pre class="code" tabindex="0">${warnaiR(r.kode)}</pre>
    <div class="out"><h3>Keluaran saat dijalankan</h3><pre tabindex="0">${esc(r.hasil)}</pre></div></section>
  <section id="s-solusi" class="wrap"><h2>Penyelesaian</h2><ol class="steps">${z.langkah.map(t => `<li>${t}</li>`).join('')}</ol><p class="answer">${z.jawab}</p></section>
  ${h ? `<section id="s-sejarah" class="wrap"><h2>Sejarah singkat</h2><p class="text">${h.mengapa}</p><ol class="lini" role="list">${h.lini.map(([t, siapa, isi, ref]) => `<li><b>${t}</b><h3>${siapa}</h3><p>${isi}</p><p class="src">${ref.map(cite).join(', ')}</p></li>`).join('')}</ol></section>` : ''}
  ${m.kuis ? `<section id="s-kuis" class="wrap"><h2>Cek pemahaman</h2><p class="text" id="maju"></p><ol class="soal">${m.kuis.map(k => `<li><p>${k.q}</p><div class="quiz">${k.opsi.map(([o], j) => `<button data-j="${j}">${o}</button>`).join('')}</div><p class="why" aria-live="polite"></p></li>`).join('')}</ol></section>` : ''}
  <div class="wrap"><div class="next"><a class="b" href="#${sebelum.id}">Sebelumnya: ${sebelum.nama}</a><a class="b main" href="#${sesudah.id}">Berikutnya: ${sesudah.nama}</a></div></div>`;

  const $ = q => app.querySelector(q), figs = [...app.querySelectorAll('.lab .chart')];
  dasar = new Set();
  for (const q of ['#s-cerita .text', '#s-ide .text']) dasar = new Set([...tandai($(q))].filter(i => dasar.has(i) || ISTILAH[i][3]));
  for (const el of app.querySelectorAll('.tebak li, #s-pseudo, #s-solusi, #s-sejarah')) tandai(el);
  const batas = c => [c.min, typeof c.max === 'function' ? c.max(S) : c.max];

  function update() {
    for (const c of m.kontrol) {
      if (c.acak) continue;
      const el = $(`[data-k="${c.k}"]`);
      if (c.opsi) { for (const inp of el.querySelectorAll('input')) inp.checked = inp.value === S[c.k]; continue; }
      const [lo, hi] = batas(c), inp = el.querySelector('input'), f = c.log ? Math.log10 : v => v;
      S[c.k] = clamp(S[c.k], lo, hi);
      inp.min = f(lo); inp.max = f(hi); inp.step = c.step; inp.value = f(S[c.k]); inp.disabled = !!c.mati?.(S);
      el.querySelector('output').textContent = nilai(c, S[c.k]); inp.setAttribute('aria-valuetext', nilai(c, S[c.k]));
    }
    const R = m.hitung(S);
    const angka = m.angka(S, R), nums = $('.nums');
    if (!nums.childElementCount) nums.innerHTML = angka.map(() => '<div><b></b><span></span><em></em></div>').join('');
    angka.forEach(([v, t, s], k) => { const [b, l, e] = nums.children[k].children; b.innerHTML = v; isi(l, t); e.className = s ? s[0] : ''; e.textContent = s ? `${s[0] === 'ok' ? '✓' : '✕'} ${s[1]}` : ''; });
    $('.say').innerHTML = m.kata(S, R);
    for (const v of app.querySelectorAll('[data-v]')) v.textContent = nilai(m.kontrol.find(c => c.k === v.dataset.v), S[v.dataset.v]);
    figs.forEach((f, k) => renderChart(f, m.grafik[k], S, R));
  }
  let frame = 0;
  const soon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { if (redraw === update) update(); }); }; // the reader may have left the page
  const stop = () => { clearInterval(timer); timer = null; const b = $('#putar'); if (b) b.textContent = 'Putar'; };

  for (const c of m.kontrol) if (!c.acak) $(`[data-k="${c.k}"]`).addEventListener('input', e => {
    if (c.k === m.jalan?.k) stop();
    const v = c.opsi ? e.target.value : c.log ? 10 ** +e.target.value : +e.target.value;
    S[c.k] = c.log ? +v.toPrecision(3) : v; soon();
  });
  // Android sets a slider where a finger lands. If that finger turns out to scroll the page, the old value comes back
  let semula = null;
  $('.ctl').addEventListener('pointerdown', e => { const k = e.target.type === 'range' && e.target.closest('[data-k]').dataset.k; semula = k ? [k, S[k]] : null; });
  $('.ctl').addEventListener('pointercancel', () => { if (semula && S[semula[0]] !== semula[1]) { S[semula[0]] = semula[1]; update(); } });
  $('#reset').onclick = () => { stop(); Object.assign(S, awal(m)); update(); };
  if (acak) $('#acak').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 1e6); update(); };
  if (m.jalan) {
    const { k, max } = m.jalan;
    $('#satu').onclick = () => { stop(); S[k] = S[k] >= max ? 1 : S[k] + 1; update(); };
    $('#putar').onclick = () => {
      if (timer) return stop();
      if (S[k] >= m.kontrol.find(c => c.k === k).val) S[k] = 1;
      $('#putar').textContent = 'Jeda';
      timer = setInterval(() => { S[k] = Math.min(max, S[k] + Math.max(1, Math.round(S[k] * .05))); update(); if (S[k] >= max) stop(); }, S[k] < 20 ? 160 : 110);
    };
  }
  app.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go('s-' + b.dataset.go); });
  app.querySelectorAll('[data-efek]').forEach(b => { b.onclick = () => {
    const { set } = m.efek[b.dataset.efek], alat = $('.ctl');
    stop(); Object.assign(S, awal(m), set); update();
    alat.scrollLeft = $(Object.keys(set).map(k => `.ctl [data-k="${k}"]`).join())?.offsetLeft - alat.firstElementChild.offsetLeft || 0; // on phones the settings are one row
    go('s-lab');
  }; });
  $('#salin').onclick = async e => {
    const b = e.target, k = $('.code');
    try { await navigator.clipboard.writeText(k.value ?? r.kode); b.textContent = 'Kode tersalin'; }
    catch { k.select ? k.select() : getSelection().selectAllChildren(k); b.textContent = 'Terpilih, tekan Cmd/Ctrl + C'; }
    setTimeout(() => { b.textContent = 'Salin kode'; }, 2200);
  };
  pasangR($('#s-r'), m.id, r.kode);

  // Guesses: one try each, then the answer stays open. Without a guess (j undefined) only the answer is shown.
  const jawabTebak = (li, k, j) => {
    const t = tebak[k], hasil = li.querySelector('.hasil');
    if (!hasil.hidden) return;
    li.querySelectorAll('[data-j]').forEach((b, i) => { b.setAttribute('aria-disabled', 'true'); if (i === j) b.setAttribute('aria-pressed', 'true'); if (i === t.benar) b.classList.add('r'); else if (i === j) b.classList.add('s'); });
    li.querySelector('.vonis').innerHTML = j == null ? '' : j === t.benar ? '<b class="ok">✓ Tebakan Anda tepat.</b>' : '<b class="no">✕ Tebakan Anda meleset.</b>';
    hasil.hidden = false;
    if (![...app.querySelectorAll('.hasil')].some(h => h.hidden)) $('#jawaban').hidden = true;
  };
  const kartu = [...app.querySelectorAll('.tebak li')];
  kartu.forEach((li, k) => li.querySelectorAll('[data-j]').forEach((b, j) => { b.onclick = () => jawabTebak(li, k, j); }));
  $('#jawaban').onclick = () => { kartu.forEach((li, k) => jawabTebak(li, k)); $('.tebak [data-efek]').focus({ preventScroll: true }); };

  redraw = update; update();
  if (!m.kuis) return;

  // Questions: a wrong choice explains itself and may be changed. The module counts as done once all are right.
  const soal = [...app.querySelectorAll('.soal li')];
  const maju = () => { $('#maju').textContent = 'Tiap pilihan punya penjelasan, termasuk yang keliru. ' + (lulus.has(m.id) ? 'Modul ini sudah ditandai selesai.' : `Modul ini ditandai selesai setelah ketiga soal terjawab benar.${tepat.size ? ` Sejauh ini ${tepat.size} dari ${soal.length}.` : ''}`); };
  const jawabSoal = (n, j) => {
    const k = m.kuis[n], ok = j === k.benar;
    soal[n].querySelectorAll('.quiz button').forEach((b, i) => { b.className = i !== j ? '' : ok ? 'r' : 's'; b.setAttribute('aria-pressed', i === j); });
    isi(soal[n].querySelector('.why'), `<b class="${ok ? 'ok' : 'no'}">${ok ? '✓ Benar.' : '✕ Belum tepat.'}</b> ${k.opsi[j][1]}`);
    if (!ok) return;
    tepat.add(n);
    if (tepat.size === soal.length && !lulus.has(m.id)) { lulus.add(m.id); try { localStorage.setItem(KUNCI_LS, JSON.stringify([...lulus])); } catch { /* ignore */ } gambarNav(m.id); }
    maju();
  };
  soal.forEach((li, n) => li.querySelectorAll('.quiz button').forEach((b, j) => { b.onclick = () => jawabSoal(n, j); }));
  for (const n of tepat) jawabSoal(n, m.kuis[n].benar);
  maju();
}

const go = id => document.getElementById(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

function halamanMulai() {
  const data = STATE.mulai ??= [1, 1, 0, 1, 1];
  dasar = new Set();
  app.innerHTML = `
  <div class="hero"><div class="wrap"><div><h1>Belajar statistik Bayesian dengan mengubah angkanya</h1>
    <p>Sebuah warung baru buka. Berapa proporsi pelanggan yang puas? Tambahkan pelanggan satu per satu dan lihat keyakinan berubah.</p>
    <div class="btns"><button class="b main" id="puas">Tambah yang puas</button><button class="b" id="kecewa">Tambah yang kecewa</button><button class="b" id="ulang">Kosongkan</button></div>
    <div class="seqs"></div><p id="hsay" aria-live="polite"></p></div>
    ${chartShell({ judul: 'Keyakinan sebelum dan sesudah pelanggan terakhir' }, false)}</div></div>
  <section class="wrap"><h2>Warna selalu berarti sama</h2><div class="keys"><div style="--c:var(--prior)"><b>Prior</b>Keyakinan sebelum melihat data.</div><div style="--c:var(--data)"><b>Data dan likelihood</b>Apa yang diamati, dan seberapa cocok dengan tiap kemungkinan.</div><div style="--c:var(--post)"><b>Posterior</b>Keyakinan setelah melihat data, dihitung tepat menurut modelnya.</div><div style="--c:var(--algo)"><b>Hasil algoritma</b>Hitungan komputer yang mendekati posterior.</div></div></section>
  <section class="wrap"><h2>Dua belas modul, dari dasar ke pemodelan</h2><p class="text" style="margin-bottom:26px" id="cara">Tiap modul berisi cerita kasus, lab interaktif, pseudocode, kode R yang bisa diubah dan dijalankan, penyelesaian, dan sejarah singkat metodenya. Kata bergaris titik-titik, seperti posterior, bisa ditekan untuk melihat artinya. Urutannya disarankan, tetapi Anda bebas melompat.</p>
    <div class="path">${grups.map(g => `<div><h3>${g}</h3><ul>${MODUL.filter(m => m.grup === g).map(m => `<li><a href="#${m.id}"><b>${m.nama}</b><span>${m.tanya}</span></a></li>`).join('')}</ul></div>`).join('')}</div>
    <p class="text" style="margin-top:34px">Setelah itu, <a href="#semua">Satu soal, semua cara</a> membandingkan algoritmanya pada kasus yang sama, dan <a href="#pilih">Memilih algoritma</a> merangkum kapan memakai yang mana.</p>
    <p class="hak">Teks dan grafik di situs ini berlisensi <a href="https://creativecommons.org/licenses/by/4.0/deed.id" target="_blank" rel="noopener">CC BY 4.0</a>, sedangkan kodenya berlisensi <a href="https://github.com/ridsonap/learn-bayesian/blob/main/LICENSE-CODE" target="_blank" rel="noopener">MIT</a>. Silakan dipakai ulang dengan menyebut Ridson Al Farizal P dan menautkan <a href="https://github.com/ridsonap/learn-bayesian" target="_blank" rel="noopener">sumbernya</a>.</p></section>`;
  const $ = q => app.querySelector(q);
  const g = { judul: 'Keyakinan sebelum dan sesudah pelanggan terakhir', baca: '<b>Sumbu X</b>: proporsi pelanggan puas yang mungkin. <b>Sumbu Y</b>: kepadatan peluang, makin tinggi makin dipercaya. Posterior hari ini menjadi prior untuk data berikutnya.',
    spec: () => {
      const f = d => [2 + sum(d), 2 + d.length - sum(d)], [a, b] = f(data), [c, e] = f(data.slice(0, -1));
      return { h: 300, x: { min: 0, max: 1, lab: 'Proporsi pelanggan yang puas', short: 'Proporsi puas', ticks: [0, .25, .5, .75, 1].map(v => ({ v, label: pct(v, 0) })) }, y: { lab: 'Kepadatan peluang' }, layers: [{ t: 'line', c: 'prior', name: data.length ? 'Sebelum pelanggan terakhir' : 'Prior', p: line(x => betaPdf(x, c, e), 0, 1) }, ...(data.length ? [{ t: 'line', c: 'post', sw: 3, fill: .15, name: 'Sesudahnya', p: line(x => betaPdf(x, a, b), 0, 1) }] : [])] };
    } };
  const update = () => {
    const a = 2 + sum(data), b = 2 + data.length - sum(data);
    $('.seqs').innerHTML = data.length ? data.slice(-40).map(v => `<i class="${v ? 'y' : ''}"></i>`).join('') + `<span>&nbsp;${sum(data)} puas dari ${data.length}</span>` : '<span>Belum ada pelanggan</span>';
    $('#hsay').textContent = `Perkiraan terbaik ${pct(a / (a + b), 0)}, dan 95% yakin nilainya di antara ${pct(betaInv(.025, a, b), 0)} dan ${pct(betaInv(.975, a, b), 0)}.`;
    renderChart($('.chart'), g);
  };
  $('#puas').onclick = () => { data.push(1); update(); };
  $('#kecewa').onclick = () => { data.push(0); update(); };
  $('#ulang').onclick = () => { data.length = 0; update(); };
  tandai($('#cara')); redraw = update; update();
}

function halamanPilih() {
  const huruf = t => /^[A-Z]/.test(t[0]), istilah = [...ISTILAH.filter(huruf).sort((a, b) => a[0].localeCompare(b[0], 'id')), ...ISTILAH.filter(t => !huruf(t))];
  const rujukan = Object.values(REF).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  app.innerHTML = `<header class="top wrap"><h1>Memilih algoritma</h1><p>Mulai dari cara paling sederhana yang cukup untuk masalah Anda. Halaman <a href="#semua">Satu soal, semua cara</a> menunjukkan semuanya pada kasus yang sama.</p></header>
  <section class="wrap" style="padding-top:0"><div class="x"><table class="stack"><thead><tr><th>Metode</th><th>Cocok untuk</th><th>Kelemahan</th><th>Di R</th></tr></thead><tbody>${PILIH.tabel.map(r => `<tr><td><a href="#${r[4]}">${r[0]}</a></td><td data-l="Cocok untuk">${r[1]}</td><td data-l="Kelemahan">${r[2]}</td><td data-l="Di R">${r[3]}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="wrap"><h2>Langkah kerja yang aman</h2><ol class="steps"><li>Tulis pertanyaan keputusan lebih dulu, misalnya “apakah proporsinya di atas 30%?”.</li><li>Pilih model dan prior, lalu periksa apakah prior itu menghasilkan <a href="#cek">data tiruan yang masuk akal</a> sebelum memakai data asli.</li><li>Jalankan minimal empat rantai dari titik awal yang menyebar. Periksa <a href="#diagnostik">R-hat dan ESS</a>.</li><li>Bandingkan <a href="#cek">data tiruan dari posterior</a> dengan data asli.</li><li>Ganti prior dengan pilihan lain yang wajar. Jika kesimpulan berubah, laporkan.</li></ol></section>
  <section class="wrap"><h2>Istilah</h2><p class="text" style="margin-bottom:22px">Arti yang sama muncul di tiap modul jika kata bergaris titik-titik ditekan.</p><dl>${istilah.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>
  <section class="wrap"><h2>Rujukan</h2><ul class="refs">${rujukan.map(([t, d]) => `<li>${t}${d ? ` <a href="${url(d)}" target="_blank" rel="noopener">${d.replace(/^https:\/\//, '')}</a>` : ''}</li>`).join('')}</ul></section>`;
  redraw = () => {};
}

function buka() {
  const id = location.hash.slice(1), m = HALAMAN.find(q => q.id === id);
  clearInterval(timer); timer = null; tutupArti();
  gambarNav(m ? id : id === 'pilih' ? 'pilih' : 'mulai');
  m ? halamanModul(m) : id === 'pilih' ? halamanPilih() : halamanMulai();
  document.title = (m ? m.nama + ' | ' : id === 'pilih' ? 'Memilih algoritma | ' : '') + 'Belajar Bayesian';
  scrollTo(0, 0);
}
addEventListener('hashchange', buka);
let lebar = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lebar) { lebar = innerWidth; tutupArti(); redraw(); } });

// Theme button: the icon and the label say what a press switches to
const tombolTema = document.querySelectorAll('.tema');
const IKON = {
  gelap: '<path d="M20 14A8.3 8.3 0 1 1 10 4a7.6 7.6 0 0 0 10 10z"/>',
  terang: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
};
function gambarTema() {
  const ke = akar.dataset.theme === 'dark' ? 'terang' : 'gelap';
  for (const b of tombolTema) {
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IKON[ke]}</svg>`;
    b.title = `Ganti ke tema ${ke}`; b.setAttribute('aria-label', b.title);
  }
  redraw(); // the heat map is an image, so CSS cannot recolour it
}
for (const b of tombolTema) b.onclick = () => { gantiTema(); gambarTema(); };
gelap.addEventListener('change', gambarTema);
gambarTema();
pasangArti();
buka();
