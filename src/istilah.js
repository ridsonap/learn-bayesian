/* Glossary: a short meaning for each technical word, opened by pressing the word in the text. */
const SEBANDING = '<span class="sim">∝</span>'; // the text fonts lack this sign, so it gets its own

// [name, meaning, spellings as regular expressions, basic]. A basic term already met in the story or the idea is not marked again.
const ISTILAH = [
  ['Prior', 'Keyakinan tentang parameter sebelum melihat data, ditulis sebagai distribusi.', ['prior'], true],
  ['Likelihood', 'Seberapa cocok data yang teramati dengan tiap nilai parameter. Ini bukan distribusi peluang parameter.', ['likelihood'], true],
  ['Posterior', 'Keyakinan setelah prior digabung dengan data.', ['posterior'], true],
  ['Parameter', 'Angka yang ingin diketahui tetapi tidak terlihat langsung, misalnya proporsi di seluruh desa. Sering ditulis dengan huruf Yunani seperti θ.', ['parameter'], true],
  ['Distribusi', 'Semua nilai yang mungkin beserta seberapa mungkin masing-masing. Biasanya digambar sebagai kurva atau batang.', ['distribusi'], true],
  ['Sampel', 'Angka acak yang diambil dari sebuah distribusi. Dalam survei, sampel berarti rumah tangga atau orang yang didatangi.', ['sampel'], true],
  ['Rantai', 'Deretan sampel dari satu kali menjalankan MCMC. Tiap nilai dibuat dari nilai sebelumnya.', ['rantai'], true],
  ['Galat', 'Selisih dari nilai yang sebenarnya. Dalam model garis lurus, galat adalah bagian hasil yang tidak dijelaskan oleh garisnya.', ['galat'], true],
  ['Kepadatan peluang', 'Tinggi kurva distribusi. Peluang adalah luas di bawah kurva, sehingga kepadatan boleh lebih dari 1.', ['kepadatan peluang']],
  ['Interval kredibel 95%', 'Rentang yang memuat parameter dengan peluang 95%, menurut model dan datanya. Interval kepercayaan klasik tidak bisa dibaca seperti ini.', ['interval kredibel(?: 95%)?', 'interval 95%']],
  ['Simpangan baku (sd)', 'Ukuran sebaran: jarak yang khas dari rata-rata. Pada kurva normal, sekitar 95% nilai berada dalam jarak dua simpangan baku.', ['simpangan(?: baku)?', 'sd']],
  ['Ragam (varians)', 'Kuadrat dari simpangan baku. Sama-sama mengukur sebaran, tetapi lebih mudah dijumlahkan dalam rumus.', ['ragam', 'varians']],
  ['Galat baku (standard error, SE)', 'Simpangan baku sebuah perkiraan. Menunjukkan seberapa jauh perkiraan itu biasanya meleset karena sampelnya terbatas.', ['standard error', 'galat baku', 'SE']],
  ['Kuantil', 'Batas yang membagi distribusi. Di bawah kuantil 0,025 terdapat 2,5% peluang.', ['kuantil']],
  ['CDF', 'Fungsi distribusi kumulatif: peluang mendapat nilai sampai batas tertentu, yaitu luas kurva di sebelah kirinya.', ['CDF']],
  ['Korelasi', 'Seberapa erat dua angka bergerak bersama, dari −1 sampai 1. Nol berarti tidak ada hubungan garis lurus.', ['berkorelasi', 'korelasi']],
  ['Kovariat', 'Variabel penjelas yang membantu memperkirakan hasil, misalnya tingkat pendidikan atau akses jalan.', ['kovariat']],
  ['Logit', 'log(p ÷ (1 − p)). Mengubah peluang 0–100% menjadi angka tanpa batas: 50% menjadi 0, dan 88% menjadi 2.', ['logit']],
  ['Regresi logistik', 'Model untuk hasil ya atau tidak. Logit peluangnya dianggap berubah lurus mengikuti variabel penjelas.', ['regresi logistik']],
  ['Efek acak', 'Selisih tiap kelompok dari rata-rata umum, yang dianggap berasal dari satu distribusi.', ['efek acak']],
  ['Distribusi normal', 'Kurva lonceng yang simetris. Letaknya ditentukan oleh rata-rata, dan lebarnya oleh simpangan baku.', ['distribusi normal', 'kurva normal', 'normal']],
  ['Distribusi Beta', 'Kurva untuk angka antara 0 dan 1, misalnya proporsi. Angka a dan b mengatur letak dan lebarnya.', ['distribusi Beta', 'Beta']],
  ['Distribusi binomial', 'Peluang mendapat sekian “ya” dari n percobaan, jika tiap percobaan punya peluang yang sama.', ['binomial']],
  ['Distribusi Poisson', 'Peluang banyaknya kejadian dalam selang waktu tertentu, misalnya pengunjung per jam, jika rata-ratanya diketahui.', ['Poisson']],
  ['Distribusi binomial negatif', 'Seperti Poisson, tetapi sebarannya boleh lebih lebar. Cocok untuk kejadian yang datang bergerombol. Makin kecil k, makin bergerombol.', ['distribusi binomial negatif', 'binomial negatif']],
  ['Distribusi lognormal', 'Kurva untuk angka yang selalu positif. Logaritma angka itu mengikuti distribusi normal, dan ekornya panjang ke kanan.', ['lognormal']],
  ['Distribusi inverse-gamma', 'Kurva untuk angka positif. Lazim dipakai untuk ragam karena bersama data normal memberi rumus yang rapi.', ['inverse-gamma']],
  ['Konjugat', 'Prior yang bentuknya tidak berubah setelah digabung dengan data, sehingga posteriornya cukup dihitung dengan rumus.', ['konjugat']],
  ['Log posterior', 'Logaritma dari posterior. Puncaknya di tempat yang sama, tetapi angkanya tidak menjadi terlalu kecil untuk dihitung komputer.', ['log posterior']],
  ['Turunan', 'Kemiringan kurva di satu titik. Turunan kedua mengukur seberapa tajam lengkungannya.', ['turunan(?: pertama| kedua| ketiga)?']],
  ['Gradien', 'Kemiringan ke arah tiap parameter. Menunjukkan ke mana posterior naik paling cepat.', ['gradien']],
  ['Monte Carlo', 'Menghitung dengan banyak angka acak. Hasilnya punya galat kecil, yang menyusut jika sampelnya ditambah.', ['galat Monte Carlo', 'Monte Carlo']],
  ['Proposal (usulan)', 'Distribusi yang mudah diambil sampelnya. Nilai darinya kemudian diberi bobot, atau diterima dan ditolak.', ['proposal', 'usulan']],
  ['MCMC', 'Keluarga algoritma yang berjalan dari titik ke titik sehingga titik-titik yang dikunjungi mewakili posterior.', ['MCMC']],
  ['Pemanasan (warm-up)', 'Iterasi awal yang dibuang karena rantai belum sampai ke daerah penting atau masih menyetel diri.', ['pemanasan']],
  ['Autokorelasi', 'Kemiripan sampel dengan sampel sebelumnya. Makin tinggi, makin sedikit informasi baru.', ['autokorelasi']],
  ['ESS', 'Ukuran sampel efektif: banyaknya sampel bebas yang memberi ketelitian setara.', ['ESS']],
  ['R-hat', 'Perbandingan sebaran antar-rantai dengan sebaran di dalam rantai. Mendekati 1 jika rantai sepakat.', ['R-hat']],
  ['Divergen', 'Hitungan lintasan yang meleset jauh, biasanya karena langkahnya terlalu kasar. Tandanya ada daerah yang mungkin terlewat.', ['divergent transitions', 'divergen']],
  ['Parameterisasi', 'Cara menuliskan parameter sebuah model. Modelnya bisa tetap sama, tetapi posteriornya lebih mudah dijelajahi.', ['parameterisasi']],
  ['Stan', 'Program untuk model Bayesian. Anda menulis modelnya, lalu Stan mengambil sampel dari posteriornya. Dari R dipakai lewat cmdstanr atau brms.', ['Stan']],
  ['NUTS', 'Versi HMC yang menentukan sendiri panjang lintasannya. Algoritma bawaan Stan.', ['NUTS']],
  ['INLA', 'Cara cepat menghitung posterior tanpa mengambil sampel, dengan aproksimasi Laplace yang bertingkat.', ['INLA']],
  ['Data tiruan', 'Data buatan komputer dari sebuah model, seolah-olah pengamatannya diulang. Dipakai untuk melihat apakah model itu masuk akal.', ['data tiruan']],
  ['Prior predictive check', 'Membuat data tiruan dari prior, sebelum memakai data asli, lalu menilainya dengan akal sehat.', ['prior predictive check']],
  ['Posterior predictive check', 'Membandingkan data asli dengan data tiruan dari posterior. Ciri data asli yang jarang tertiru menunjukkan kelemahan modelnya.', ['posterior predictive check']],
  ['Shrinkage', 'Penarikan estimasi yang tidak teliti ke arah rata-rata kelompok.', ['shrinkage']],
  [SEBANDING, 'Dibaca “sebanding dengan”. Bentuk kurvanya sama, hanya tingginya belum disesuaikan supaya luasnya 1.', ['∝']],
  ['Σ', 'Dibaca “jumlah”. Jumlahkan semua yang ada di sebelah kanannya.', ['Σ']],
  ['~', 'Dibaca “mengikuti distribusi”. Misalnya y ~ Normal(0, 1) berarti y berasal dari kurva normal berpusat 0 dengan simpangan baku 1.', ['~']],
];

