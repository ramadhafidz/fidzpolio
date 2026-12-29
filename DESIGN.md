# fidzpolio · Sistem desain

Portofolio Hafidz Ramadhan memakai gaya editorial. Judul besar mengarahkan perhatian, nomor kecil membantu pembaca menemukan bagian, dan garis mendatar memisahkan isi. Pengunjung bisa memindai pekerjaan Hafidz dengan cepat atau berhenti untuk bermain di Lab.

![Contoh tipografi, palet, tombol, baris indeks, dan panel Silicon Bay 03](docs/fidzpolio.png)

## Cara memakai panduan ini

Mulai dari pola yang paling dekat dengan isi baru. Gunakan **Focus** untuk daftar karya, **Systems** untuk menjelaskan alur, **Lab** untuk pengalaman interaktif, dan **About** untuk cerita singkat beserta tautan. Pertahankan tepi kiri, urutan judul, dan gaya interaksi saat isi berubah.

- [Token CSS](src/styles/tokens.css) menentukan warna, keluarga huruf, lebar, dan jarak global. Pakai nama variabel dalam CSS. Nilai di bawah membantu saat membuat desain.
- [Stylesheet utama](src/app/portfolio.css) dan [beranda](src/app/page.tsx) memuat pola yang bisa dipakai ulang. Jika keputusan visual global berubah, perbarui panduan dan contoh terkait bersama implementasinya.
- [MiMic Ledger](https://mimic.snurm.dev/?d=ledg) menjadi referensi awal untuk ritme tipografi dan struktur koran. Gunakan identitas, isi, dan ilustrasi milik fidzpolio.

## Identitas dan bahasa

Gunakan [BrandLockup](src/components/BrandLockup.tsx) utuh di kiri atas. Pertahankan empat bentuk geometris, nama **fidzpolio** dalam huruf kecil dan titik merah. Di dalam kalimat, tulis `fidzpolio` tanpa titik tambahan. Nama pemilik ditulis **Hafidz Ramadhan**.

Tulis isi situs dalam bahasa Inggris dengan sudut pandang orang pertama. Gunakan kalimat pendek dan kata kerja yang menjelaskan tindakan, misalnya “Explore my work” atau “Back to top”. Tulis judul dalam kapitalisasi kalimat dan biarkan CSS mengatur huruf kapital.

Tandai prototipe dan konsep dengan jelas. Tampilkan nama proyek, hasil, detail server, gambar, dan kontak hanya jika datanya sudah tersedia. Ikuti [ruang lingkup portofolio](scope-portfolio.md).

## Warna

| Peran | Token | Nilai | Pemakaian |
| --- | --- | --- | --- |
| Latar utama | `--c-bg` | `#F3F2EE` | Halaman dan teks tombol gelap |
| Kertas | `--c-paper` | `#E4E2DB` | Bidang penuh untuk bagian Systems |
| Putih | `--c-surface` | `#FFFFFF` | Permukaan netral bila media memerlukannya |
| Tinta | `--c-fg` | `#111110` | Judul, garis utama, tombol, pita teknologi |
| Teks sekunder | `--c-muted` | `#565750` | Paragraf penjelas, keterangan, navigasi |
| Garis halus | `--c-line` | `#D0CEC5` | Pemisah dekoratif |
| Garis penghubung | `--c-line-strong` | `#96958C` | Hubungan antarlangkah |
| Vermilion | `--c-accent` | `#B52F1D` | Nomor, label, fokus, progres baca, satu kata pada hero |
| Teks di atas aksen | `--c-accent-ink` | `#FFFAF4` | Teks terseleksi |

Pertahankan satu aksen utama. Gunakan teks atau bentuk untuk memperjelas status. Warna asli ikon teknologi boleh muncul di pita teknologi. Palet permainan hanya berlaku di dalam panel Lab.

## Tipografi

Gunakan [font lokal](src/app/fonts.ts). Ukuran mengikuti lebar layar melalui `clamp()`. Jaga jarak huruf rapat pada judul dan longgar pada label.

| Elemen | Huruf dan bobot | Ukuran | Tinggi baris / jarak huruf |
| --- | --- | --- | --- |
| Hero | Archivo 900 | `clamp(3.4rem, 8.6vw, 8.5rem)` | 0.78 / −0.065em |
| Hero sampai 760 px | Archivo 900 | `clamp(2.45rem, 10.8vw, 4rem)` | 0.88 / −0.065em |
| Judul bagian | Archivo 850 | `clamp(2.4rem, 5.5vw, 5rem)` | 0.88 / −0.045em |
| Judul baris indeks | Archivo 850 | `clamp(1.4rem, 2.5vw, 2rem)` | Mengikuti isi / −0.02em |
| Isi | General Sans 400 | `1rem` | 1.55 / normal |
| Label bagian dan nomor indeks | Azeret Mono 500 | `0.68rem` | Mengikuti isi / +0.04em |
| Nama pada logo | Plus Jakarta Sans 700 | `1.16rem`, lalu `1rem` sampai 480 px | 1 / normal |

Batasi judul bagian hingga 16ch dan paragraf pendamping hingga 25rem pada desktop. Khusus hero, satu kata seperti “ideas” boleh memakai General Sans merah dalam huruf kecil. Sisakan ruang kosong di atas judul untuk bidang piksel interaktif.

## Tata letak

- Gunakan `.wrap` dengan lebar maksimum **1160 px** dan margin otomatis. Jarak minimum dari tepi layar mengikuti `--gutter` sebesar `clamp(1.25rem, 5vw, 5rem)`.
- Gunakan `.section` dengan jarak vertikal `--section-space` sebesar `clamp(5rem, 10vw, 9rem)`. Di dalam bagian, gunakan jarak 8 px untuk elemen berpasangan, 16 px antarkolom dan 24 px untuk bantalan vertikal baris indeks.
- Buka bagian dengan garis tinta 3 px, lalu beri jarak 16 px sebelum label. Pisahkan baris dengan garis 1 px. Tutup halaman dengan garis ganda 3 px. Utamakan bidang datar dan sudut siku.
- Pada `.section-heading`, judul menempati 8 dari 12 kolom dan ringkasan menempati 4 kolom, rata bawah. Garis grid vertikal yang terlihat hanya muncul pada hero desktop.

| Lebar layar | Penyesuaian |
| --- | --- |
| Di atas 760 px | Hero dua kolom dengan judul di kiri bawah serta ringkasan dan aksi di kanan bawah. Header setinggi 72 px. |
| Sampai 760 px | Susun judul dan ringkasan secara vertikal. Sembunyikan garis grid hero. Pertahankan nomor indeks di kiri dan letakkan deskripsi di bawah judul baris. Systems menjadi dua kolom langkah. |
| Sampai 480 px | Header setinggi 66 px. Tampilkan langkah Systems dalam satu kolom dan susun footer secara vertikal. |

## Pola komponen

**Navigasi.** Pertahankan header di atas saat halaman bergulir. Urutan tautan mengikuti isi beranda. Focus menuju `#fokus`, Systems menuju `#sistem`, Lab menuju `#lab`, dan About menuju `#tentang`. Sisakan ruang untuk header saat berpindah ke tujuan.

**Daftar karya.** Ikuti urutan `.section-heading` lalu `.focus-list`. Setiap `.focus-item` berisi nomor dua digit, nama karya, dan satu kalimat tentang kontribusi Hafidz. Gunakan tautan jika tujuan sudah tersedia. Untuk karya tanpa tautan, pertahankan tampilan teks biasa.

**Diagram.** Gunakan latar kertas, nomor dalam kotak kecil dan satu garis penghubung. Beri setiap langkah nama dan penjelasan singkat. Saat langkah bertumpuk, hilangkan garis dan pertahankan urutan baca.

**Lab.** Pertahankan judul editorial di luar panel permainan. Di dalamnya gunakan [palet GameBay](src/components/GameBay.tsx), latar `#25241F`, teks `#F4F2EB`, aksi `#DF7247`, dan status `#9AC2AD`. Panel dengan radius sudut 8 px membingkai kanvas 16∶9. Mulai 920 px, tempatkan kontrol di sebelah kanvas. Di bawah 920 px, letakkan kontrol di bawah kanvas sebelum daftar stasiun. Sampai 560 px, susun stasiun dalam satu kolom.

## Interaksi dan gerak

| Elemen | Perilaku |
| --- | --- |
| Aksi utama `.button` | Satu aksi utama per kelompok. Tinggi minimum 48 px, latar tinta dan ikon 16 px. Saat hover, ubah latar menjadi vermilion dan naikkan 2 px dalam 180 ms. |
| Tautan `.text-link` | Tinggi minimum 44 px dan garis bawah vermilion 1 px. Saat hover, teks berubah merah dalam 180 ms. |
| Fokus keyboard | Tampilkan garis luar 2 px seketika dengan jarak 4 px. Dalam Lab gunakan warna terang `#F3A27F` dan jarak 3 px. |
| Pembuka hero | Kata muncul dari bawah selama 1 detik dengan jeda antarkata 79 ms. Ringkasan dan tombol menyusul, masing-masing selama 700 ms. |
| Bagian baru | Pakai `data-reveal` sekali pada kelompok isi. Naik 14 px sambil muncul selama 520 ms dengan `power3.out`. |
| Progres dan pita teknologi | Garis atas 2 px mengikuti posisi baca. Pita bergerak mengikuti arah gulir dan kembali ke kecepatan dasar 20 px/detik. |

Gunakan [Motion](src/components/Motion.tsx) dan gulir bawaan browser. Hindari penguncian layar, parallax, dan pengambilalihan gulir. Batasi respons penunjuk dekoratif pada hero. Pastikan tombol tetap bisa digunakan tanpa hover.

Saat `prefers-reduced-motion: reduce` aktif, tampilkan isi langsung, hentikan gerakan dekoratif, sembunyikan progres, dan izinkan pita digeser manual. Pertahankan akses keyboard dan sentuh ke Lab. Pengunjung harus bisa melanjutkan membaca tanpa memainkan game.

## Pemeriksaan sebelum menggabungkan perubahan

- [ ] Bandingkan posisi logo, tepi judul, garis, dan jarak antarbagian pada lebar 320, 390, 768, 1024, dan 1440 px.
- [ ] Pastikan navigasi tetap di dalam `.wrap`. Pada 320 px, versi awal melewati batas kanan konten sekitar 19 px.
- [ ] Coba judul panjang dan pembesaran teks. Pastikan kata, ikon, serta garis fokus tidak terpotong.
- [ ] Uji tautan “Skip to content”, urutan Tab, tombol sentuh, dan tombol Esc untuk keluar dari permainan. Pastikan header tidak menutupi elemen yang sedang difokuskan.
- [ ] Periksa kontras teks di atas bidang piksel saat diam dan bergerak. Ulangi pemeriksaan dengan pengurangan gerak aktif.
