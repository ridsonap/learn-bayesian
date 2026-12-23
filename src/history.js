/* Sources, and a short history of each method. Each claim was checked against the source linked beside it. */
// key: [citation starting with "Authors (year)", DOI, arXiv id or web address]
const REF = {
  bda3: ['Gelman, Carlin, Stern, Dunson, Vehtari & Rubin (2013). <i>Bayesian Data Analysis</i>, edisi 3. CRC Press.'],
  mcelreath: ['McElreath (2020). <i>Statistical Rethinking</i>, edisi 2. CRC Press. Titik mulai yang ramah untuk pengguna R.'],
  bayes: ['Bayes (1763). An essay towards solving a problem in the doctrine of chances.', '10.1098/rstl.1763.0053'],
  stigler: ['Stigler (1986). Laplace’s 1774 memoir on inverse probability. Memuat terjemahan Inggris makalah Laplace.', '10.1214/ss/1177013620'],
  fienberg: ['Fienberg (2006). When did Bayesian inference become “Bayesian”?', '10.1214/06-BA101'],
  raiffa: ['Raiffa & Schlaifer (1961). <i>Applied Statistical Decision Theory</i>. Harvard University.'],
  naylor: ['Naylor & Smith (1982). Applications of a method for the efficient computation of posterior distributions.', '10.2307/2347995'],
  eckhardt: ['Eckhardt (1987). Stan Ulam, John von Neumann, and the Monte Carlo method. <i>Los Alamos Science</i> 15, 131–137.', 'https://sgp.fas.org/othergov/doe/lanl/pubs/00326867.pdf'],
  metropolis87: ['Metropolis (1987). The beginning of the Monte Carlo method. <i>Los Alamos Science</i> 15, 125–130.', 'https://sgp.fas.org/othergov/doe/lanl/pubs/00326866.pdf'],
  ulam: ['Metropolis & Ulam (1949). The Monte Carlo method.', '10.1080/01621459.1949.10483310'],
  smith: ['Smith & Gelfand (1992). Bayesian statistics without tears: a sampling–resampling perspective.', '10.1080/00031305.1992.10475856'],
  kahn: ['Kahn & Marshall (1953). Methods of reducing sample size in Monte Carlo computations.', '10.1287/opre.1.5.263'],
  barton: ['Barton, Nakayama & Schruben (2017). History of improving statistical efficiency.', '10.1109/WSC.2017.8247788'],
  kloek: ['Kloek & van Dijk (1978). Bayesian estimates of equation system parameters: an application of integration by Monte Carlo.', '10.2307/1913641'],
  geweke: ['Geweke (1989). Bayesian inference in econometric models using Monte Carlo integration.', '10.2307/1913710'],
  vehtari24: ['Vehtari dkk. (2024). Pareto smoothed importance sampling.', 'arXiv:1507.02646'],
  tierney: ['Tierney & Kadane (1986). Accurate approximations for posterior moments and marginal densities.', '10.1080/01621459.1986.10478240'],
  rue: ['Rue, Martino & Chopin (2009). Approximate Bayesian inference for latent Gaussian models (INLA).', '10.1111/j.1467-9868.2008.00700.x'],
  metropolis: ['Metropolis dkk. (1953). Equation of state calculations by fast computing machines.', '10.1063/1.1699114'],
  gubernatis: ['Gubernatis (2005). Marshall Rosenbluth and the Metropolis algorithm.', '10.1063/1.1887186'],
  hastings: ['Hastings (1970). Monte Carlo sampling methods using Markov chains and their applications.', '10.1093/biomet/57.1.97'],
  robert: ['Robert & Casella (2011). A short history of Markov chain Monte Carlo.', 'arXiv:0808.2902'],
  geman: ['Geman & Geman (1984). Stochastic relaxation, Gibbs distributions, and the Bayesian restoration of images.', '10.1109/TPAMI.1984.4767596'],
  gelfand: ['Gelfand & Smith (1990). Sampling-based approaches to calculating marginal densities.', '10.1080/01621459.1990.10476213'],
  roberts: ['Roberts, Gelman & Gilks (1997). Weak convergence and optimal scaling of random walk Metropolis algorithms.', '10.1214/aoap/1034625254'],
  duane: ['Duane dkk. (1987). Hybrid Monte Carlo.', '10.1016/0370-2693(87)91197-X'],
  neal96: ['Neal (1996). <i>Bayesian Learning for Neural Networks</i>. Springer.', '10.1007/978-1-4612-0745-0'],
  neal11: ['Neal (2011). MCMC using Hamiltonian dynamics.', 'arXiv:1206.1901'],
  hoffman: ['Hoffman & Gelman (2014). The No-U-Turn Sampler.', 'arXiv:1111.4246'],
  betancourt: ['Betancourt (2017). A conceptual introduction to Hamiltonian Monte Carlo.', 'arXiv:1701.02434'],
  racine: ['Racine dkk. (1986). Bayesian methods in practice: experiences in the pharmaceutical industry.', '10.2307/2347264'],
  gelman92: ['Gelman & Rubin (1992). Inference from iterative simulation using multiple sequences.', '10.1214/ss/1177011136'],
  geyer: ['Geyer (1992). Practical Markov chain Monte Carlo.', '10.1214/ss/1177011137'],
  vehtari21: ['Vehtari dkk. (2021). Rank-normalization, folding, and localization: an improved R-hat.', '10.1214/20-BA1221'],
  guttman: ['Guttman (1967). The use of the concept of a future observation in goodness-of-fit problems.', '10.1111/j.2517-6161.1967.tb00676.x'],
  box: ['Box (1980). Sampling and Bayes’ inference in scientific modelling and robustness.', '10.2307/2982063'],
  rubin: ['Rubin (1984). Bayesianly justifiable and relevant frequency calculations for the applied statistician.', '10.1214/aos/1176346785'],
  gelman96: ['Gelman, Meng & Stern (1996). Posterior predictive assessment of model fitness via realized discrepancies. <i>Statistica Sinica</i> 6, 733–807.', 'https://www3.stat.sinica.edu.tw/statistica/oldpdf/A6n41.pdf'],
  gabry: ['Gabry dkk. (2019). Visualization in Bayesian workflow.', 'arXiv:1709.01449'],
  stein: ['Stein (1956). Inadmissibility of the usual estimator for the mean of a multivariate normal distribution.', '10.1525/9780520313880-018'],
  james: ['James & Stein (1961). Estimation with quadratic loss. Tautan menuju cetak ulang 1992.', '10.1007/978-1-4612-0919-5_30'],
  lindley: ['Lindley & Smith (1972). Bayes estimates for the linear model.', '10.1111/j.2517-6161.1972.tb00885.x'],
  fay: ['Fay & Herriot (1979). Estimates of income for small places.', '10.1080/01621459.1979.10482505'],
  gelman06: ['Gelman (2006). Prior distributions for variance parameters in hierarchical models (comment on article by Browne and Draper).', '10.1214/06-BA117A'],
};

