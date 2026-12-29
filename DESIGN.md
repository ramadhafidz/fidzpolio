# fidzpolio · Sistem desain

## Arah visual — Swiss Editorial × Pixel Art

Portofolio Hafidz Ramadhan memadukan tata letak editorial bergaya Swiss dengan pixel art. Grid, judul besar, nomor indeks, dan garis mendatar memandu pembaca. Karakter dan objek piksel mengundang mereka untuk berinteraksi.

Logo memperlihatkan hubungan keduanya dalam satu objek. Dalam keadaan diam, huruf dan wajah memakai **bentuk vektor geometris** dengan kurva halus. Saat berinteraksi, bentuk yang sama berubah menjadi **pixel art** dengan tepi bertangga. Mata, antena, dan titik violet tetap berada di tempat yang mudah dikenali sepanjang transisi.

### Cara memadukan keduanya

- **Hero** mempertemukan kedua gaya sejak halaman dibuka. Biarkan piksel bergerak di ruang kosong di atas judul. Jaga bentuk huruf, kontras, dan posisi teks saat bidang piksel merespons penunjuk.
- **Selected Work, Experience, dan About** mengutamakan keterbacaan. Pertahankan tipografi editorial untuk judul, isi, dan navigasi. Jika memakai aksen piksel, pilih detail kecil seperti ikon yang menandai interaksi.
- **Saat mengubah bentuk**, pertahankan siluet utama, warna aksen, dan fungsi objek. Gunakan satu ukuran piksel dasar per ilustrasi. Susun kurva sebagai undakan yang jelas dan periksa hasilnya pada ukuran tampil sebenarnya.

![Contoh tipografi, palet, tombol, baris indeks, dan ilustrasi proyek](docs/fidzpolio.png)

## Cara memakai panduan ini

Mulai dari pola yang paling dekat dengan isi baru. Gunakan **Selected Work** untuk tiga karya utama, **Experience** untuk kontribusi, **Playground** untuk eksplorasi, **About** untuk pendidikan dan profil, serta **Contact** untuk email dan tautan profesional. Pertahankan tepi kiri, urutan judul, dan gaya interaksi saat isi berubah.

