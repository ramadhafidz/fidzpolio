# fidzpolio

Portofolio pribadi **Hafidz Ramadhan** yang berisi studi kasus aplikasi web, alat pengembang, dan sistem Linux. Situs ini memadukan tipografi editorial Swiss dengan ilustrasi piksel dan maskot interaktif.

**[Kunjungi ramadhafidz.cv](https://ramadhafidz.cv)** · [Proyek pilihan](https://ramadhafidz.cv/#work) · [Panduan desain](DESIGN.md)

[![Sampul fidzpolio dengan judul “Weird ideas that work” dan pola piksel violet](public/og.png)](https://ramadhafidz.cv)

## Menjalankan situs secara lokal

Gunakan **Node.js 22** dan **npm** agar sesuai dengan lingkungan produksi.

```sh
git clone https://github.com/ramadhafidz/fidzpolio.git
cd fidzpolio
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Situs bisa langsung dijalankan tanpa berkas `.env`. Secara lokal, URL dasar untuk metadata, sitemap, dan `robots.txt` adalah `http://localhost:3000`.

**Pengguna Nix** bisa menjalankan `nix-shell` setelah `cd fidzpolio` dan sebelum `npm ci`. Konfigurasi [shell.nix](shell.nix) menyediakan Node.js 24 dan browser untuk Playwright.

## Memperbarui portofolio

Situs ini menggunakan **Next.js 16** dengan App Router, **React 19**, dan **TypeScript**. GSAP dan ScrollTrigger mengatur perpindahan antarbagian mengikuti ukuran layar dan preferensi pengurangan gerakan pengguna.

| Yang ingin diubah | Lokasi |
| --- | --- |
| Perkenalan, pengalaman, dan Playground | [Beranda](src/app/page.tsx) |
| Studi kasus, kontak, dan tautan CV | [Data portofolio](src/data/portfolio.ts) |
| Judul, deskripsi, dan URL situs | [Konfigurasi situs](src/data/site.ts) |
| Warna, tipografi, dan tata letak | [Token desain](src/styles/tokens.css) dan [CSS utama](src/app/portfolio.css) |
| Animasi halaman dan interaksi maskot | [Motion](src/components/Motion.tsx) dan [ScrollMascot](src/components/ScrollMascot.tsx) |
| Berkas CV, gambar profil, dan sampul | [Aset publik](public/) |

### Menambahkan studi kasus

1. Tambahkan entri dengan `slug` unik ke daftar `studies` di [data portofolio](src/data/portfolio.ts). Tiga entri pertama tampil di **Selected Work**.
2. Tambahkan ilustrasi di [ProjectArt](src/components/ProjectArt.tsx) dengan `slug` yang sama. Jika diperlukan, sertakan contoh interaktif di [StudyDetail](src/components/StudyDetail.tsx).
3. Buka `/work/<slug>/` untuk memeriksa hasilnya. Jika proyek berada di luar tiga entri pertama, tambahkan tautan di bagian beranda yang sesuai.

Saat proses build, Next.js memakai daftar `studies` untuk membuat setiap halaman proyek dan memperbarui [sitemap](src/app/sitemap.ts).

## Pemeriksaan sebelum rilis

Jalankan ketiga perintah ini sebelum membuka pull request.

```sh
npm run lint
npm run typecheck
npm run build
```

Untuk meninjau hasil ekspor statis, jalankan `npx serve out` lalu buka alamat yang muncul di terminal. Jika tampilan atau interaksi berubah, periksa juga versi desktop, seluler, dan mode *reduced motion* sesuai [panduan desain](DESIGN.md).

## Deployment

**Setiap perubahan yang masuk ke `main` otomatis terbit di [ramadhafidz.cv](https://ramadhafidz.cv).** Kerjakan perubahan di branch terpisah dan ajukan melalui pull request.

Cloudflare Pages menjalankan `npm run build` dengan `NODE_VERSION=22` dan `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`, lalu menerbitkan isi direktori `out/`.

Pertahankan konfigurasi ekspor statis di [next.config.ts](next.config.ts). Seluruh halaman harus bisa disajikan tanpa server Next.js. Jangan menyimpan rahasia di variabel `NEXT_PUBLIC_*` karena nilainya dapat dibaca di browser.
