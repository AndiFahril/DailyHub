# DailyHub 2.1.0

Buku keuangan, kalender, catatan dan tugas dalam satu aplikasi berbahasa Indonesia. Bisa dipakai sendiri di komputer atau dijalankan di VPS milik Anda. Data utama disimpan oleh API. Aplikasi ini mencatat aktivitas dan tidak terhubung ke rekening bank.

## Memperbarui instalasi 2.0

Gunakan folder aplikasi yang sudah berisi pengaturan dan data Anda. Rilis ini melanjutkan monorepo sebelumnya. Berkas web ada di **apps/web** termasuk index.html dan src. API berada di **apps/api**.

1. Buat cadangan JSON melalui Pengaturan. Hentikan proses lama. Untuk SQLite, setelah proses berhenti amankan juga salinan .env dan dailyhub.db beserta berkas jurnal yang ada.
2. Ekstrak ZIP ke direktori terpisah. Salin isi folder dailyhub ke akar proyek lama dengan mempertahankan file lokal yang tidak disertakan dalam ZIP. Hindari langkah yang menghapus folder lama, menghapus data situs atau menginisialisasi database kosong.
3. Periksa bahwa DATABASE_URL, ORIGIN, port dan profil browser tetap sama. Gunakan `pnpm install --frozen-lockfile` dan `pnpm dev` di akar proyek. Perbarui web dan API bersamaan. Bila memakai PostgreSQL, pertahankan database dan volume yang sudah ada.
4. Tutup tab PWA versi lama. Buka aplikasi pada alamat semula, masuk dengan akun lama dan periksa saldo serta catatan. Instalasi yang tiba-tiba meminta pemilik pertama biasanya memakai lokasi database lain. Hentikan proses dan periksa .env sebelum membuat akun.
5. Periksa [keputusan kompatibilitas](docs/DECISIONS.md), [kontrol interaktif](docs/DESIGN.md) dan [perubahan berkas](docs/CHANGES.md).

## Mulai di VS Code

Gunakan Node.js 24.11.0 sesuai .nvmrc atau Node.js 22 LTS. Untuk Node.js 20 diperlukan setidaknya 20.19, untuk 22 setidaknya 22.12. Versi pnpm yang dikunci adalah 10.30.2. Instalasi pertama memerlukan internet. Docker Engine dan Compose v2 hanya dibutuhkan untuk jalur container. SQLite lokal dapat langsung dipakai tanpa Docker.

1. Ekstrak ZIP. Buka folder **dailyhub** yang berisi package.json dengan File → Open Folder. Buka Terminal → New Terminal.
2. Jika pnpm belum tersedia, jalankan `npm install --global pnpm@10.30.2`. Lalu jalankan di akar proyek.

```sh
pnpm install --frozen-lockfile
pnpm init:local
pnpm generate
pnpm run doctor
pnpm dev
```