// One capture group per spelling, longest first. The first letter may be a capital, and -nya may follow.
const EJAAN = ISTILAH.flatMap((t, i) => t[2].map(p => [p, i])).sort((a, b) => b[0].length - a[0].length);
const utuh = p => (/^[∝Σ~]/.test(p) ? p : `\\b${/^[a-z]/.test(p) ? `[${p[0].toUpperCase()}${p[0]}]${p.slice(1)}` : p}(?:nya)?(?![A-Za-z0-9_])`);
const CARI = new RegExp(EJAAN.map(([p]) => `(${utuh(p)})`).join('|'), 'g');

// Splits a text into plain strings and [term, word] pairs. A term already in `sudah` stays plain.
function potong(teks, sudah) {
  const hasil = []; let dari = 0;
  for (const m of teks.matchAll(CARI)) {
    const i = EJAAN[m.slice(1).findIndex(v => v != null)][1];
    if (sudah.has(i)) continue;
    sudah.add(i);
    if (m.index > dari) hasil.push(teks.slice(dari, m.index));
    hasil.push([i, m[0]]); dari = m.index + m[0].length;
  }
  if (dari < teks.length) hasil.push(teks.slice(dari));
  return hasil;
}

// The page. `dasar` holds the basic terms already met, `arti` the pressed word whose meaning is open.
let dasar = new Set(), arti = null;