// mengapa: the gap the method filled. lini: [year, who, what, reference keys], oldest first
const SEJARAH = {
  bayes: {
    mengapa: 'Sebelum Bayes, hitungan peluang berjalan satu arah: peluangnya sudah diketahui, lalu dihitung hasil percobaan yang mungkin muncul. Bayes mengerjakan arah sebaliknya. Hasil percobaannya sudah terlihat, dan yang dicari adalah peluangnya.',
    lini: [
      ['1763', 'Thomas Bayes', 'Esainya ditemukan Richard Price setelah Bayes meninggal, lalu terbit di jurnal Royal Society. Price menulis bahwa aturan De Moivre yang lebih lama hanya eksak jika percobaannya tak terhingga banyak, dan belum ada yang memecahkan arah sebaliknya.', ['bayes']],
      ['1774', 'Pierre-Simon Laplace', 'Pada usia 25 tahun ia merumuskan prinsip yang sama, hampir pasti tanpa mengetahui karya Bayes. Gagasan ini menyebar lewat makalahnya, sedangkan esai Bayes diabaikan sampai setelah 1780.', ['stigler']],
      ['1950', 'Kata “Bayesian”', 'Sejauh yang tercatat, istilah ini pertama kali dicetak dalam tulisan R. A. Fisher. Sebelumnya orang menyebutnya peluang terbalik (<i>inverse probability</i>).', ['fienberg']],
    ],
  },
  beta: {
    mengapa: 'Bayes dan Laplace memecahkan soal proporsi dengan anggapan semua nilai sama mungkin. Prior konjugat menambahkan yang kurang: pengetahuan lama ikut dihitung, dan rumus posteriornya tetap sederhana.',
    lini: [
      ['1763', 'Thomas Bayes', 'Soal dalam esainya sama dengan soal modul ini: setelah sekian kali berhasil dan sekian kali gagal, seberapa mungkin peluang yang sebenarnya berada di antara dua nilai?', ['bayes']],
      ['1774', 'Pierre-Simon Laplace', 'Menurunkan posterior Beta untuk peluang terambilnya tiket putih, dengan prior datar.', ['stigler']],
      ['1961', 'Howard Raiffa & Robert Schlaifer', 'Memperkenalkan prior konjugat lewat buku mereka di Harvard. Schlaifer menilai pelajaran statistik saat itu tidak menjawab masalah utama pebisnis, yaitu mengambil keputusan dalam ketidakpastian.', ['raiffa', 'fienberg']],
    ],
  },
  grid: {
    mengapa: 'Prior konjugat hanya tersedia untuk sebagian model. Untuk yang lain, cara paling langsung adalah menghitung posterior titik demi titik. Cara ini tidak punya satu penemu, karena ia adalah integrasi numerik biasa yang dipakai untuk posterior.',
    lini: [
      ['1982', 'J. C. Naylor & A. F. M. Smith', 'Memakai kuadratur Gauss supaya posterior bisa dihitung secara efisien untuk beragam masalah. Contoh mereka menunjukkan bahwa hasilnya bisa jauh berbeda dari pendekatan normal baku.', ['naylor']],
      ['1990', 'Alan Gelfand & A. F. M. Smith', 'Smith yang sama kemudian ikut menulis makalah yang membawa statistikawan ke metode sampling. Cara itu tetap jalan ketika parameternya terlalu banyak untuk grid.', ['gelfand', 'robert']],
    ],
  },
  sampel: {
    mengapa: 'Banyak peluang sulit dihitung dengan rumus, padahal kejadiannya mudah ditiru. Monte Carlo mengganti rumus dengan percobaan: ulangi berkali-kali, lalu hitung berapa kali kejadian itu muncul.',
    lini: [
      ['Awal 1930-an', 'Enrico Fermi', 'Menurut muridnya, Emilio Segrè, Fermi sudah memakai cara ini di Roma untuk soal neutron, dengan mesin hitung kecil. Ia tidak pernah menerbitkannya.', ['metropolis87']],
      ['1946', 'Stanislaw Ulam', 'Selagi memulihkan diri dari sakit, ia bermain solitaire dan ingin tahu peluang menangnya. Setelah lama mencoba dengan kombinatorika, ia terpikir cara yang lebih praktis: mainkan seratus kali, lalu hitung berapa kali menang. Gagasan itu ia bawa ke John von Neumann.', ['eckhardt']],
      ['1947–1949', 'Nicholas Metropolis', 'Mengusulkan nama Monte Carlo. Ulam punya paman yang suka meminjam uang dari kerabat karena “harus pergi ke Monte Carlo”, kawasan kasino di Monako. Makalahnya bersama Ulam, dengan nama itu, terbit pada 1949.', ['metropolis87', 'ulam']],
      ['1992', 'A. F. M. Smith & Alan Gelfand', 'Mengingatkan bahwa distribusi dan sampel saling mewakili: distribusi menghasilkan sampel, dan dari sampel distribusinya bisa disusun kembali secara kira-kira. Dengan sudut pandang ini, Bayes bisa dipahami hampir tanpa kalkulus.', ['smith']],
    ],
  },
  importance: {
    mengapa: 'Monte Carlo biasa boros ketika kejadian yang dicari jarang muncul: hampir semua sampelnya terbuang. Importance sampling sengaja memperbanyak sampel di daerah yang penting, lalu mengoreksinya dengan bobot.',
    lini: [
      ['1949–1953', 'G. Goertzel, Herman Kahn & Andrew Marshall', 'Lahir dari hitungan partikel yang menembus pelindung radiasi, dan mula-mula disebut <i>quota sampling</i>. Kahn dan Marshall memuatnya dalam makalah 1953 tentang cara mengurangi jumlah sampel. Siapa yang pertama memikirkannya sulit dipastikan.', ['kahn', 'barton']],
      ['1978', 'T. Kloek & H. K. van Dijk', 'Memakainya untuk posterior model ekonomi, sehingga prior bisa dipilih dengan lebih bebas.', ['kloek']],
      ['1989', 'John Geweke', 'Merumuskan kapan hasilnya menuju nilai yang benar, dan cara mengukur ketelitiannya.', ['geweke']],
    ],
  },
  laplace: {
    mengapa: 'Laplace ingin tahu bentuk posterior Beta ketika datanya sangat banyak. Integralnya sulit dihitung langsung, jadi ia mendekatinya dengan kurva normal di sekitar puncak.',
    lini: [
      ['1774', 'Pierre-Simon Laplace', 'Teknik ini muncul dalam makalah yang sama dengan posterior Beta, dan masih dipakai untuk mempelajari posterior sampai sekarang.', ['stigler']],
      ['1986', 'Luke Tierney & Joseph Kadane', 'Menghampiri rata-rata dan ragam posterior cukup dari puncak dan lengkungannya, umumnya seteliti cara yang butuh turunan ketiga. Syaratnya, posterior berpuncak satu.', ['tierney']],
      ['2009', 'Håvard Rue, Sara Martino & Nicolas Chopin', 'INLA menjawab lambatnya MCMC pada model Gaussian laten. Menurut mereka, hitungan yang butuh berjam-jam sampai berhari-hari menjadi beberapa detik atau menit.', ['rue']],
    ],
  },
  metropolis: {
    mengapa: 'Monte Carlo biasa gagal pada soal dengan ratusan dimensi, karena hampir semua titik acaknya jatuh di daerah yang peluangnya mendekati nol. Algoritma Metropolis membuat titiknya berjalan, sehingga lebih sering berada di daerah yang penting.',
    lini: [
      ['1953', 'Nicholas Metropolis, Arianna & Marshall Rosenbluth, Augusta & Edward Teller', 'Dibuat di Los Alamos untuk menghitung sifat zat dari molekul yang saling berinteraksi, dengan komputer MANIAC. Menurut penuturan Marshall Rosenbluth, ia dan Arianna yang mengerjakannya, dan Arianna menulis programnya.', ['metropolis', 'gubernatis']],
      ['1970', 'W. K. Hastings', 'Memperluasnya sehingga usulan tidak harus simetris, dan memakainya untuk soal statistik. Karena itu namanya kini Metropolis–Hastings.', ['hastings']],
      ['1990-an', 'Baru dipakai luas', 'Perlu lebih dari 30 tahun sampai statistikawan banyak memakainya, sebagian karena komputer saat itu belum cukup kuat.', ['robert']],
    ],
  },
  gibbs: {
    mengapa: 'Gibbs sampling tidak lahir untuk memperbaiki Metropolis. Soalnya adalah gambar yang rusak: semua piksel saling bergantung sehingga sulit diambil sekaligus, tetapi satu piksel mudah diambil jika tetangganya sudah diketahui.',
    lini: [
      ['1970', 'W. K. Hastings', 'Makalahnya sudah memuat contoh yang memperbarui satu komponen setiap kali, tetapi bagian itu luput dari perhatian.', ['hastings', 'robert']],
      ['1984', 'Stuart & Donald Geman', 'Dua bersaudara ini memakainya untuk memulihkan gambar. Namanya diambil dari distribusi Gibbs, yang berasal dari fisikawan J. W. Gibbs (1839–1903).', ['geman', 'robert']],
      ['1990', 'Alan Gelfand & A. F. M. Smith', 'Menunjukkan bahwa cara ini cocok untuk banyak model Bayesian yang lazim. Sejak itu MCMC menyebar di kalangan statistikawan.', ['gelfand', 'robert']],
      ['1991', 'Program BUGS', 'Membuat Gibbs sampling bisa dipakai tanpa menulis algoritmanya sendiri.', ['robert']],
    ],
  },
  hmc: {
    mengapa: 'Langkah acak Metropolis menjelajah dengan lambat: langkah kecil tidak jauh, langkah besar sering ditolak. HMC memakai kemiringan posterior, sehingga usulannya bisa jauh dan tetap sering diterima.',
    lini: [
      ['1987', 'Simon Duane, Anthony Kennedy, Brian Pendleton & Duncan Roweth', 'Menggabungkan simulasi gerak molekul dengan Metropolis untuk fisika partikel, dengan nama Hybrid Monte Carlo. Langkah terima atau tolak menghapus galat dari hitungan geraknya.', ['duane', 'neal11']],
      ['1996', 'Radford Neal', 'Membawanya ke statistik untuk jaringan saraf Bayesian. Kemudian ia lebih suka menyebutnya Hamiltonian Monte Carlo, karena lebih menggambarkan caranya.', ['neal96', 'neal11']],
      ['2014', 'Matthew Hoffman & Andrew Gelman', 'NUTS mengatasi satu kelemahan HMC: banyaknya langkah L harus disetel sendiri. Jika L terlalu kecil, rantai kembali berjalan acak; jika terlalu besar, hitungannya terbuang. Stan memakai NUTS.', ['hoffman']],
    ],
  },
  diagnostik: {
    mengapa: 'MCMC selalu menghasilkan angka, termasuk ketika rantainya belum menjelajahi posterior. R-hat dan ESS dibuat untuk memeriksa apakah angka itu layak dipercaya.',
    lini: [
      ['1992', 'Andrew Gelman & Donald Rubin', 'Memperingatkan bahwa MCMC yang dipakai begitu saja bisa menyesatkan. Usul mereka: jalankan beberapa rantai dari titik awal yang menyebar, lalu bandingkan. Dari sinilah R-hat.', ['gelman92']],
      ['1992', 'Charles Geyer', 'Dalam edisi jurnal yang sama ia menganjurkan satu rantai panjang, dengan galat yang dihitung memakai metode deret waktu. Cara menghitung ESS sekarang memakai teknik dari makalah ini.', ['geyer', 'vehtari21']],
      ['2021', 'Aki Vehtari dkk.', 'Menunjukkan bahwa R-hat lama bisa meloloskan rantai yang bermasalah, misalnya jika ekornya tebal atau sebarannya berbeda antar-rantai. Versi barunya memakai peringkat.', ['vehtari21']],
    ],
  },
  cek: {
    mengapa: 'Posterior dihitung dengan menganggap modelnya benar. Jika modelnya jauh dari kenyataan, hasilnya tetap keluar rapi, dan bisa sangat menyesatkan. Karena itu modelnya sendiri perlu diperiksa.',
    lini: [
      ['1967', 'Irwin Guttman', 'Menilai model dengan membandingkan data yang teramati dengan ramalan untuk pengamatan mendatang. Contohnya mencakup distribusi binomial, Poisson, dan normal.', ['guttman', 'gelman96']],
      ['1980–1984', 'George Box & Donald Rubin', 'Box melihat dua bagian dalam sebuah model: ramalannya dipakai untuk mengkritik model, dan posteriornya untuk estimasi. Ramalan itu ia ambil dari prior. Rubin menyarankan ramalan dari posterior, dan memberi definisi formalnya.', ['box', 'rubin', 'gelman96']],
      ['1996', 'Andrew Gelman, Xiao-Li Meng & Hal Stern', 'Memperluasnya untuk ukuran ketidakcocokan yang lebih umum, dengan simulasi dari posterior. Contoh pembukanya model Poisson untuk pemindaian otak, yang ternyata jelas tidak cocok dengan datanya.', ['gelman96']],
      ['2019', 'Jonah Gabry dkk.', 'Menganjurkan melihat data tiruan dari prior sebelum menghitung posterior. Dalam contoh polusi udara mereka, prior lebar yang kadang dianjurkan menghasilkan data yang sama sekali mustahil.', ['gabry']],
    ],
  },
  hierarki: {
    mengapa: 'Jika tiap daerah dihitung sendiri-sendiri, hasil daerah bersampel kecil mudah melenceng jauh. Model hierarkis membuat daerah-daerah itu saling meminjam informasi.',
    lini: [
      ['1956–1961', 'Charles Stein & Willard James', 'Stein membuktikan hal yang mengejutkan. Untuk tiga rata-rata atau lebih, menariknya ke satu titik bisa membuat galat totalnya, secara rata-rata, selalu lebih kecil daripada memakai rata-rata sampel apa adanya. Bersama James, ia lalu memberi rumus yang sederhana.', ['stein', 'james']],
      ['1972', 'Dennis Lindley & A. F. M. Smith', 'Menyusun gagasan serupa secara Bayesian untuk model linear, dengan menganggap parameter tiap kelompok berasal dari satu distribusi.', ['lindley']],
      ['1979', 'Robert Fay & Roger Herriot', 'Memakainya untuk pendapatan daerah berpenduduk di bawah 1.000 di Amerika Serikat. Galat rata-ratanya lebih kecil daripada estimasi dari sampel saja maupun rata-rata county (setingkat kabupaten).', ['fay']],
    ],
  },
};
