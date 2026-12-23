# Belajar Bayesian

Web interaktif berbahasa Indonesia untuk belajar statistik Bayesian. Geser angkanya, lihat grafiknya berubah, lalu cocokkan dengan kode R yang bisa diubah dan dijalankan di halamannya.

**Buka halamannya: https://ridsonap.github.io/learn-bayesian/**

## Isi

| Modul | Cerita kasus |
|---|---|
| [Teorema Bayes](https://ridsonap.github.io/learn-bayesian/#bayes) | Hasil skrining positif. Seberapa mungkin orang itu benar-benar sakit? |
| [Prior ke posterior](https://ridsonap.github.io/learn-bayesian/#beta) | Apakah lebih dari 30% rumah tangga di desa ini belum punya sanitasi layak? |
| [Aproksimasi grid](https://ridsonap.github.io/learn-bayesian/#grid) | Benarkah bus tepat waktu setidaknya 80%? |
| [Dari rumus ke sampel](https://ridsonap.github.io/learn-bayesian/#sampel) | Dana hanya cukup untuk satu desa. Seberapa yakin desa pertama lebih parah? |
| [Importance sampling](https://ridsonap.github.io/learn-bayesian/#importance) | Berapa peluang sembuh terapi baru, jika dokter seniornya skeptis? |
| [Aproksimasi Laplace](https://ridsonap.github.io/learn-bayesian/#laplace) | Amankah menganggap posterior proporsi cacat berbentuk normal? |
| [Metropolis–Hastings](https://ridsonap.github.io/learn-bayesian/#metropolis) | Perlukah puskesmas membuka loket kedua? |
| [Gibbs sampling](https://ridsonap.github.io/learn-bayesian/#gibbs) | Berapa tambahan panen untuk setiap kilogram pupuk? |
| [Hamiltonian Monte Carlo](https://ridsonap.github.io/learn-bayesian/#hmc) | Dosis pestisida mana yang mematikan separuh hama? |
| [Diagnostik: R-hat dan ESS](https://ridsonap.github.io/learn-bayesian/#diagnostik) | Dua timbangan berselisih. Kapan rantai MCMC layak dipercaya? |
| [Memeriksa prior dan model](https://ridsonap.github.io/learn-bayesian/#cek) | Cukupkah lima paket infus per pekan untuk pasien keracunan makanan? |
| [Model hierarkis](https://ridsonap.github.io/learn-bayesian/#hierarki) | Kecamatan mana yang termiskin, jika sebagian sampelnya sangat kecil? |

Tiap modul memuat cerita kasus, ide dan rumus, lab dengan slider, tebakan tentang akibat mengubah nilai, pseudocode, kode R beserta keluarannya, penyelesaian, sejarah singkat metodenya, dan tiga soal. Istilah teknis bergaris titik-titik, dan artinya muncul jika ditekan.

Dua halaman lain merangkum semuanya. [Satu soal, semua cara](https://ridsonap.github.io/learn-bayesian/#semua) mengerjakan satu kasus dengan enam algoritma, sehingga jawaban dan galatnya bisa dibandingkan. [Memilih algoritma](https://ridsonap.github.io/learn-bayesian/#pilih) berisi kapan memakai yang mana, daftar istilah, dan semua rujukan.

Tampilannya mengikuti tema terang atau gelap di perangkat. Tombol bulan atau matahari di sebelah judul (di HP, di sebelah menu modul) menggantinya, dan pilihan itu diingat di browser.

## Menjalankan kode R di halaman

Tombol “Ubah dan jalankan” di bagian Kode R menjalankan skripnya di browser dengan [webR](https://docs.r-wasm.org/webr/latest/). Kodenya tidak dikirim ke mana pun. Yang diunduh adalah R dan package-nya, sekitar 50 MB, dari webr.r-wasm.org dan repo.r-wasm.org, dan baru dimulai setelah tombol Jalankan ditekan. Selain itu, halaman ini tidak memuat apa pun dari situs lain.

Bagian Stan tidak ikut, karena CmdStan tidak bisa berjalan di browser.

## Menjalankan di komputer sendiri

Unduh repo ini, lalu buka `index.html` di browser. Tidak perlu server, dan internet hanya diperlukan untuk tombol Jalankan. Di Firefox dan Safari, tombol itu tidak berfungsi jika halamannya dibuka dari berkas.

Skrip di folder `R/` bisa dijalankan sendiri-sendiri. Yang diperlukan:

- `tidyverse` untuk semua skrip, dan `posterior` untuk skrip 06, 07, 08, dan 09;
- `cmdstanr` dan CmdStan untuk bagian Stan di `08_hmc.R` dan `10_hierarkis.R`.

## Mengubah isinya

`index.html` disusun dari `src/` dan `R/`, jadi jangan diedit langsung. Pembangunannya memerlukan Node.js, tanpa package tambahan.

```sh
# setelah mengubah skrip R, perbarui keluarannya
Rscript R/03_grid.R > R/output/03_grid.txt

# susun ulang halaman
node build.mjs

# cocokkan hitungan JavaScript dengan R (memerlukan tidyverse, posterior, dan jsonlite)
Rscript tests/check.R

# uji isi: tebakan, soal, istilah, dan angka yang dikutip dari R
node tests/content.mjs

# uji tombol Jalankan: kode, package, dan keadaan ketika R gagal dimuat atau berhenti
node tests/runr.mjs

# uji pilihan tema
node tests/theme.mjs

# uji tampilan di layar HP dan tablet, setelah halaman disusun ulang (memerlukan Google Chrome)
node tests/hp.mjs
```

| Berkas | Isi |
|---|---|
| `src/math.js` | Distribusi, algoritma, dan data kasus |
| `src/modules.js` | Teks, slider, dan grafik tiap modul |
| `src/istilah.js` | Arti istilah yang muncul jika katanya ditekan |
| `src/history.js` | Sejarah singkat dan daftar rujukan |
| `src/runr.js` | Menjalankan kode R di browser |
| `src/chart.js`, `src/app.js`, `src/style.css` | Penggambar grafik, navigasi, dan tampilan |
| `src/theme.js` | Pilihan tema terang dan gelap |

## Tentang datanya

Semua data kasus dibuat untuk contoh, kecuali angka uji di modul Hamiltonian Monte Carlo, yang berasal dari Racine dkk. (1986) dengan cerita yang disesuaikan.

## Lisensi

- **Kode** (skrip R, JavaScript, CSS, build, dan tes): [MIT](LICENSE-CODE).
- **Teks dan grafik** (cerita kasus, penjelasan, sejarah, soal, dan README ini), termasuk teks yang tertulis di dalam `src/` dan `index.html`: [CC BY 4.0](LICENSE-CONTENT).

Contoh atribusi: “Belajar Bayesian” oleh Ridson Al Farizal P, https://ridsonap.github.io/learn-bayesian/, berlisensi CC BY 4.0. Sebutkan juga jika ada yang Anda ubah.
