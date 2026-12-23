/* Runs the R code of a page in the reader's browser, with webR. Nothing is downloaded before the first run. */
const WEBR = 'https://webr.r-wasm.org/v0.6.1/';
const TIDY = ['ggplot2', 'tibble', 'tidyr', 'purrr', 'dplyr']; // the parts of the tidyverse that these scripts use
const BAWAAN = ['base', 'compiler', 'datasets', 'graphics', 'grDevices', 'grid', 'methods', 'parallel', 'splines', 'stats', 'stats4', 'tools', 'utils'];

// CmdStan cannot run in a browser, so the Stan model at the end of a script is left out
const kodeJalan = k => k.split(/^# The same model in Stan/m)[0].replace(/^library\(cmdstanr\)\n/m, '').trimEnd();

// The packages a script loads. Strings and comments are matched too, so that names inside them do not count
const CARI_PAKET = /\b(?:library|require)\(\s*['"]?([\w.]+)['"]?\s*[,)]|\b([A-Za-z][\w.]*):::?|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|#.*/g;
const paketR = k => [...new Set([...k.matchAll(CARI_PAKET)].flatMap(([, a, b]) => (a === 'tidyverse' ? TIDY : a || b || [])))].filter(p => !BAWAAN.includes(p));

// Runs once per session. The pager prints help such as ?pbeta, since a browser has no program to show it.
// library() fetches a package when it is missing, and bersihkan() gives each run a fresh start
const AWAL = `options(pager = function(files, header, title, delete.file) writeLines(gsub('_\\b', '', readLines(files[1]), fixed = TRUE)))
attach(list(
  library = function(package, ...) {
    p <- as.character(substitute(package))
    if (p == 'tidyverse') p <- c(${TIDY.map(p => `'${p}'`).join(', ')})
    for (q in p) {
      if (!requireNamespace(q, quietly = TRUE)) webr::install(q, quiet = TRUE)
      suppressPackageStartupMessages(base::library(q, character.only = TRUE))
    }
  },
  bersihkan = function() {
    for (p in setdiff(search(), awal)) detach(p, character.only = TRUE)
    rm(list = ls(globalenv(), all.names = TRUE), envir = globalenv())
    options(opsi)
  },
  opsi = options()
), name = 'halaman')
assign('awal', search(), pos = 'halaman')`;

// One session for all pages. This way of talking to R cannot interrupt a line, so stopping throws the session away
let sesi = null, gagal = 0;
function buatSesi() {
  let r, tutup = false;
  const ini = { tutup() { tutup = true; r?.close(); if (sesi === ini) sesi = null; } };
  ini.siap = (async () => {
    // Browsers remember a failed import, so the next try needs a new address
    const { WebR } = await import(`${WEBR}webr.mjs${gagal ? `?${gagal}` : ''}`).catch(e => { gagal++; throw e; });
    if (tutup) return new Promise(() => {});
    r = new WebR({ baseUrl: WEBR });
    await r.init();
    await r.evalRVoid(AWAL);
    return r;
  })();
  return ini;
}

async function jalankanR(kode, lapor) {
  lapor(sesi ? 'Menyiapkan R.' : 'Mengunduh R.');
  const ini = sesi ??= buatSesi();
  let r;
  try {
    r = await ini.siap;
    return await hasilR(r, kode, lapor);
  } catch (e) { ini.tutup(); throw Object.assign(e, { mati: !!r }); }
}

// Errors in the code are part of the result. What this throws means that R itself has stopped, for example after quit()
async function hasilR(r, kode, lapor) {
  const paket = paketR(kode);
  for (const [i, p] of paket.entries()) {
    lapor(`Menyiapkan package ${p} (${i + 1} dari ${paket.length}).`);
    await r.evalRVoid(`if (!requireNamespace('${p}', quietly = TRUE)) webr::install('${p}', quiet = TRUE)`).catch(() => {}); // library() will say what is wrong
  }
  lapor('Menjalankan kode.');
  const wadah = await new r.Shelter();
  try {
    // Sent together, so that code from another page cannot slip in between
    const [, o] = await Promise.all([r.evalRVoid('bersihkan()'), wadah.captureR(kode, { withAutoprint: true, captureStreams: true, captureConditions: true, throwJsException: false, captureGraphics: window.OffscreenCanvas ? { width: 640, height: 400 } : false })]);
    const baris = [];
    for (const { type, data } of o.output) baris.push([type, typeof data === 'string' ? data : (await (await data.pluck('message')).toString()).trimEnd()]);
    return { baris, gambar: o.images || [] };
  } finally { wadah.purge(); }
}

const sebab = e => (e.mati ? 'R berhenti sendiri. Tekan Jalankan untuk memulainya lagi.'
  : `R tidak bisa dimuat. ${location.protocol === 'file:' ? 'Firefox dan Safari tidak mengizinkannya untuk halaman yang dibuka dari berkas. Pakai Chrome atau Edge, atau buka halaman yang tayang di internet.' : 'Periksa sambungan internet, lalu tekan Jalankan lagi.'}`) + ` (${e.message})`;

// The editor that replaces the code block. `KODE` keeps what the reader wrote while they visit other pages
const KODE = {};
function pasangR(bagian, id, kode) {
  const $ = q => bagian.querySelector(q), asli = kodeJalan(kode);
  $('#ubah').onclick = () => {
    const kotak = document.createElement('div');
    kotak.className = 'jalan';
    kotak.innerHTML = `<textarea class="code" wrap="off" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" rows="${Math.min(26, asli.split('\n').length + 1)}" aria-label="Kode R yang bisa diubah"></textarea>
      <p class="ket">Kode ini berjalan di browser Anda dan tidak dikirim ke mana pun. Tombol Jalankan mengunduh R dan package-nya, kira-kira 50 MB, dari webr.r-wasm.org dan repo.r-wasm.org. Browser biasanya menyimpannya untuk kunjungan berikutnya.${asli === kode ? '' : ' Bagian Stan tidak ikut, karena CmdStan tidak bisa berjalan di browser.'}${/library\(tidyverse\)/.test(asli) ? ` Di sini <code>library(tidyverse)</code> hanya memuat ${TIDY.slice(0, -1).join(', ')}, dan ${TIDY.at(-1)}.` : ''}</p>
      <div class="btns"><button class="b main" id="jalankan">Jalankan</button><button class="b" id="asli">Kembalikan kode asli</button></div>
      <p class="status" role="status"></p><div class="out" id="hasil" hidden><h3>Hasil kode Anda</h3><pre tabindex="0"></pre></div>`;
    $('.out h3').textContent = 'Keluaran kode asli'; $('.code').replaceWith(kotak); $('#ubah').remove();
    const teks = $('textarea'), tombol = $('#jalankan'), lapor = t => { $('.status').textContent = t; };
    teks.value = KODE[id] ?? asli; teks.oninput = () => { KODE[id] = teks.value; };
    $('#asli').onclick = () => { delete KODE[id]; teks.value = asli; };
    let giliran = 0, layar; // stopping makes the answers of an older run arrive in vain
    const selesai = t => { giliran++; layar?.then(l => l?.release()); tombol.textContent = 'Jalankan'; lapor(t); };
    const gugur = t => { $('#hasil').hidden = true; selesai(t); }; // no result, so the one on screen is out of date
    tombol.onclick = async () => {
      if (tombol.textContent === 'Hentikan') { sesi?.tutup(); return gugur('Dihentikan. R dimuat lagi jika Anda menekan Jalankan.'); }
      const g = ++giliran, mulai = Date.now(), wadah = $('#hasil'), pre = wadah.querySelector('pre');
      tombol.textContent = 'Hentikan';
      layar = navigator.wakeLock?.request('screen').catch(() => null); // loading can take a minute on a phone, and a dark screen pauses it
      try {
        const { baris, gambar } = await jalankanR(teks.value, t => { if (g === giliran) lapor(t); });
        if (g !== giliran) return;
        pre.innerHTML = baris.map(([jenis, t]) => (jenis === 'stdout' ? esc(t) : `<span class="${jenis === 'error' ? 'no' : 'c'}">${{ error: 'Error: ', warning: 'Warning: ' }[jenis] || ''}${esc(t)}</span>`)).join('\n') || 'Kode ini tidak mencetak apa pun.';
        wadah.querySelectorAll('canvas').forEach(c => c.remove());
        gambar.forEach((g, i) => { const c = Object.assign(document.createElement('canvas'), { width: g.width, height: g.height }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Grafik ${i + 1} dari kode R`); c.getContext('2d').drawImage(g, 0, 0); wadah.append(c); });
        wadah.hidden = false;
        selesai(baris.some(b => b[0] === 'error') ? 'Berhenti karena ada galat. Pesannya ada di bawah.' : `Selesai dalam ${fmt((Date.now() - mulai) / 1000, 1)} detik.`);
      } catch (e) {
        if (g === giliran) gugur(sebab(e));
      }
    };
    tombol.focus({ preventScroll: true });
  };
}