- [Token CSS](src/styles/tokens.css) menentukan warna, keluarga huruf, lebar, dan jarak global. Pakai nama variabel dalam CSS. Nilai di bawah membantu saat membuat desain.
- [Stylesheet utama](src/app/portfolio.css) dan [beranda](src/app/page.tsx) memuat pola yang bisa dipakai ulang. Jika keputusan visual global berubah, perbarui panduan dan contoh terkait bersama implementasinya.
- [MiMic Ledger](https://mimic.snurm.dev/?d=ledg) menjadi referensi awal untuk ritme tipografi dan struktur koran. Gunakan identitas, isi, dan ilustrasi milik fidzpolio.

## Identitas dan bahasa

Gunakan [BrandLockup](src/components/BrandLockup.tsx) utuh di kiri atas. Gunakan nama **fidzpolio** dalam huruf kecil. Huruf “o” terakhir selalu berupa wajah dengan antena bertitik violet. Di dalam kalimat, tulis `fidzpolio` tanpa titik tambahan. Nama pemilik ditulis **Hafidz Ramadhan**.

Tulis isi situs dalam bahasa Inggris dengan sudut pandang orang pertama. Gunakan kalimat pendek dan kata kerja yang menjelaskan tindakan, misalnya “Explore my work” atau “Back to top”. Tulis judul dalam kapitalisasi kalimat dan biarkan CSS mengatur huruf kapital.

Tandai prototipe dan konsep dengan jelas. Tampilkan nama proyek, hasil, detail server, gambar, dan kontak hanya jika datanya sudah tersedia. Ikuti [ruang lingkup portofolio](scope-portfolio.md).

## Warna Arcade

Palet tetap memakai krem dan tinta near-black tanpa pengaturan tema. Playground dan Contact memakai latar gelap sebagai bagian dari komposisi halaman.

| Peran | Token | Nilai | Pemakaian |
| --- | --- | --- | --- |
| Warm cream | `--c-bg` | `#F4EFE6` | Latar halaman, teks tombol gelap |
| Near-black | `--c-fg` | `#101014` | Tinta utama, tombol |
| Lime green | `--c-lime` | `#A3E635` | Interaksi tombol hero |
| Lime gelap | `--lime-deep` | `#65A30D` | Aksen dekoratif pada krem. Hindari sebagai teks kecil. |
| Violet | `--c-accent` | `#7C3AED` | Aksen pada krem, termasuk logo, Ledger, judul hero, tautan dan fokus |
| Soft violet | `--c-accent-on-dark` | `#8B5CF6` | Aksen grafis pada bidang gelap |

Gunakan **violet pada krem** dan **soft violet pada near-black**. Untuk teks kecil di bidang gelap, gunakan krem atau lime. Kontras soft violet terhadap near-black sebesar 4,48∶1, sedikit di bawah target 4,5∶1 untuk teks biasa. Pasangkan tombol lime dengan teks near-black.

Turunkan warna netral dengan mencampur tinta ke dalam krem di ruang sRGB. Gunakan 4% tinta untuk bidang Experience (`--c-paper`), 16% untuk garis halus (`--c-line`), 45% untuk penghubung (`--c-line-strong`) dan 70% untuk teks sekunder (`--c-muted`). Teks seleksi memakai krem (`--c-accent-ink`) di atas violet.

## Tipografi

Gunakan [font lokal](src/app/fonts.ts). Ukuran mengikuti lebar layar melalui `clamp()`. Jaga jarak huruf rapat pada judul dan longgar pada label.

| Elemen | Huruf dan bobot | Ukuran | Tinggi baris / jarak huruf |
| --- | --- | --- | --- |
| Hero | Archivo 900 | `clamp(3.4rem, 8.6vw, 8.125rem)` | 0.78 / −0.065em |
| Hero sampai 760 px | Archivo 900 | `clamp(2.75rem, 16vw, 6rem)` | 0.88 / −0.065em |
| Judul bagian | Archivo 900 | `min(7vw, 10vh, 6.5rem)` pada panel horizontal | 0.87 / −0.055em |
| Pilihan proyek | Archivo 850 | `clamp(1.85rem, 3.3vw, 3.25rem)` | 1 / −0.045em |
| Isi | General Sans 400 | `1rem` | 1.55 / normal |
| Label bagian dan nomor indeks | Azeret Mono 500 | `0.68rem` | Mengikuti isi / +0.04em |
| Nama pada logo | SVG khusus | 9rem, lalu 7.25rem pada ponsel | Proporsional |

Batasi judul bagian hingga 16ch dan paragraf pendamping hingga 25rem pada desktop. Pada tagline “Weird ideas that work.”, gunakan huruf kecil pixel art violet untuk “ideas”. Bentuk huruf digambar dalam SVG dengan grid 34 × 10, dengan teks yang tetap tersedia bagi pembaca layar. Perbesar “ideas” hingga 134% dan miringkan 14,5° ke atas ke arah kanan hingga menumpuk di depan tiga kata lainnya. Gunakan garis tepi krem tipis agar setiap huruf tetap terbaca. Sisakan ruang kosong di atas judul untuk bidang piksel interaktif.

## Tata letak

- Gunakan `.wrap` dengan lebar maksimum **1160 px** dan margin otomatis. Jarak minimum dari tepi layar mengikuti `--gutter` sebesar `clamp(1.25rem, 5vw, 5rem)`.
- Gunakan `.chapter-inner` dengan jarak vertikal `--section-space` sebesar `clamp(5rem, 10vw, 9rem)`. Di dalam bagian, gunakan jarak 8 px untuk elemen berpasangan, 16 px antarkolom dan 24 px untuk bantalan vertikal baris indeks.
- Buka setiap bagian beranda langsung dengan judul, tanpa garis pembuka, kotak warna, atau label bernomor. Pisahkan baris dengan garis 1 px. Tutup halaman dengan garis ganda 3 px. Utamakan bidang datar dan sudut siku.
- Gunakan `.feature-grid` untuk dua kolom setara. Garis grid vertikal yang terlihat hanya muncul pada hero desktop.

| Lebar layar | Penyesuaian |
| --- | --- |
| Di atas 760 px | Hero dua kolom dengan judul di kiri bawah serta ringkasan dan aksi di kanan bawah. Logo menempati area setinggi 72 px. |
| Sampai 760 px | Susun judul dan ringkasan secara vertikal. Sembunyikan garis grid hero. Tampilkan tiga proyek berurutan dengan tautan ke masing-masing studi kasus. |
| Sampai 480 px | Logo menempati area setinggi 66 px. Susun tautan footer dalam beberapa baris. |

### Ruang kosong dan ritme

[Champions for Good Club](https://www.champions4good.club/) menjadi acuan untuk ruang kosong dan gerak tipografi. Pertahankan palet Arcade, font lokal, dan ilustrasi fidzpolio. Pada panel horizontal yang memiliki maskot, sejajarkan kedua kolom di bawah. Sisakan ruang di atas konten untuk gerakan maskot. Experience memasangkan judul besar di kiri dengan tiga kontribusi di kanan. Pada susunan vertikal, beri jarak antarkarya sebesar `--section-space`. Beri pembuka studi kasus ruang sedikitnya 80svh sebelum panduan dan catatan teknis.

## Pola komponen

**Logo dan navigasi.** Tampilkan hanya logo di kiri atas, tanpa bilah latar atau menu. Logo tetap di pojok kiri atas saat halaman bergulir dan menaut ke awal beranda. Gunakan mode campuran `difference` agar huruf tampak gelap di atas krem dan terang di atas tinta. Titik antena berubah dari violet ke lime saat latar berganti dari terang ke gelap. Pertahankan tautan langsung ke tiap bagian lewat URL. Sediakan akses langsung ke CV dari hero, About dan footer.

**Selected Work.** Pasangkan indeks interaktif di kiri dengan pratinjau di kanan. Sejajarkan bagian atas kedua kolom tepat di bawah ruang logo. Tampilkan teknologi pada pratinjau masing-masing proyek. Urutkan ApproveIt, nixos-pulse, lalu luma-dots. Beri label “Concept art” pada ilustrasi orisinal. Gunakan [data proyek](src/data/portfolio.ts) untuk menjaga konsistensi kartu dan halaman detail.

**Studi kasus.** Semua halaman `/work/[slug]/` bergulir vertikal. Tampilkan konteks, teknologi, status akses, ilustrasi, keputusan teknis dan hasil yang bisa dibuktikan. Panduan interaktif hanya menjelaskan alur. Lindungi dokumen klien, host dan jaringan privat.

**Experience dan Playground.** Bedakan kerja klien, kontribusi open source dan server pribadi. Gunakan karya eksperimen sebagai contoh visual. Muat GIF CRT hanya saat diminta dan sediakan kontrol untuk menghentikannya.

**About dan Contact.** Cantumkan pendidikan, profil singkat, CV, email, LinkedIn dan GitHub. Perbarui semester, sumber CV di `docs/cv.html`, dan berkas PDF bersama-sama.

## Interaksi dan gerak

| Elemen | Perilaku |
| --- | --- |
| Logo | Saat hover, fokus keyboard, atau sentuhan, karakter melirik ke kiri dan memulai gelombang perubahan huruf ke bentuk piksel. Kepala, mata, antena, dan titik violet ikut berubah. Karakter mengedipkan satu mata sebelum gelombang berbalik. Saat gerak dikurangi, pertahankan wajah vektor. |
| Bidang hero | Sisakan ruang di atas judul untuk sel Ledger. Gerakan penunjuk memperkuat warnanya dan klik memicu gelombang. Maskot transisi pertama muncul saat masuk ke Experience. |
| Maskot Experience, Playground, dan About | Setelah mendarat, maskot mengambang pelan, berkedip, dan mengikuti kursor dengan matanya. Klik, ketuk, Enter, atau spasi membuatnya melompat dan mengedipkan satu mata. Di Experience centangnya memantul diiringi percikan piksel. Di Playground maskot melesat dengan jejak warna dan di About mengirim hati. Hentikan animasi saat maskot keluar layar. Saat gerak dikurangi, tampilkan ilustrasi statis. |
| Indeks proyek | Pertahankan tinggi pratinjau saat pilihan berubah. Geser ilustrasi beserta ringkasan 10 px sesuai arah pilihan sambil memudarkan pratinjau sebelumnya. Di ponsel, munculkan tiap proyek saat mendekati layar. |
| Hero ke Selected Work | Geser panel langsung ke judul dan pratinjau proyek. Animasi mengejar piksel violet disimpan di [MascotFlight](src/components/MascotFlight.tsx) untuk digunakan kembali. Versi vertikal tersedia sebagai aksi `chase` di [ChapterMascot](src/components/ChapterMascot.tsx). |
| Aksi utama `.button` | Satu aksi utama per kelompok. Tinggi minimum 48 px, latar tinta dan ikon 16 px. Saat hover, naikkan tombol 2 px dalam 180 ms. Di hero, ubah latar tombol menjadi lime dengan teks dan panah near-black saat hover, fokus keyboard, atau ditekan. Di luar hero, ubah latar menjadi violet saat hover. |
| Tautan `.text-link` | Tinggi minimum 44 px dan garis bawah violet 1 px. Saat hover, teks berubah violet dalam 180 ms. |
| Fokus keyboard | Tampilkan garis luar 2 px seketika dengan jarak 4 px. |
| Pembuka hero | Kata muncul dari bawah selama 1 detik dengan jeda antarkata 79 ms. Ringkasan dan tombol menyusul, masing-masing selama 700 ms. |
| Bagian baru | Pakai `data-reveal` sekali pada kelompok isi. Pada susunan vertikal, naik 24 px sambil muncul selama 700 ms dengan `power3.out`. |
| Progres | Garis atas 2 px mengikuti posisi baca. |

Pada layar minimal 960 × 680 px, gulir vertikal menggeser Hero, Selected Work, Experience, Playground dan About ke kiri. Setiap bagian menempati satu layar. Gunakan jarak gulir dua kali tinggi layar per transisi horizontal (`--chapter-step`) dengan `scrub: 0.72` agar gerak terasa lebih lambat. Beri jeda di posisi baca, munculkan judul dari bawah huruf demi huruf, lalu susulkan baris dan ilustrasi. Di Experience, maskot memantul, mendapat tanda centang hijau, lalu tetap terlihat bersama centangnya di atas judul. Maskot berputar dengan jejak warna di Playground, mengedip dengan dua hati piksel di About, lalu mengirim amplop di Contact. Sesuaikan tinggi lompatan dengan ruang di atas judul. Pada bagian vertikal yang memiliki maskot, sisakan ruang sebesar lebar maskot ditambah tinggi area logo di atas judul. Mulai animasi saat judul memasuki layar dan akhiri saat bagian mencapai 15% dari tepi atas layar atau batas gulir halaman. Ikat gerakan ke posisi gulir agar pengunjung dapat membaliknya kapan saja. Contact mengikuti gulir vertikal dengan ruang di atas judul sebesar lebar maskot ditambah 1,5rem. Maskot mengirim amplop lalu menghilang saat bagian mencapai tepi atas layar. Sembunyikan maskot Contact saat gerak dikurangi. Pada layar lebih kecil dan saat pengurangan gerak aktif, susun semua bagian secara vertikal.

Gunakan [Motion](src/components/Motion.tsx) dan gulir bawaan browser. Hindari penguncian layar, parallax, dan pengambilalihan gulir. Batasi efek yang mengikuti posisi penunjuk pada hero. Pastikan tombol tetap bisa digunakan tanpa hover.

Saat `prefers-reduced-motion: reduce` aktif, tampilkan isi langsung, hentikan gerakan dekoratif, dan sembunyikan progres.

## Pemeriksaan sebelum menggabungkan perubahan

- [ ] Periksa logo saat diam, di tengah transisi, dan dalam bentuk piksel. Pastikan wajah tetap dikenali dan lebar logo tetap sama.
- [ ] Bandingkan posisi logo, tepi judul, garis, dan jarak antarbagian pada lebar 320, 390, 768, 1024, dan 1440 px.
- [ ] Sejajarkan tepi kiri logo dengan `.wrap`.
- [ ] Coba judul panjang dan pembesaran teks. Pastikan kata, ikon, serta garis fokus tidak terpotong.
- [ ] Uji tautan “Skip to content”, urutan Tab dan tombol sentuh. Pastikan garis fokus terlihat utuh.
- [ ] Periksa kontras teks di atas bidang piksel saat diam dan bergerak. Ulangi pemeriksaan dengan pengurangan gerak aktif.
