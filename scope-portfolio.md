# Scope: Portofolio Developer Interaktif
Versi 1 — 2026-12-03 — Status: Disetujui 2026-12-03

Masalah: Pengguna ingin membuat situs portofolio developer di `/home/ghiffari/Workspace/personal/fidzpolio/` (pesan channel 3). Portofolio ini perlu menampilkan bidang DevOps, fullstack, dan game dev dengan pengalaman visual yang menonjol (brief channel).

Masuk:
- Halaman portofolio responsif dengan gaya modern, bersih, dan interaktif.
- Bagian DevOps dan fullstack tersedia dengan slot konten sementara; detail server dan proyek tidak dikarang.
- Bagian game berupa playable world pixel-art ringan.
- Konten placeholder ditandai jelas agar mudah diganti setelah fakta diberikan.

Di luar:
- Detail perangkat, alamat, layanan, atau konfigurasi home server (belum diberikan; privasi dan akurasi perlu dijaga).
- Klaim proyek, metrik, atau tautan yang tidak diberikan pengguna.
- Hosting/deploy, karena pengguna memilih lokal dulu.
- Integrasi API/backend, belum ada kebutuhan yang disepakati.

Selesai bila:
1. Repo berisi situs yang dapat dijalankan lokal dengan bagian DevOps, fullstack, dan game yang terlihat.
2. Placeholder ditandai, tidak ada fakta/proyek nyata yang dibuat-buat, dan layout mendukung layar mobile serta desktop.
3. Playable world menerima input dasar dan dapat dicapai tanpa mengganggu navigasi keyboard.

Deliverable pertama: draf arah visual dan hero/struktur halaman untuk disetujui sebelum implementasi — tanggal: sepakati — membuktikan bahwa gaya Awwwards dan playable world bisa hidup berdampingan.

Risiko:
- Konten placeholder terasa generik — pemicu: bagian utama masih berisi label kosong — respons: ganti setelah pengguna memberi detail nyata.
- Mini-game mengganggu aksesibilitas/performa — pemicu: navigasi keyboard atau render halaman terganggu — respons: batasi efek dan sediakan kontrol/alternatif.

Keputusan yang diperlukan:
- Apakah arah visual gelap editorial dengan aksen warna cerah sesuai? Opsi: ya / pilih arah lain — memutuskan: pengguna — memblokir: desain visual.
- Apakah placeholder di bagian DevOps/fullstack boleh dipakai sampai daftar nyata tersedia? Opsi: ya / tunggu konten — memutuskan: pengguna — memblokir: implementasi konten.

Pemilik: arah visual → unassigned; desain UI → Canvas; playable world → Pixel; integrasi teknis → Forge; keputusan konten → pengguna.

Asumsi: Pengguna memilih mulai di folder yang disebut dan lokal dulu (jawaban terbaru). Konsep awal berasal dari instruksi channel. Nama proyek/stack dan detail home server belum tersedia.
