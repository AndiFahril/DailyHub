# Laporan pengujian DailyHub 2.1.0

Revisi dari arsip 2.0.0 diuji di Linux pada Node.js 24.24.0 dan pnpm 10.30.2. Aplikasi web terhubung ke API Fastify dengan SQLite sementara. Playwright menggunakan Chromium headless, bahasa Indonesia dan zona Asia/Makassar. Semua pengujian menggunakan akun serta data sintetis.

## Perintah dan hasil

| Perintah | Hasil pada 2.1.0 |
| --- | --- |
| `pnpm install --frozen-lockfile` | Berhasil. Isi lockfile sama dengan 2.0.0 |
| `pnpm init:local`, `pnpm generate` | Konfigurasi lokal dan klien Prisma untuk SQLite serta PostgreSQL berhasil dibuat |
| `pnpm format`, `pnpm format:check` | Format diterapkan, kemudian pemeriksaan Prettier lulus |
| `pnpm typecheck`, `pnpm lint` | Lulus. ESLint dengan batas nol peringatan |
| `pnpm test`, `pnpm coverage` | 46 dari 46 tes lulus di 16 berkas pada masing-masing perintah. Keduanya menjalankan suite yang sama |
| `pnpm build` | Generasi klien, pemeriksaan tipe, bundel API dan produksi Vite berhasil tanpa peringatan |
| `LL_AUDIT=1 CHROMIUM_PATH=/tmp/chromium pnpm e2e` | 35 dari 35 skenario lulus dalam 1,3 menit, dua pekerja dan tanpa percobaan ulang otomatis |
| `unzip -tq DailyHub-2.1.0-source.zip` | Integritas ZIP diperiksa. Isi setiap berkas dibandingkan dengan source di disk |

Cakupan V8 mengukur logika domain di packages/shared/src/domain dan apps/api/src/domain. Pernyataan 305/307 (99,34%), cabang 299/306 (97,71%), fungsi 83/84 (98,80%) dan baris 256/256 (100%). Angka ini tidak mencakup seluruh UI.

## Pemeriksaan tambahan

- Kompatibilitas dengan Dexie versi 1 diuji melalui fake-indexeddb. Pengujian memeriksa data lama tanpa posisi, preferensi tema, kunci PIN lokal, pembukaan ulang, kegagalan kirim, pemulihan posisi dan Undo. Nama penyimpanan dan indeks tidak berubah.
- Alur browser mencakup transfer, filter dan URL, nominal desimal, pemilihan dompet, struk, impor 10.001 transaksi dan virtualisasi, pemulihan JSON terenkripsi, ICS, PWA luring, urutan kartu dan widget, checklist, serta gerakan lewat mouse, keyboard dan emulasi tekan lama.
- Pemeriksaan menemukan masalah pembaruan jadwal ketika durasi langsung diubah setelah blok digeser. Pratinjau kini dipertahankan hingga data tersimpan terlihat. Tes juga menunggu dialog benar-benar ditutup dan status penyimpanan otomatis setelah penyeretan di TipTap. Klik yang terlalu cepat setelah melepas kartu sempat ditahan oleh sensor dnd-kit.
- Tangkapan layar mencakup lima halaman utama pada 1440 × 960 dan 375 × 812 piksel, serta empat dialog di ponsel, masing-masing terang dan gelap. Total 28 gambar diperiksa. Perbaikan mencakup lebar pencarian, kontras dan kerapian tanggal. Uji terpisah memeriksa tinggi awal formulir di 1280 × 720 piksel. Gunakan LL_AUDIT=1 untuk membuat ulang tangkapan di apps/web/test-results/qa.
- Pemeriksaan otomatis axe-core memakai aturan WCAG A dan AA pada kedua tema. Pemeriksaan ini tidak menggantikan evaluasi aksesibilitas manual dengan perangkat bantu.
- Salinan ZIP diekstrak ke direktori terpisah. Dengan dependensi yang disalin dari instalasi sandbox, `pnpm init:local`, `pnpm generate`, `pnpm db:migrate` dan `pnpm build` lulus pada salinan tersebut. Setelah itu hanya laporan QA dan daftar berkas yang diperbarui. Kredensial, database, dependensi, hasil uji dan hasil build tidak masuk ZIP.