3. Buka alamat Local dari Vite. Bawaan instalasi baru adalah [localhost:5173](http://localhost:5173). Untuk membuat pemilik pertama, salin nilai **BOOTSTRAP_CODE** dari berkas `.env` di akar ke formulir pendaftaran. Pakai alamat surel Anda dan kata sandi unik sepanjang 12–160 karakter. Simpan sandi dengan aman dan buat kode pemulihan setelah masuk.
4. Lewati pengenalan untuk mulai dengan dompet tunai dan kategori dasar, atau pilih Muat data demo. Pilih **Tambah** untuk memasukkan transaksi, kegiatan, tugas, atau catatan. Kelola contoh lewat **Pengaturan → Data & cadangan**.
5. Hentikan server memakai Ctrl+C. Pada penggunaan berikutnya cukup jalankan `pnpm dev` dari folder yang sama. Data SQLite berada di `dailyhub.db` di akar. Cadangkan data sebelum mengganti komputer, volume, atau database.

Perintah dev menghasilkan dua Prisma Client, menerapkan migrasi yang belum tercatat, lalu menjalankan Vite dan Fastify bersama. Secara bawaan Fastify mendengarkan di 127.0.0.1 port 3100. Sesuaikan port tautan di bawah dengan API_PORT. Vite meneruskan permintaan API. Gunakan URL localhost di atas agar cocok dengan ORIGIN. Swagger untuk pengembangan tersedia di [dokumentasi lokal](http://127.0.0.1:3100/docs). Periksa [kesiapan API](http://127.0.0.1:3100/ready) jika koneksi bermasalah. Jangan membuka server pengembangan ke internet.

## Port dan pemecahan masalah

- Jalankan `pnpm run doctor` sebelum dev. Pada pnpm 10.30.2, `pnpm doctor` menjalankan pemeriksaan bawaan pnpm. Skrip DailyHub memeriksa versi, konfigurasi, port, resolusi modul dan akses database. Jalankan `pnpm install --frozen-lockfile` lalu `pnpm generate` jika modul belum ada.
- Jika port sudah dipakai, tekan Ctrl+C di terminal dev atau jalankan `pnpm dev:stop` dari folder yang sama. Skrip hanya menjangkau server yang dibuat peluncur baru di direktori ini. Periksa layanan lain memakai `Get-NetTCPConnection -State Listen -LocalPort 5173,3100`. Hindari mematikan semua proses Node.
- Jika perlu, gunakan pasangan kosong di .env, misalnya WEB_PORT=5174, API_PORT=3101 dan ORIGIN=http://localhost:5174. Untuk localhost selama pengembangan, port origin mengikuti WEB_PORT. Buka http://localhost:5174 dan periksa http://127.0.0.1:3101/health. Perubahan port web membuat penyimpanan browser terpisah. Cookie localhost dapat dipakai bersama lintas port, jadi gunakan profil browser berbeda untuk instalasi lain.
- Bila .env lama hanya berisi PORT, pindahkan nilainya ke API_PORT dan tambahkan WEB_PORT. Jangan mengganti DATABASE_URL atau rahasia yang masih dipakai. Ulangi dev setelah mengubah .env.

## Lupa kata sandi

1. Saat masih dapat masuk, buka **Pengaturan → Akun & keamanan → Kode pemulihan**. Konfirmasi sandi lalu simpan sepuluh kode dengan Salin atau Unduh. Setiap kode hanya berlaku sekali. Pembuatan ulang membatalkan set lama.
2. Di layar masuk pilih **Lupa password?**, masukkan surel, satu kode dan frasa unik baru sepanjang 12–160 karakter. Masuk kembali setelah berhasil.
3. Tanpa kode, operator lokal yang berwenang dapat menghentikan server, mencadangkan database, lalu menjalankan `pnpm generate`, `pnpm db:migrate` dan `pnpm reset-password` di terminal interaktif dari akar. Ketik surel dan sandi baru dua kali sesuai petunjuk. Sandi tidak ditampilkan. Semua sesi dan kode lama dicabut. Jalankan `pnpm dev` dan buat set kode baru.
4. Khusus MODE=multi-user, isi SMTP_URL dengan URL smtps://pengguna:sandi@host:465 dan SMTP_FROM dengan alamat pengirim. Gunakan pengodean URL untuk karakter khusus. Biarkan keduanya kosong untuk menonaktifkan pengiriman. Tombol kirim pada layar pemulihan meminta kode 15 menit. Hanya token surel terbaru yang berlaku.

## Konfigurasi dan data

`pnpm init:local` membuat rahasia lokal acak dari .env.example dan mempertahankan berkas yang sudah ada. Jangan mengirim .env, database atau cadangan ke Git. Mulai ulang API setelah mengubah konfigurasi.

| Pengaturan | Pengaruh |
| --- | --- |
| MODE=personal | Satu pemilik dengan kode awal. Pendaftaran ditutup setelahnya |
| MODE=multi-user | Akun terpisah. INVITE_CODE kosong membuka pendaftaran publik. Isi dengan rahasia acak sedikitnya 16 karakter untuk membatasi akses |
| DATABASE_URL=file:./dailyhub.db | SQLite untuk pengembangan satu komputer |
| WEB_PORT / API_PORT | Port web dan API dev, bawaan contoh 5173 dan 3100 |
| ORIGIN | Alamat asal web tanpa garis miring di akhir, termasuk skema dan port bila diperlukan |
| TRUST_PROXY | false untuk lokal. Aktifkan hanya di belakang proxy tepercaya seperti konfigurasi rilis |

Untuk PostgreSQL pengembangan, jalankan `docker compose up -d db` dari akar dan tunggu status sehat. Isi DATABASE_URL dengan `postgresql://ledger:SANDI@127.0.0.1:5432/dailyhub` setelah mengganti SANDI dengan nilai POSTGRES_PASSWORD dari .env. Jalankan `pnpm dev`. Berpindah URL tidak memindahkan data. Gunakan ekspor JSON dari akun asal dan pulihkan ke akun tujuan.

Untuk menjalankan migrasi terpisah atau mengatur data contoh pada akun yang **sudah terdaftar**, gunakan perintah berikut. Ganti surel contoh dan muat ulang browser setelah perubahan. Perintah seed dan clear bersifat alternatif.

```sh
pnpm generate
pnpm db:migrate
pnpm demo:seed pengguna@contoh.id
pnpm demo:clear pengguna@contoh.id
```

## Fitur dan pintasan

| Halaman | Kemampuan |
| --- | --- |
| Ringkasan | Saldo, perubahan antarperiode, grafik, agenda, tugas, anggaran dan tabungan. Tujuh widget awal, enam opsional. Seret atau pakai tombol urutan |
| Keuangan | Pemasukan, pengeluaran, transfer, struk, dompet, kategori dan subkategori, anggaran 80% dan 100%, target, utang, piutang, cicilan, pengulangan, filter, urungkan dan ulangi |
| Kalender | Bulan, minggu, hari, agenda dan garis waktu. Buat, geser, ubah durasi, deteksi bentrok, pengecualian pengulangan, pengingat, jatuh tempo dan penjadwalan tugas |
| Catatan & Tugas | Editor TipTap otomatis, templat, folder, tag, arsip, sematan, sampah 30 hari, daftar, Kanban, matriks Eisenhower dan pencatatan fokus |
| Pengaturan | Akun, sandi, kunci PIN, tema sistem/gelap/terang, kepadatan, notifikasi, demo, pratinjau impor, CSV transaksi, kalender ICS, cadangan JSON dan opsi enkripsi |

Gunakan Ctrl/Cmd + K untuk mencari atau menjalankan perintah. Di Kalender gunakan N untuk kegiatan baru, T untuk hari ini, panah kiri/kanan untuk berpindah, dan angka 1–5 untuk tampilan. Tersedia formulir tanggal dan jam untuk pengguna tanpa tetikus.

## Pengujian dan build

Setelah instalasi, jalankan dari akar. Gunakan `pnpm generate` sebelum pemeriksaan tipe pada ekstraksi baru. Playwright memerlukan Chromium dan pustaka sistem yang sesuai. Pada runner Linux baru tambahkan `--with-deps` sebelum `chromium`.

```sh
pnpm generate
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm coverage
pnpm audit:deps
pnpm build
pnpm --filter @dailyhub/web exec playwright install chromium
pnpm e2e
```

Build menghasilkan apps/api/dist dan apps/web/dist. Playwright menjalankan kedua hasil build pada port 3182 dan 4182 dengan database uji tersendiri. Jalankan build ulang setelah perubahan kode. Lihat [catatan QA](docs/QA.md) untuk cakupan, pengujian PostgreSQL dan batas verifikasi.

## Produksi

Gunakan ekstraksi bersih di VPS Ubuntu dengan Compose v2, DNS yang diarahkan ke server dan port TCP 80/443 terbuka. Jangan salin .env lokal ke VPS. Ganti domain dan surel contoh. Jalankan init sekali dan simpan deploy/.env secara privat. Tinjau [panduan instalasi dan pemulihan](docs/DEPLOYMENT.md) serta [batas keamanan](docs/SECURITY.md) sebelum membuka akses.

```sh
sh deploy/init.sh buku.contoh.id admin@contoh.id
docker compose -f deploy/docker-compose.prod.yml config --quiet
docker compose -f deploy/docker-compose.prod.yml up -d
docker compose -f deploy/docker-compose.prod.yml ps
curl -fsS https://buku.contoh.id/ready
```

Setelah layanan sehat, gunakan BOOTSTRAP_CODE dari deploy/.env untuk mendaftar di domain HTTPS. Stack mencakup PostgreSQL, API dengan migrasi saat mulai, web Nginx, Caddy dan proses cadangan harian. Salin cadangan terenkripsi ke luar VPS dan uji pemulihan sebelum memasukkan data penting.

## Struktur dan dokumentasi

- **apps/web** memuat React, TypeScript, Vite, Tailwind, React Router, React Hook Form, TanStack Query, Zustand, Dexie, Recharts, dnd-kit dan TipTap. Modul fitur ada di src/features dan komponen bersama di src/components/ui.
- **apps/api** memisahkan rute, pengendali, layanan, repositori Prisma, migrasi dan pengujian integrasi.
- **packages/shared** berisi tipe dan skema Zod, fungsi uang, tanggal, pengulangan, berkas dan data contoh. Format Indonesia serta kamus awal ada di src/i18n.ts.
- **packages/config**, **scripts**, **.vscode** dan **.github/workflows** memuat aturan proyek, otomasi, tugas editor serta CI. **deploy** berisi konfigurasi produksi dan pemulihan.
- Baca [arsitektur dan skema](docs/ARCHITECTURE.md), [kontrak API](docs/API.md), [desain dan audit duplikasi](docs/DESIGN.md), [keputusan dan asumsi](docs/DECISIONS.md), serta [riwayat pengerjaan](PROGRESS.md).

## Batas pemakaian dan rencana pengembangan

Akses luring memerlukan kunjungan daring sebelumnya pada build PWA di HTTPS atau localhost. Cache hanya untuk membaca. PIN melindungi tampilan dan tidak mengenkripsi data browser. Pengingat dan pembuatan transaksi terjadwal bergantung pada aplikasi yang aktif. Data dari beberapa tab tidak diperbarui langsung. Bila muncul konflik revisi, simpan draf secara terpisah dan muat ulang.

Prioritas lanjutan adalah pengingat terjadwal di server, pemuatan lampiran berdasarkan permintaan, sinkronisasi perubahan antartab, autentikasi multifaktor dan pelengkapan terjemahan Inggris. Evaluasi kapasitas, keamanan dan aksesibilitas dengan perangkat nyata sebelum menawarkan layanan publik.