// Makes the first mention of each term inside `el` pressable. A span, so the word still wraps, selects and copies like text.
function tandai(el, sudah = new Set(dasar)) {
  const jalan = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), simpul = [];
  while (jalan.nextNode()) if (!jalan.currentNode.parentElement.closest('button, a, label, code, h2, h3, .w, .v, .ist')) simpul.push(jalan.currentNode);
  for (const n of simpul) {
    const p = potong(n.data, sudah);
    if (p.some(Array.isArray)) n.replaceWith(...p.map(q => {
      if (!Array.isArray(q)) return q;
      const b = document.createElement('span');
      b.className = 'ist'; b.dataset.i = q[0]; b.textContent = q[1]; b.tabIndex = 0;
      b.setAttribute('role', 'button'); b.setAttribute('aria-expanded', 'false');
      return b;
    }));
  }
  return sudah;
}

// Rewrites a text only when it changed, and keeps a focused or opened term alive while a slider moves
function isi(el, html) {
  if (el._html === html) return;
  el._html = html;
  const fokus = el.contains(document.activeElement) ? document.activeElement.dataset.i : null, buka = arti && el.contains(arti) ? arti.dataset.i : null;
  el.innerHTML = html; tandai(el);
  const cari = i => el.querySelector(`.ist[data-i="${i}"]`);
  if (fokus != null) cari(fokus)?.focus({ preventScroll: true });
  if (buka != null) { arti = cari(buka); arti ? arti.setAttribute('aria-expanded', 'true') : tutupArti(); }
}

function tutupArti() {
  arti?.setAttribute('aria-expanded', 'false'); arti = null;
  document.querySelector('.arti').textContent = '';
}

function bukaArti(b) {
  tutupArti(); arti = b; b.setAttribute('aria-expanded', 'true');
  const [nama, apa] = ISTILAH[b.dataset.i], wadah = document.querySelector('.arti');
  wadah.innerHTML = `<p><b>${nama}</b>${apa}</p>`;
  // Below the word, or above it if there is more room, and never outside the screen
  const k = wadah.firstChild, r = [...b.getClientRects()].pop(), t = k.offsetHeight + 8;
  const bilah = document.querySelector('.jump')?.getBoundingClientRect(), atas = bilah?.top <= 0 ? Math.max(8, bilah.bottom) : 8, bawah = innerHeight - 4;
  const naik = r.bottom + t > bawah && r.top - atas > bawah - r.bottom;
  k.style.left = scrollX + clamp(r.left - 14, 12, document.documentElement.clientWidth - k.offsetWidth - 12) + 'px';
  k.style.top = scrollY + Math.max(atas, Math.min(naik ? r.top - t : r.bottom + 8, bawah - k.offsetHeight)) + 'px';
}

function pasangArti() {
  const tekan = b => (b === arti ? tutupArti() : bukaArti(b));
  addEventListener('click', e => { const b = e.target.closest('.ist'); if (b) tekan(b); });
  // Not click: iPhones send none for plain text. A touch that scrolls ends in pointercancel, so scrolling keeps the box open.
  addEventListener('pointerup', e => { if (arti && !e.target.closest?.('.ist, .arti')) tutupArti(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') tutupArti();
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.ist')) { e.preventDefault(); tekan(e.target); }
  });
}