- Di salinan hasil ekstraksi, perintah `CHROMIUM_PATH=/tmp/chromium pnpm --filter @dailyhub/web e2e --grep 'mengurutkan daftar periksa TipTap|klik tarik kegiatan lalu geser' --repeat-each=2` mengulang dua skenario interaksi. Keempat eksekusi lulus.

## Batas pengujian

Tidak ada akses langsung ke instalasi atau data pribadi pengguna. Pengujian versi ini belum mencakup perangkat sentuh fisik, Safari, Firefox, pembaca layar fisik, pengiriman notifikasi di latar belakang, PostgreSQL aktif, Docker, VPS produksi atau CI jarak jauh. Uji urutan memeriksa beberapa daftar yang memakai komponen bersama. Tidak setiap kombinasi perangkat masukan dan jenis item diuji satu per satu.

## Arsip rilis 2.0.0

Bagian berikut dipertahankan untuk riwayat. Hasilnya hanya berlaku untuk rilis 2.0.0.

## Laporan pengujian DailyHub 2.0.0

Pengujian lokal pada Linux dengan Node.js 24.24.0, pnpm 10.30.2, SQLite dan PostgreSQL 17.12 sementara. Hasil berlaku pada kode yang disertakan. Pengujian peramban memakai Chromium headless dengan lokal Indonesia dan zona Asia/Makassar.

### Hasil akhir

| Perintah yang dijalankan | Hasil |
| --- | --- |
| `pnpm install --frozen-lockfile --offline` | Dependensi terpasang dari cache lokal dengan lockfile tetap |
| `pnpm init:local`, `pnpm generate`, `pnpm db:migrate` | Konfigurasi lokal, kedua klien Prisma dan migrasi terbentuk |
| `pnpm dev` | Web dan API aktif. Pembuatan pemilik personal, melewati pengenalan, transaksi Rp 12.345 dan pemuatan ulang terverifikasi di browser |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Lulus. ESLint memakai batas nol peringatan |
| `pnpm coverage` | 38 tes Vitest dalam 15 berkas lulus |
| `pnpm audit:deps` | Audit dependensi produksi melaporkan tidak ada kerentanan yang diketahui saat pemeriksaan |
| `pnpm build` | Pembuatan klien, pemeriksaan tipe, bundel API dan build Vite selesai tanpa peringatan |
| `CHROMIUM_PATH=/tmp/chromium pnpm e2e` | 22 dari 22 lulus dalam 49,5 detik, tanpa pengulangan otomatis |
| `pnpm test apps/api/test --maxWorkers=1` dengan PG_TEST_URL | 9 dari 9 tes API di PostgreSQL lulus. Ini pengulangan subset pengujian di atas pada mesin database lain |
| `pnpm demo:seed`, `pnpm demo:clear`, lalu seed kembali dengan surel akun uji | Operasi data contoh berhasil di PostgreSQL |
| `sh deploy/backup.sh` lalu `sh deploy/restore.sh "$file" ledger_verify` | Salinan berisi 12 akun dan 2.574 entri. Jumlah entri sama sebelum dan sesudah. Restore kedua ke nama yang sama ditolak. Sampel dump berumur 25 hari dihapus rotasi |
| `node apps/api/dist/main.js` dengan NODE_ENV=production, PostgreSQL dan origin HTTPS | Proses lokal menjawab /ready, /docs memberi 404, proses dihentikan melalui SIGTERM |
| `docker-compose config -q`, `docker-compose -f deploy/docker-compose.prod.yml config -q`, `caddy validate --config deploy/Caddyfile` dengan domain dan surel uji | Konfigurasi pengembangan dan produksi valid secara statis. Semua skrip deploy juga lulus sh -n |

### Cakupan dan temuan

