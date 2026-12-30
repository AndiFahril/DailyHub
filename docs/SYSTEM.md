# Dokumentasi Sistem DailyHub

> **Fungsi dokumen ini:** Menjelaskan **cara kerja DailyHub** — arsitektur, struktur folder, daftar halaman & modal, alur fitur, database, API, dan batasan teknis.
> Untuk panduan visual (warna, font, komponen, dan tata letak UI), lihat [`design/DESIGN.md`](../design/DESIGN.md).

---

## Daftar Isi

1. [Ringkasan & Tech Stack](#1-ringkasan--tech-stack)
2. [Struktur Folder & Cara Menjalankan](#2-struktur-folder--cara-menjalankan)
3. [Peta Route, Halaman & Modal](#3-peta-route-halaman--modal)
4. [Rincian Fitur per Halaman](#4-rincian-fitur-per-halaman)
5. [Fitur Global & Pintasan Keyboard](#5-fitur-global--pintasan-keyboard)
6. [Database, API & Alur Data](#6-database-api--alur-data)
7. [Arsitektur CSS & Komponen UI](#7-arsitektur-css--komponen-ui)
8. [Aturan Penamaan (UI vs Teknis)](#8-aturan-penamaan-ui-vs-teknis)
9. [Batasan & Catatan Teknis](#9-batasan--catatan-teknis)

---

## 1. Ringkasan & Tech Stack

### 1.1 Ringkasan Aplikasi
**DailyHub** (`v2.1.0`) adalah aplikasi web pribadi berbahasa Indonesia untuk mengelola:
- **Keuangan** (transaksi, dompet, kategori, anggaran, target tabungan, hutang/piutang) — *tidak* terhubung ke rekening bank.
- **Kalender & Agenda** (tampilan bulan, minggu, hari, agenda, linimasa + penjadwalan blok tugas).
- **Catatan & Tugas** (editor teks kaya, daftar, kanban, matriks Eisenhower, timer fokus).
- **Kesehatan** (asupan kalori & nutrisi, katalog makanan, kebiasaan, tidur, dan perkembangan berat badan).
- **Quick Utilities** (14 alat bantu PDF, gambar, teks, QR code, color picker, password generator — diproses 100% di browser tanpa unggah ke server).

> **Rancangan fitur**: Kesehatan menempati urutan keempat setelah `Catatan & Tugas` dan sebelum `Quick Utilities`. Dashboard berfungsi sebagai halaman awal. Seluruh rincian Kesehatan di bawah ini merupakan spesifikasi pengembangan.

Aplikasi berjalan sebagai monorepo (`apps/web` + `apps/api` + `packages/shared`) dengan penyimpanan utama di backend API (**SQLite** untuk lokal, **PostgreSQL** untuk produksi) serta cache baca luring di browser (**Dexie / IndexedDB**).

### 1.2 Tech Stack

| Lapisan | Teknologi Utama |
| --- | --- |
| **Runtime & Build** | Node.js (`^20.19` / `^22.12` / `>=24`), `pnpm@10.30.2`, TypeScript `~5.9.3` |
| **Frontend (`apps/web`)** | React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7 (`HashRouter`) |
| **State & Cache FE** | TanStack React Query (sesi/mode/audit), Zustand (UI/modal/toast/undo/timer), Dexie (IndexedDB) |
| **Form & Validasi** | React Hook Form, `@hookform/resolvers`, Zod v4 |
| **Editor, Grafik & Alat** | TipTap v3, Recharts v3, `@dnd-kit` (drag-and-drop), `@tanstack/react-virtual`, Lucide Icons, DOMPurify, `date-fns`, PapaParse (CSV), `ical.js` (ICS), `pdf-lib`, `qrcode` |
| **Tipografi** | `@fontsource/ibm-plex-sans` (font utama seluruh UI) |
| **Backend (`apps/api`)** | Fastify v5 (`cookie`, `cors`, `helmet`, `rate-limit`, `swagger`), Prisma v7 (`libsql` & `pg`), Argon2 (`@node-rs/argon2`), Nodemailer, `sanitize-html`, Zod v4 |
| **Pengujian & Kualitas** | Vitest, Testing Library, `fake-indexeddb`, Playwright, `axe-core`, ESLint, Prettier |

---

## 2. Struktur Folder & Cara Menjalankan

### 2.1 Struktur Folder Utama

```text
dailyhub/
├── apps/
│   ├── api/                     # Backend Fastify + Prisma
│   │   ├── prisma/              # schema.prisma (PostgreSQL), sqlite.prisma (SQLite)
│   │   └── src/
│   │       ├── controllers/     # auth.ts, ledger.ts
│   │       ├── db/              # client.ts, migrate.ts, migrations.ts
│   │       ├── domain/          # storage.ts (sanitasi, encode nominal & zona waktu)
│   │       ├── repositories/    # auth.ts, ledger.ts
│   │       ├── routes/          # auth.ts, ledger.ts
│   │       └── services/        # auth.ts, ledger.ts, exchange.ts
│   └── web/                     # Frontend React + Vite
│       ├── public/              # ikon PWA, manifest.webmanifest, sw.js, theme.js
│       └── src/
│           ├── App.tsx          # Shell layout (sidebar, topbar, routing, bottom nav)
│           ├── Gate.tsx         # Autentikasi (Login, Register, hydrate, signOut)
│           ├── Recovery.tsx     # Kode pemulihan & lupa kata sandi
│           ├── components/ui/   # Komponen bersama (Modal, Drawer, Dialogs, Input, dll.)
│           ├── data/            # client.ts, exchange.ts, runtime.ts, security.ts, store.ts
│           ├── features/
│           │   ├── dashboard/   # Ringkasan saldo, grafik, heatmap, preview, 13 widget
│           │   ├── finance/     # Transaksi, dompet, kategori, anggaran, target, hutang
│           │   ├── calendar/    # Bulan, minggu, hari, agenda, linimasa
│           │   ├── notes/       # Catatan (TipTap), tugas (Daftar/Kanban/Eisenhower), Fokus
│           │   ├── health/      # Ringkasan harian, makanan, kebiasaan, tidur, berat badan
│           │   ├── utilities/   # 14 alat bantu (PDF, Gambar, Teks, Lainnya)
│           │   └── settings/    # Profil, tema, keamanan, PIN, impor/ekspor
│           └── styles/          # tokens.css, base, nav, content, fields, desktop, mobile, dll.
├── packages/
│   ├── config/                  # Konfigurasi ESLint, Prettier, TypeScript bersama
│   └── shared/src/              # Kontrak Zod, logika domain, CSV/ICS, relasi, i18n, seed
├── design/                      # DESIGN.md & referensi layar (screen/)
├── deploy/                      # Docker, Caddyfile, nginx.conf, skrip backup/restore
├── scripts/                     # Skrip dev, build-api, doctor, init, manajemen port
└── docs/                        # Dokumentasi sistem & arsitektur
```

### 2.2 Perintah Utama (`package.json`)

| Kebutuhan | Perintah |
| --- | --- |
| **Setup awal** | `pnpm install --frozen-lockfile` → `pnpm init:local` → `pnpm generate` → `pnpm run doctor` |
| **Jalankan dev** | `pnpm dev` (FE `http://localhost:5173`, API `http://127.0.0.1:3100`, Swagger `/docs`) |
| **Build produksi** | `pnpm build` (Prisma generate + typecheck + build API & Web) |
| **Kualitas kode** | `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm format:check` |
| **Pengujian** | `pnpm test`, `pnpm coverage`, `pnpm e2e` (Playwright) |
| **Database & Demo** | `pnpm db:migrate`, `pnpm demo:seed`, `pnpm demo:clear`, `pnpm reset-password`, `pnpm dev:stop` |

---

## 3. Peta Route, Halaman & Modal

Aplikasi memakai **`HashRouter`**, sehingga URL berbentuk `/#/...`.

### 3.1 Gerbang Autentikasi (`Gate.tsx`)
Sebelum masuk ke aplikasi utama (`Shell`), pengguna melewati gerbang berikut:
- **Loading** — Skeleton saat memeriksa sesi awal.
- **Koneksi terputus** — Layar error + tombol `Coba lagi` saat API tidak terjangkau.
- **Masuk / Daftar / Pulihkan akun** — Ditampilkan saat belum login (`session.data === null`).
- **Kunci PIN** — Ditampilkan saat `useUI.locked === true`.

### 3.2 Daftar Route Utama (`App.tsx`)

| Route | Halaman | Sub-halaman / Tab Internal |
| --- | --- | --- |
| `/` | **Dashboard** | Filter periode (`Bulan ini`, dst. + `Kustom`), 13 widget bisa diatur urutannya |
| `/dashboard` | *Redirect ke `/`* | — |
| `/keuangan/:part?` | **Keuangan** | Subnav: `tx` (default, query `?jenis=semua\|keluar\|masuk\|transfer`), `wallet`, `category`, `budget`, `goal`, `debt` |
| `/kalender` | **Kalender** | Tab: `Bulan`, `Minggu`, `Hari`, `Agenda`, `Linimasa` |
| `/catatan` | **Catatan & Tugas** | Tab tugas: `Daftar`, `Kanban`, `Eisenhower`. Filter bagian: `Aktif`, `Disematkan`, `Arsip`, `Sampah` |
| `/kesehatan` | **Kesehatan** | Ringkasan harian di atas tab `Catatan Makan` (default), `Katalog Makanan`, `Kebiasaan & Tidur`, `Berat Badan` |
| `/utilities/:tool?` | **Quick Utilities** | Daftar 14 alat bantu + sub-halaman/modal masing-masing alat |
| `/pengaturan` | **Pengaturan** | 5 panel pengaturan (diakses dari `AccountMenu`, sidebar bawah, `Ctrl K`, atau drawer `Pengingat`) |
| `*` | *Redirect ke `/`* | — |

### 3.3 Daftar Modal & Drawer Global (`Dialogs.tsx`)

| Kunci `useUI.view` | Tipe | Fungsi |
| --- | --- | --- |
| `'quick'` | Modal | Menu cepat **Tambah** (Transaksi, Kegiatan, Tugas, Catatan) |
| `'search'` | Modal | **Pencarian & perintah** (`Ctrl/Cmd + K`) |
| `'custom'` | Drawer | **Atur widget** Dashboard (tampil/sembunyi & urutan) |
| `'alerts'` | Drawer | **Pengingat** (agenda 7 hari & peringatan anggaran) |
| `'tour'` | Modal | **Panduan awal** (`Mulai memakai DailyHub`) |
| `'focus'` | Modal | **Timer fokus** untuk tugas |
| `'data'` | Modal (lebar) | **Impor & ekspor** (JSON terenkripsi, CSV, ICS) |
| `{ kind: 'tx' \| 'wallet' \| 'category' \| 'budget' \| 'goal' \| 'debt' }` | Modal | Form tambah/ubah entitas **Keuangan** (`tx` memakai modal lebar) |
| `{ kind: 'event' }` | Modal (lebar) | Form tambah/ubah **Kegiatan Kalender** |
| `{ kind: 'task' }` | Modal (lebar) | Form tambah/ubah **Tugas** |
| `{ kind: 'note' }` | Modal (lebar) | **Editor Catatan** (TipTap, simpan otomatis) |

---

## 4. Rincian Fitur per Halaman

### 4.1 Kerangka Navigasi (`App.tsx` & `AccountMenu.tsx`)
- **Desktop**: Sidebar kiri (bisa diciutkan via tombol `Alihkan sidebar`) + area kerja kanan (Topbar + `<main>`).
  - **Sidebar**: Logo `DailyHub`, menu utama (`Dashboard`, `Keuangan`, `Kalender`, `Catatan & Tugas`, `Kesehatan`, `Quick Utilities`), lalu `Pengaturan` & `AccountMenu` di bagian bawah.
  - **Topbar**: Tombol ciutkan sidebar, tanggal hari ini, tombol pencarian (`Ctrl K`), ganti tema cepat (`terang` → `gelap` → `sistem`), `Pengingat` (dengan titik indikator), `Kunci` (jika PIN aktif), dan tombol utama `Tambah`.
- **HP (`≤ 760px`)**: Sidebar disembunyikan, muncul **bottom navigation** (`Dashboard`, `Keuangan`, `Kalender`, `Catatan`, `Kesehatan`) serta logo & avatar akun di topbar.
- **Banner luring**: Muncul otomatis di atas `<main>` jika internet terputus (*mode baca saja*).
- **Menu Akun**: Akses ke `Pengaturan`, pilihan tema (`Terang`, `Gelap`, `Ikuti sistem`), dan `Keluar`. Mendukung navigasi penuh lewat keyboard.

### 4.2 Autentikasi, Pemulihan & Kunci PIN (`Gate.tsx`, `Recovery.tsx`, `settings/index.tsx`)
- **Masuk & Daftar**:
  - Field: `Nama` (khusus Daftar, 1–60 karakter), `Surel` (email valid), `Kata sandi` (12–160 karakter; anti pola lemah saat daftar), dan `Kode pemilik`/`Kode undangan` (jika diwajibkan server).
  - Mode pendaftaran mengikuti `GET /api/auth/mode` (`personal` vs `multi-user`).
- **Pulihkan Akun**: Masukkan `Surel`, `Kode pemulihan` (atau minta kirim via surel jika SMTP aktif), dan `Kata sandi baru`.
- **Kunci PIN**: Verifikasi PIN numerik (4–12 angka) dengan PBKDF2-SHA256 terhadap `localStorage['ll-pin']`. Jika salah, tombol dikunci 1,2 detik.

### 4.3 Dashboard (`/`)
- **Kontrol atas**: Dropdown `Periode` (termasuk `Kustom` dengan pemilih tanggal `Dari`–`Sampai`) dan tombol `Atur widget`.
- **Grid Widget (13 widget, bisa drag-and-drop & disimpan di `prefs.order`)**:
  - **Tampil bawaan (7)**:
    1. **Ringkasan saldo**: Total saldo seluruh dompet + tombol mata (`prefs.private` untuk menyembunyikan angka), delta %, serta 3 angka ringkasan (`Pemasukan`, `Pengeluaran`, `Selisih`). Untuk akun baru yang masih kosong, otomatis berubah menjadi kartu onboarding 4 langkah.
    2. **Arus kas**: Grafik batang (< 7 titik) atau area (≥ 7 titik) dengan pilihan interval (`Harian`, `Mingguan`, `Bulanan`).
    3. **Pengeluaran per kategori**: Grafik donat dengan total di tengah + menu `...` untuk ganti persentase/nominal.
    4. **Agenda hari ini**: Maksimal 3 agenda hari ini + tautan ke `/kalender`.
    5. **Tugas prioritas**: Maksimal 3 tugas aktif teratas (diurutkan prioritas → tenggat) + tautan ke `/catatan`.
    6. **Anggaran**: Maksimal 3 anggaran bulan terpilih beserta progress bar.
    7. **Target tabungan**: Maksimal 3 target tabungan beserta progress bar.
  - **Tersembunyi bawaan (6)**: **Tren 12 bulan**, **Aktivitas pengeluaran** (heatmap 20 minggu), **5 pengeluaran terbesar**, **Agenda 7 hari**, **Tagihan** (hutang/piutang terdekat), dan **Wawasan** (perbandingan % kategori).
- **Penggabungan kondisi kosong**: Jika transaksi & kategori sama-sama kosong (atau agenda & tugas kosong), dua widget yang bertetangga otomatis digabung menjadi satu kartu kosong yang rapi agar tidak ada ruang hampa berlebihan.
- **Integrasi Kesehatan (fase 2)**: Ringkasan kebiasaan hari ini menampilkan jumlah air minum, durasi tidur, dan status aktivitas dengan tautan ke `/kesehatan`.

### 4.4 Keuangan (`/keuangan/:part?`)
Header menampilkan judul `Keuangan`, total saldo, tombol `Tambah <jenis>` sesuai tab aktif, dan 6 subnav:

1. **Transaksi (`/keuangan/tx`)**:
   - Sub-tab `Semua`, `Pengeluaran`, `Pemasukan`, `Transfer` (sinkron dengan `?jenis=`).
   - Pencarian, tombol `Filter` lanjutan (tanggal, nominal min/maks, tag, kategori, dompet), pengurutan (`Terbaru`, `Terlama`, `Terbesar`, `Terkecil`), ringkasan total keluar/masuk/transfer, serta tombol Undo/Redo (`History`).
   - Daftar virtual (`@tanstack/react-virtual`, 250 item per halaman) untuk performa lancar.
   - **Form Transaksi**: Tipe (`Pengeluaran`/`Pemasukan`/`Transfer`), Nominal (wajib > 0, maks 90T, 2 desimal), Judul (opsional), Kategori / Dompet tujuan, Dompet sumber, Tanggal. Di dalam bagian lipat `Extras`: Jam, Subkategori, Tag, Pengulangan (`Harian`–`Tahunan` + interval & hingga), Lampiran struk (JPEG/PNG/WebP ≤ 5 MB), Catatan, dan Tautan terkait.
   - *Catatan*: Transfer membutuhkan minimal 2 dompet berbeda dan tidak dihitung sebagai pemasukan/pengeluaran.
2. **Dompet (`/keuangan/wallet`)**: Daftar dompet sortable (`Tunai`, `Bank`, `E-wallet`, `Kartu kredit`, `Tabungan`) beserta saldo saat ini. Mendukung saldo awal (boleh negatif).
3. **Kategori (`/keuangan/category`)**: Daftar kategori sortable dengan dukungan kategori induk, warna, arsip, dan 16 pilihan ikon Lucide.
4. **Anggaran (`/keuangan/budget`)**: Filter bulan (`YYYY-MM`), progress bar pemakaian, peringatan `Hampir habis` / `Batas tercapai`. Validasi mencegah anggaran ganda untuk kategori & bulan yang sama.
5. **Target Tabungan (`/keuangan/goal`)**: Progress bar pencapaian + riwayat setoran di bagian `Extras`.
6. **Hutang & Piutang (`/keuangan/debt`)**: Jenis `Hutang` atau `Piutang`, jatuh tempo, progress bar, dan riwayat cicilan (validasi total cicilan ≤ nominal).

### 4.5 Kalender (`/kalender`)
- **Kontrol**: `Hari ini`, navigasi `<` / `>`, rentang tanggal aktif, 5 tab tampilan (`Bulan`, `Minggu`, `Hari`, `Agenda`, `Linimasa`), serta tombol `Blok tugas` untuk menyeret tugas aktif langsung ke jadwal.
- **Sumber data**: Menggabungkan **kegiatan (`event`)**, **transaksi berulang (`tx`)**, dan **jatuh tempo hutang/piutang (`debt`)**.
- **Interaksi**:
  - `Bulan`: Grid Sen–Min, klik sel buat kegiatan, maks 3 chip + `+N lagi`, mendukung drop tugas.
  - `Minggu` & `Hari`: Grid jam 00:00–23:00 (scroll awal 07:00), drag untuk membuat/memindah/mengubah durasi blok, presisi waktu (`5 menit` / `15 menit`), dan kontrol keyboard (`Alt+Panah`, `Alt+Shift+Panah`).
  - `Agenda`: Daftar 30 hari ke depan.
  - `Linimasa`: Garis waktu per jam dengan dukungan drop tugas.
- **Form Kegiatan (`EventForm`)**: Judul, tanggal & jam mulai/selesai, `Seluruh hari`, peringatan otomatis jika bentrok jadwal. Untuk kegiatan berulang tersedia pilihan cakupan edit (`kejadian ini saja` / `ini dan selanjutnya` / `semua`). Bagian `Extras`: Zona waktu IANA, Lokasi & peserta, Kategori & warna, Pengulangan & pengecualian tanggal, Tautan URL, Pengingat (tepat waktu s/d 1 hari sebelumnya), Deskripsi, dan Checklist sortable.

### 4.6 Catatan & Tugas (`/catatan`)
- **Toolbar**: Pencarian (judul, isi, tag), filter `Folder`, filter `Bagian` (`Aktif`, `Disematkan`, `Arsip`, `Sampah` — disimpan 30 hari dengan tombol `Pulihkan`), Undo/Redo, serta pengatur urutan folder jika folder > 1.
- **Bagian Tugas (3 tampilan)**:
  - **Daftar**: Sortable, checkbox selesai, tombol `Jadwalkan` (ke kalender) & `Fokus`, badge prioritas, tenggat (merah jika lewat).
  - **Kanban**: 3 kolom sortable (`Belum mulai`, `Dikerjakan`, `Selesai`).
  - **Eisenhower**: Matriks 2×2 untuk tugas aktif (`Kerjakan`, `Jadwalkan`, `Delegasikan`, `Tunda / abaikan`).
  - **Form Tugas**: Judul, Status, Prioritas (`Tinggi`/`Sedang`/`Rendah`), Tenggat, Estimasi menit. `Extras`: Folder, Label, Tautan terkait, Rincian, Subtugas (checklist), Kuadran Eisenhower, Sematkan/Arsip.
- **Bagian Catatan**:
  - Grid kartu sortable dengan tombol `Pin`, cuplikan teks (maks 180 karakter), folder & tag.
  - **Editor Catatan (TipTap)**: **Simpan otomatis** (debounce 550ms + flush saat keluar tab/tutup modal), 4 templat cepat (`Rapat`, `Rencana mingguan`, `Jurnal harian`, `Daftar belanja`), toolbar format lengkap (H2, tebal, miring, daftar, nomor, checklist, kutipan, kode, tabel 3×3, tautan, undo/redo), serta pengurut ulang checklist via drag-and-drop.
- **Timer Fokus (`Focus`)**: Countdown `MM:SS` (1–180 menit, bawaan 25 menit), tersimpan di `localStorage['ll-running']` sehingga tetap jalan saat modal ditutup dan sinkron antar tab. Tombol `Akhiri & catat` menyimpan durasi ke tugas lewat `POST /api/focus`.

### 4.7 Kesehatan (`/kesehatan`)
Header menampilkan ikon `HeartPulse`, judul `Kesehatan`, pemilih tanggal, dan tombol `Catat makanan`. Ringkasan harian tetap terlihat saat pengguna berpindah tab.

1. **Ringkasan Harian**:
   - **Kalori**: Progress bar asupan terhadap target harian (contoh: `1.250 / 1.700 kkal`). Warna awal hijau, berubah menjadi kuning saat asupan mendekati target, lalu merah jika asupan melebihi estimasi pengeluaran energi harian (TDEE).
   - **Makronutrien**: Tampilkan progres protein terhadap target profil (contoh: `75 / 100 g`), disertai total karbohidrat dan lemak dalam gram.
   - **Defisit / Surplus**: Bandingkan asupan dengan TDEE. Tampilkan sisa menuju target secara terpisah. Jika profil belum lengkap, tampilkan total asupan dan tombol `Lengkapi profil`.
2. **Catatan Makan**:
   - Pilih waktu makan (`Pagi`, `Siang`, `Malam`, `Camilan/Begadang`), cari makanan di katalog, lalu atur porsi (`0,5×`, `1×`, `1,5×`, `2×`). Pratinjau kalori dan makro mengikuti porsi.
   - **Menu Favorit / Racikan**: Simpan kombinasi makanan beserta porsinya, misalnya `Sarapan Kos` (2 telur rebus + 1 kopi hitam). Satu klik mencatat seluruh komponen pada waktu makan yang dipilih.
   - **Input Kustom**: Untuk menu warung yang belum ada di katalog, cukup isi nama, estimasi kalori, dan protein. Karbohidrat dan lemak yang belum diketahui ditandai `—`.
   - Tambah, ubah, atau hapus catatan untuk memperbarui ringkasan tanggal aktif.
3. **Katalog Makanan**:
   - Tambah, cari, ubah, dan hapus makanan. Setiap item memuat nama, ukuran & satuan porsi, kalori (kkal), protein, karbohidrat, lemak (g), estimasi harga (Rp), kategori, dan tag.
   - Filter tag seperti `Tanpa Kulkas`, `Cepat <5 Menit`, `Warung`, dan `Tinggi Protein`.
   - **Keuangan (opsional)**: Gunakan estimasi harga sesuai porsi untuk mengisi nominal awal form `Pengeluaran`. Saldo berubah setelah pengguna mengonfirmasi transaksi.
4. **Kebiasaan & Tidur**:
   - **Air putih**: Tambah atau kurangi jumlah gelas, lalu tampilkan total dalam ml atau liter sesuai ukuran gelas. Contoh target pengguna: `2,5 L` atau `8 gelas`.
   - **Kafein**: Tandai apakah konsumsi kafein terakhir sebelum `15.00`.
   - **Tidur**: Isi jam tidur & bangun. Hitung durasi termasuk saat melewati tengah malam. Contoh indikator hijau jika tidur paling lambat `00.30` dan durasi minimal 7 jam.
   - **Aktivitas fisik**: Catat jumlah langkah dan centang latihan yang selesai, misalnya `Jalan kaki 6.000 langkah` atau `Latihan di kamar 15 menit`.
5. **Berat Badan & Evaluasi Mingguan**:
   - **Profil**: Isi usia, jenis kelamin, tinggi, berat terkini, berat tujuan, tingkat aktivitas, dan target protein. Hitung estimasi metabolisme basal (BMR), TDEE, serta target kalori saat profil atau berat terkini berubah.
   - **Log Timbangan**: Catat tanggal, berat (kg), lingkar pinggang (cm, opsional), dan catatan. Grafik garis mingguan (Recharts) membandingkan perkembangan berat dengan target pengguna.

### 4.8 Quick Utilities (`/utilities/:tool?`)
Seluruh 14 alat bantu diproses **100% di sisi browser** (tidak ada berkas yang diunggah ke server). Halaman utama menyediakan kotak pencarian alat dan 4 kategori:

| Kategori | Daftar Alat |
| --- | --- |
| **PDF (5)** | **Gabung PDF** (drag-and-drop urutan, maks 25 MB/file), **Pisah PDF**, **Kompres PDF**, **Gambar ke PDF**, **PDF ke Gambar** |
| **Gambar (3)** | **Kompres Gambar** (slider kualitas + preset 50%/75%/90% + hemat %), **Resize / Crop**, **Ubah Format** (PNG/JPG/WebP) |
| **Teks (3)** | **Snippet Tersimpan** (tambah/salin satu klik), **Penghitung Kata** (kata, karakter, kalimat, paragraf), **Ubah Huruf** (UPPER, lower, Judul, Kalimat) |
| **Lainnya (3)** | **QR Code** (ekspor PNG 512×512 px), **Color Picker** (palet cepat, HEX & RGB), **Password Generator** (panjang, tipe karakter, opsi hindari karakter mirip) |

### 4.9 Pengaturan (`/pengaturan`)
Terdiri dari 5 panel utama (+ tombol `Panduan singkat` di header):
1. **Profil & Tampilan**: Ubah nama (maks 60 karakter), pilih tema (`Terang`, `Gelap`, `Ikuti sistem`), dan kepadatan UI (`Nyaman` / `Ringkas`).
2. **Akun & Keamanan**: Info email & zona waktu, ganti kata sandi (mencabut semua sesi aktif), kelola **10 kode pemulihan** sekali pakai (salin/unduh `dailyhub-pemulihan.txt`), **Riwayat perubahan** (maks 100 entri audit), dan tombol keluar.
3. **Pengingat**: Aktifkan/nonaktifkan notifikasi browser.
4. **Kunci Aplikasi**: Pasang, ubah, atau hapus PIN lokal (4–12 angka).
5. **Data & Cadangan**: Buka modal **Impor & Ekspor** (JSON opsional terenkripsi AES-GCM `LL-AES-1`, CSV transaksi, ICS agenda, pratinjau impor maks 100 MB, dan opsi pulihkan penuh) serta tombol muat/hapus data demo.

---

## 5. Fitur Global & Pintasan Keyboard

| Fitur | Pemicu | Cara Kerja Singkat |
| --- | --- | --- |
| **Pencarian & Perintah** | `Ctrl/Cmd + K` atau tombol cari | Cari semua entri aktif (maks 30 hasil) + pintasan perintah cepat. |
| **Tambah Cepat** | Tombol `Tambah` di topbar | Modal pilih cepat: Transaksi, Kegiatan, Tugas, atau Catatan. |
| **Undo / Redo** | `Ctrl/Cmd + Z` / `Shift + Z`, toast, tombol `History` | Riwayat in-memory di `store.ts` (maks 40 langkah) untuk data & urutan. |
| **Notifikasi Pengingat** | Ikon `Bell` + izin browser | Cek tiap 20 detik saat tab aktif; isi disamarkan bila aplikasi terkunci PIN. |
| **Mode Gelap / Tema** | Topbar, `AccountMenu`, `Pengaturan` | Sinkron lewat `theme.js` (`localStorage['ll-display-theme']`), ganti favicon & transisi `startViewTransition`. |
| **Sembunyikan Saldo** | Ikon mata di Dashboard | Mengubah angka saldo menjadi `Rp •••••••` (`prefs.private`). |
| **Transaksi Berulang** | Otomatis saat login & tiap 60 detik | Memanggil `POST /api/finance/posting` saat login dan `dueRows()` saat daring. |
| **Pintasan Kalender** | Khusus di `/kalender` (di luar input) | `N` (baru), `T` (hari ini), `←`/`→` (pindah periode), `1`–`5` (tampilan), `Alt+Panah` (geser), `Alt+Shift+Panah` (resize). |

---

## 6. Database, API & Alur Data

### 6.1 Skema Database (`schema.prisma` & `sqlite.prisma`)
Skema PostgreSQL dan SQLite identik:

| Tabel | Peran & Kolom Kunci |
| --- | --- |
| **`User`** | Data akun: `id`, `email` (unique), `hash` (Argon2id), `zone`, `slot` (`'owner'` di mode personal), `prefs` (JSON), `revision` (optimistic concurrency control), `created`. |
| **`Session`** | Sesi cookie: `id`, `owner` → `User`, `access` & `refresh` (hash SHA-256), `expires`, `deadline`, `revoked`. |
| **`Entry`** | Semua data pengguna (`wallet`, `category`, `tx`, `budget`, `goal`, `debt`, `event`, `task`, `note`): PK `[owner, id]`, `kind`, `payload` (`{ tz, timed, row }`, nominal disimpan ×100 sebagai sen integer, waktu UTC ISO), `search`, `updated`, `deleted` (soft delete 30 hari). |
| **`Audit`** | Log aktivitas perubahan: `id`, `owner`, `at`, `action`, `count`. |
| **`Recovery`** | Kode pemulihan & token email: `digest` (SHA-256), `owner`, `kind` (`'code' \| 'email'`), `expires`. |

**Data Kesehatan (rancangan)**: Gunakan `Entry.kind` untuk membedakan jenis data dan `payload.row` untuk menyimpan rinciannya. Kelima kelompok data memakai `owner` dan `id` milik `Entry` pada kedua skema Prisma.

| Jenis entri (`kind`) | Peran & Kolom Kunci |
| --- | --- |
| `user_health_profile` | Satu profil per akun: `age`, `gender`, `height_cm`, `current_weight_kg`, `target_weight_kg`, `activity_level`, `daily_calorie_target`, `daily_protein_target_g`, `updated_at`. |
| `foods` | Katalog per porsi: `name`, `serving_unit`, `serving_size`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `estimated_price_idr`, `category`, `tags`, `is_custom`. Racikan menyimpan daftar komponen (`food_id`, `portion_multiplier`). |
| `food_logs` | Catatan makan: `date`, `meal_type`, `food_id` (opsional untuk input kustom), `name`, `portion_multiplier`, `calculated_calories`, `calculated_protein_g`, `calculated_carbs_g`, `calculated_fat_g`, `notes`, `created_at`. |
| `daily_habits` | Satu catatan per tanggal dan akun: `date`, `water_ml`, `sleep_time`, `wake_time`, `sleep_duration_hours`, `caffeine_before_15`, `workout_done`, `steps_count`. |
| `weight_logs` | Riwayat timbangan: `date`, `weight_kg`, `waist_cm`, `notes`. |

### 6.2 Keamanan & Endpoint API
- **Proteksi**: Semua request tulis wajib menyertakan header `X-DailyHub: 1` (anti-CSRF), validasi `Origin`, rate limit global 240/menit (auth sensitif 8/menit), serta cookie sesi `ll_at` (10 menit) & `ll_rt` (7 hari) berstatus `HttpOnly`, `SameSite=Strict`, `Path=/api` (`Secure` di produksi).
- **Infrastruktur**: `GET /health`, `GET /ready`, `GET /docs` (Swagger dev).

**Autentikasi (`/api/auth/*`)**:
- `GET /mode` · `POST /resume` · `GET /me` · `POST /register` · `POST /login` (batas 5× gagal / 15 menit per email) · `POST /refresh` · `POST /logout` · `POST /password` · `POST /codes` · `POST /email` · `POST /reset`.

**Data & Fitur (`/api/*`)**:
- `GET /snapshot` — Ambil `revision`, `prefs`, dan seluruh entri aktif + sampah 30 hari.
- `POST /changes` — Commit delta (`rows`, `remove`, `prefs`, `replace`) dengan validasi `revision` & integritas relasi (`checkLinks`).
- `GET /entries` · `POST /entries/:id/restore` · `GET /audit`.
- `POST /finance/posting` · `GET /finance?month=YYYY-MM`.
- `GET /calendar?from=...&to=...` (maks 366 hari) · `GET /organize` (daftar folder & tag unik).
- `POST /focus` (tambah durasi fokus `1..10800` detik ke tugas).
- **Kesehatan (rancangan)**: Muat entri lewat `GET /snapshot` dan simpan lewat `POST /changes`. Perluas kontrak Zod dan `checkLinks` agar referensi makanan dan racikan hanya mengarah ke katalog akun yang sama.
- `GET /export?format=json|csv|ics` · `POST /import/preview`.

### 6.3 Alur Inti
1. **Login & Hydrate**: `POST /api/auth/resume` → jika belum login tampilkan `Login`. Setelah login/register, aplikasi memuat ulang lalu `hydrate()` menjalankan `POST /api/finance/posting`, mengambil `GET /api/snapshot`, menyimpannya ke Dexie (`DailyHub-v2-<userId>`), dan mencatat `ll-viewer` di `localStorage`.
2. **Simpan Perubahan**: Validasi Zod di klien → antrean serial (`client.ts`) → `POST /api/changes` membawa `revision` → server memvalidasi relasi, menyimpan nominal dalam sen (`×100`), menaikkan `revision`, menulis `Audit` → Dexie diperbarui.
3. **Perhitungan Saldo**: Semua hitungan memakai integer sen (`Math.round(x * 100)`) di `packages/shared/src/domain/finance.ts`. Dimulai dari `opening` tiap dompet: `Pemasukan` menambah dompet sumber, `Pengeluaran` mengurangi dompet sumber, dan `Transfer` memindahkan saldo dari `wallet` ke `to` tanpa masuk hitungan `totals` (pemasukan/pengeluaran).

### 6.4 Sumber Data & Perhitungan Kesehatan
- **Katalog awal**: Siapkan `foods.json` berisi 30–50 menu harian untuk MVP dan perluas menjadi 50–100 menu. Gunakan Tabel Komposisi Pangan Indonesia (TKPI) untuk makanan lokal, label kemasan untuk produk bermerek, dan estimasi pribadi untuk menu warung. Samakan ukuran porsi sebelum memasukkan nilai gizi.
- **Sumber opsional**: Open Food Facts untuk produk kemasan berdasarkan barcode dan FatSecret Platform API untuk menu restoran. Pencatatan harian memakai katalog lokal.
- **Porsi**: Kalikan nilai gizi per porsi dengan `portion_multiplier` (> 0). Simpan hasil saat pencatatan agar perubahan katalog tidak mengubah riwayat. Jumlahkan nilai sebelum pembulatan, lalu tampilkan kalori dalam bilangan bulat dan makro dengan 1 desimal.
- **Contoh**: Telur rebus dengan nilai per butir 75 kkal dan 6,3 g protein pada porsi `1,5×` menghasilkan 112,5 kkal dan 9,45 g protein. Tampilan dibulatkan menjadi `113 kkal` dan `9,5 g`.
- **Ringkasan harian**: Kelompokkan catatan menurut tanggal lokal pengguna (`User.zone`). Tandai total makro sebagai parsial jika ada nilai yang belum diisi.

| Perhitungan | Aturan |
| --- | --- |
| **BMR (Mifflin–St Jeor)** | `10 × berat_kg + 6.25 × tinggi_cm - 5 × usia + k` dengan `k = 5` untuk laki-laki dan `k = -161` untuk perempuan. |
| **TDEE** | `BMR × faktor aktivitas`. Gunakan `sedentary` (jarang olahraga) = 1,2, `light` (1–3 kali/minggu) = 1,375, atau `moderate` (3–5 kali/minggu) = 1,55. |
| **Target kalori otomatis** | `Math.max(BMR, TDEE - 350)` kkal/hari. Gunakan berat dari catatan paling baru berdasarkan tanggal penimbangan. |
| **Sisa target** | `target harian − total asupan`. Angka negatif menunjukkan jumlah kalori di atas target. |
| **Estimasi defisit / surplus** | `total asupan − TDEE`. Nilai negatif berarti defisit, nol berarti seimbang, dan positif berarti surplus. |

---

## 7. Arsitektur CSS & Komponen UI

> Untuk spesifikasi warna, tipografi, radius, dan tata letak visual lengkap, lihat [`design/DESIGN.md`](../design/DESIGN.md).

- **Urutan import CSS (`apps/web/src/style.css`)**: Tailwind CSS v4 → `tokens.css` → `base.css` → `nav.css` → `content.css` → `fields.css` → `desktop.css` → `mobile.css` → `editorial.css` → `interaction.css` → `sort.css` → `controls.css` → `motion.css` + stylesheet khusus per fitur (`dashboard.css`, `figures.css`, `finance.css`, `calendar.css`, `notes.css`, `health.css`, `utilities.css`, `settings.css`).
- **Kepadatan & Aksesibilitas**:
  - `:root[data-density='ringkas']` mengecilkan jarak & padding komponen.
  - `prefers-reduced-transparency: reduce` / `prefers-contrast: more` mengembalikan permukaan blur dialog ke warna solid.
  - `prefers-reduced-motion: reduce` menonaktifkan seluruh animasi dan transisi.
- **Komponen UI bersama (`apps/web/src/components/ui/`)**: `Button`, `IconButton`, `Input`, `DatePicker`, `TimePicker`, `TextArea`, `AutoArea`, `Select`, `Check`, `Combo`, `Suggest`, `Money`, `MoneyInput`, `Tabs`, `Modal`, `Drawer`, `Dialogs`, `Toast`, `FormEnd`, `History`, `Empty`, `Checklist`, `Table`, `Panel`, `PageTitle`, `Loading`, `Progress`, `Related`, `Extras`, `SortArea`/`SortList`/`Ordered`, `AccountMenu`, `Theme`.

---

## 8. Aturan Penamaan (UI vs Teknis)

### 8.1 Teks yang Dilihat Pengguna (aman diubah jika rebranding)
- `apps/web/index.html` (`<title>`), `apps/web/public/manifest.webmanifest` (`name`, `short_name`)
- `apps/web/src/App.tsx` (brand sidebar, topbar HP, `document.title`)
- `apps/web/src/Gate.tsx` (halaman login/daftar), `apps/web/src/main.tsx` (error boundary)
- `apps/web/src/components/ui/Dialogs.tsx` (judul panduan awal), `apps/web/src/features/settings/index.tsx` (halaman kunci PIN)
- `apps/web/src/data/runtime.ts` (judul notifikasi), `apps/web/src/features/finance/Exchange.tsx` (nama file ekspor JSON), `apps/web/src/Recovery.tsx` (nama file kode pemulihan), `apps/api/src/services/auth.ts` (subjek surel pemulihan)

### 8.2 Nama Teknis (**JANGAN diubah** saat mengubah tampilan)
- Header CSRF: `'X-DailyHub'` (`client.ts`, `server.ts`, seluruh tes).
- Nama IndexedDB: `'DailyHub-v2-' + id` (`store.ts`) — mengubahnya memutus cache lokal pengguna.
- Cache Service Worker: `'dailyhub-__VERSION__'` (`sw.js`).
- Nama paket monorepo: `@dailyhub/api`, `@dailyhub/web`, `@dailyhub/shared`, `@dailyhub/config`.
- Identifier kalender ICS: `PRODID:-//DailyHub//ID` & `UID:...@dailyhub` (`ics.ts`).
- Daftar kata sandi terlarang (`contracts.ts`), judul Swagger (`server.ts`), dan konfigurasi Docker/DB (`deploy/docker-compose.prod.yml`, `POSTGRES_DB: dailyhub`).

---

## 9. Batasan & Catatan Teknis

1. **Mode luring hanya-baca**: Saat offline, pengguna hanya bisa melihat data yang sudah di-cache di IndexedDB; penambahan/penyuntingan membutuhkan koneksi ke API.
2. **Sinkronisasi antar-tab terbatas**: Hanya pergantian akun (`ll-viewer`) dan timer fokus (`ll-running`) yang langsung sinkron antar tab via event `storage`. Perubahan data lain dari tab berbeda baru terlihat setelah muat ulang.
3. **Pengingat & transaksi berulang bergantung browser aktif**: Tidak ada cron/push di server; pengecekan berjalan lewat interval di klien saat aplikasi terbuka.
4. **PIN hanya mengunci tampilan**: `localStorage['ll-pin']` memblokir layar React, **bukan** mengenkripsi isi IndexedDB di browser.
5. **Bahasa tunggal**: `packages/shared/src/i18n.ts` saat ini hanya menyediakan bahasa Indonesia (`messages.id`).
6. **Field warisan `prefs.dark`**: Masih ada di skema preferensi demi kompatibilitas, meskipun tema UI sepenuhnya diatur oleh `prefs.theme` (`'sistem' | 'terang' | 'gelap'`).
7. **Estimasi Kesehatan**: Nilai gizi bergantung pada sumber data dan ukuran porsi. Target otomatis dan contoh kebiasaan merupakan parameter aplikasi, bukan rekomendasi medis individual.

**Tahapan implementasi Kesehatan**:

1. **Fase 1 (MVP)**: Katalog awal, profil & target, pencatatan makan cepat, serta progress bar kalori dan protein harian.
2. **Fase 2 (Kebiasaan & Tidur)**: Pencatatan air putih, kafein, tidur, aktivitas fisik, dan ringkasan kebiasaan di Dashboard.
3. **Fase 3 (Evaluasi Mingguan)**: Grafik berat badan, menu racikan sekali klik, dan integrasi biaya makan ke Keuangan secara opsional.
