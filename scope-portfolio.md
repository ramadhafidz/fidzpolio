# Fidzpolio · Ruang lingkup portofolio

Fidzpolio memperkenalkan Hafidz Ramadhan kepada recruiter dan calon klien freelance. Gunakan bahasa Inggris untuk seluruh konten publik. Ikuti [DESIGN.md](DESIGN.md) untuk gaya Swiss Editorial × Pixel Art, tema Arcade dan gerak.

## Isi versi pertama

- Perkenalkan nama, pengembangan web, developer tooling dan Linux di hero. Tampilkan akses ke karya dan CV tanpa perlu melewati animasi pembuka panjang.
- Utamakan ApproveIt, nixos-pulse dan luma-dots. Pisahkan status aplikasi yang dipakai klien dari patch streaming PDF yang baru disiapkan.
- Pisahkan studi kasus ApproveIt dan Aveiblox. Di Experience, tampilkan kontribusi dan tautan masing-masing di bawah peran pengembang web lepas. Tampilkan juga peran kontributor open source di Recompia dan pengelola server pribadi fidzhome. Tautkan ke bukti publik bila tersedia.
- Tampilkan eksperimen di Playground. Tandai Raku sebagai tugas kelompok. Jaga privasi niri-dots dan luma-dots.
- Gunakan informasi pendidikan dan kontak yang diberikan Hafidz. Sinkronkan PDF dengan isi profil.

## Batas publikasi

Jangan tampilkan data klien, konfigurasi aktual server, informasi akses, atau hasil pengukuran yang belum terverifikasi. Gunakan ilustrasi berlabel sampai tersedia tangkapan layar yang aman dan diizinkan. Profil CRT adalah salinan GIF dari [repositori profil publik](https://github.com/ramadhafidz/ramadhafidz). Angka pada salinan itu mengikuti waktu pembuatan GIF.

Situs dapat diuji secara lokal. Sebelum membuat build untuk domain publik, setel `NEXT_PUBLIC_SITE_URL` ke origin HTTPS produksi tanpa garis miring akhir agar canonical, Open Graph dan sitemap mengarah ke domain yang benar.

## Verifikasi

1. Periksa alur navigasi, akses langsung lewat URL, keyboard, sentuhan dan pengurangan gerak.
2. Periksa warna bagian terang dan gelap pada layar sempit dan lebar, termasuk halaman studi kasus.
3. Uji unduhan CV, putar dan hentikan GIF, tautan kontribusi, serta email.
4. Jalankan typecheck, lint dan build produksi.