Vitest V8 mengukur packages/shared/src/domain/*.ts dan apps/api/src/domain/*.ts, dengan ambang 85% pada setiap metrik. Pernyataan 300/302 (99,33%), cabang 293/300 (97,66%), fungsi 82/83 (98,79%) dan baris 252/252 (100%). Persentase ini terbatas pada dua direktori logika inti. Tidak ada klaim cakupan 100% untuk aplikasi lengkap.

- Uji domain mencakup transfer, angka desimal, angka negatif yang tidak sah, anggaran, akhir bulan, 29 Februari, tanggal 31, DST, RRULE, pengecualian tanggal, tabrakan dan kolom acara.
- Uji API memeriksa autentikasi, rotasi token, pembatasan laju, origin, pemisahan akun, sanitasi, konflik revisi, pencarian, pemulihan 30 hari, penyimpanan sen dan UTC, serta penolakan file yang salah.
- Playwright menjalankan build dengan API sebenarnya dan SQLite baru. Alurnya antara lain pendaftaran, pergantian kata sandi, keluar dan masuk, transfer, struk, undo/redo, drag kegiatan dan resize, Kanban, tugas ke kalender, fokus, simpan otomatis, pemulihan catatan, widget, PIN, CSV 10.001 transaksi, penolakan CSV rusak, impor ICS, JSON terenkripsi dan baca luring.
- Axe-core dijalankan pada lima halaman utama masing-masing dalam mode terang dan gelap dengan aturan WCAG 2.0 dan 2.1 A/AA. Tidak ada pelanggaran terdeteksi pada keadaan halaman yang diuji. Pemeriksaan ini tidak meliputi seluruh variasi dialog dan teknologi asistif.
- Audit akhir memperketat validasi konfigurasi uji, penggantian data, referensi lintas akun dan sampah kedaluwarsa. Pemetaan aksi dan kontrol setelah audit tercatat di [DESIGN.md](DESIGN.md). Tes transfer sempat gagal karena selektor label. Sesudah diganti pencarian berdasarkan peran combobox dan nama aksesibel, dua tes berkas tersebut dan semua 22 skenario lulus.

### Mengulang dan memeriksa hal yang belum teruji

Ikuti README untuk instalasi dan versi Chromium Playwright. Jangan menyalin lokasi /tmp/chromium dari lingkungan pengujian. Perintah normal adalah `pnpm --filter @dailyhub/web exec playwright install chromium` lalu `pnpm build` dan `pnpm e2e`.

Untuk uji PostgreSQL gunakan **database uji terpisah**. Uji menulis data. Contoh shell Bash berikut memerlukan file .env lokal hasil init dan container PostgreSQL pengembangan yang baru.

```sh
docker compose up -d --wait db
docker compose exec -T db createdb -U ledger ledger_test
set -a
. ./.env
set +a
export PG_TEST_URL="postgresql://ledger:${POSTGRES_PASSWORD}@127.0.0.1:5432/ledger_test"
DATABASE_URL="$PG_TEST_URL" pnpm db:migrate
pnpm test apps/api/test --maxWorkers=1
```

Docker Engine tidak tersedia saat pengujian. Pembangunan image, kesehatan stack container, DNS, sertifikat publik, jadwal 24 jam dan pembaruan pada VPS memerlukan uji tersendiri. Jalankan langkah 3–5 di [DEPLOYMENT.md](DEPLOYMENT.md) pada VPS uji. Ulangi pemeriksaan log setelah 24 jam dan pastikan ada dump baru.

```sh
docker compose -f deploy/docker-compose.prod.yml ps
docker compose -f deploy/docker-compose.prod.yml logs --since 26h backup
docker compose -f deploy/docker-compose.prod.yml exec -T backup ls -lt /backups
```

GitHub Actions belum dijalankan di GitHub. Setelah proyek berada di repositori milik Anda, CI berjalan pada push atau pull request. Dengan GitHub CLI terautentikasi, periksa `gh run list --workflow ci.yml` lalu `gh run watch ID_RUN --exit-status` dengan nomor proses yang tertera.

Lakukan uji manual di Firefox, Safari dan perangkat sentuh. Periksa navigasi fokus dengan Tab, Shift+Tab, Enter dan Escape serta pengumuman pembaca layar saat dialog dibuka dan ditutup. Periksa juga izin notifikasi dan pasang PWA pada perangkat sasaran. Belum ada pengujian beban banyak pengguna, audit penetrasi independen atau sertifikasi aksesibilitas.
