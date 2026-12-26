# Dokumentasi Sistem DailyHub (`docs/SYSTEM.md`)

> Dokumen ini disusun berdasarkan pembacaan langsung kode sumber proyek (tanpa mengubah kode apa pun, tanpa membaca `.env`, token, kata sandi, maupun isi `dailyhub.db`). Tujuannya menjadi acuan tunggal untuk mengubah tampilan (UI) tanpa merusak logika, kontrak API, skema database, maupun alur kerja.

---

## 1. Ringkasan Aplikasi, Tech Stack, Struktur Folder, & Cara Menjalankan

### 1.1 Ringkasan Aplikasi
DailyHub (`version: "2.1.0"`, `package.json`) adalah aplikasi web pribadi berbahasa Indonesia untuk mengelola **keuangan**, **kalender/agenda**, **catatan**, dan **tugas** dalam satu tempat, serta merencanakan modul **Quick Utilities** (`[Tahap 2, direncanakan]`) berisi 14 alat bantu harian (PDF, gambar, teks, dan utilitas lain) yang diproses langsung di browser. Aplikasi berjalan sebagai monorepo (`apps/web` + `apps/api` + `packages/shared`) dengan penyimpanan utama di backend API (SQLite untuk lokal, PostgreSQL untuk produksi) dan cache baca luring di browser (Dexie / IndexedDB). Aplikasi **tidak** terhubung ke rekening bank.

### 1.2 Tech Stack

| Lapisan | Teknologi & Versi (dari `package.json`) |
| --- | --- |
| Runtime & Paket | Node.js `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0`, `pnpm@10.30.2`, TypeScript `~5.9.3` |
| Frontend (`apps/web`) | React `^19.2.0`, React DOM `^19.2.0`, Vite `^7.2.0`, Tailwind CSS `^4.1.0` (`@tailwindcss/vite`), React Router DOM `^7.9.6` (`HashRouter`) |
| State & Data FE | TanStack React Query `^5.90.0` (sesi/mode/audit), Zustand `^5.0.8` (UI/modal/toast/undo/timer), Dexie `^4.2.0` + `dexie-react-hooks` (IndexedDB lokal) |
| Form & Validasi | React Hook Form `^7.70.0`, `@hookform/resolvers` `^5.2.0`, Zod `^4.1.0` |
| Editor, Grafik, DnD, Util | TipTap `^3.11.0` (`starter-kit`, `extension-list`, `extension-table`), Recharts `^3.5.0`, `@dnd-kit/core` `^6.3.1` + `sortable` `^10.0.0` + `utilities`, `@tanstack/react-virtual` `^3.13.0`, `lucide-react` `^0.555.0`, `dompurify` `^3.3.0`, `date-fns` `^4.1.0`, `date-fns-tz` `^3.2.0`, `@date-fns/tz` `^1.4.1`, `papaparse` `^5.5.3`, `ical.js` `^2.2.1` |
| Font | `@fontsource-variable/fraunces`, `@fontsource-variable/hanken-grotesk`, `@fontsource-variable/jetbrains-mono` (`@fontsource-variable/plus-jakarta-sans` terpasang tetapi **tidak diimpor** di `apps/web/src/main.tsx`) |
| Backend (`apps/api`) | Fastify `^5.8.0`, `@fastify/cookie`, `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/swagger`, `@fastify/swagger-ui`, `fastify-type-provider-zod`, Prisma `7.8.0` (`@prisma/client`, `@prisma/adapter-libsql`, `@prisma/adapter-pg`), `@libsql/client`, `pg`, `@node-rs/argon2`, `nodemailer`, `sanitize-html`, Zod `^4.1.0` |
| Pengujian & Kualitas | Vitest `^4.0.0`, Testing Library, `fake-indexeddb`, `jsdom`, Playwright `^1.56.1`, `axe-core`, ESLint `^9.39.1`, Prettier `^3.7.0` |

### 1.3 Struktur Folder Utama

```text
dailyhub/
├── apps/
│   ├── api/
│   │   ├── prisma/              # schema.prisma (PostgreSQL), sqlite.prisma (SQLite)
│   │   ├── scripts/generate.mjs # generator Prisma Client ganda
│   │   ├── src/
│   │   │   ├── controllers/     # auth.ts, ledger.ts
│   │   │   ├── db/              # client.ts, migrate.ts, migrations.ts
│   │   │   ├── domain/storage.ts# sanitasi HTML/foto, encode/decode nominal & zona waktu
│   │   │   ├── generated/       # output Prisma (postgresql/, sqlite/)
│   │   │   ├── repositories/    # auth.ts, ledger.ts
│   │   │   ├── routes/          # auth.ts, ledger.ts
│   │   │   ├── services/        # auth.ts, ledger.ts, exchange.ts
│   │   │   ├── config.ts, demo.ts, errors.ts, main.ts, reset-password.ts, server.ts
│   │   └── test/                # tes integrasi API
│   └── web/
│       ├── e2e/                 # tes Playwright
│       ├── public/              # icon-192.png, icon-512.png, manifest.webmanifest, mark.svg, mark-dark.svg, sw.js, theme.js
│       ├── src/
│       │   ├── App.tsx          # shell layout, sidebar, topbar, routing, bottom nav, shortcut
│       │   ├── Gate.tsx         # autentikasi (Login, Register, hydrate snapshot, signOut)
│       │   ├── Recovery.tsx     # Codes (buat kode pemulihan) & Forgot (pulihkan akun)
│       │   ├── main.tsx         # entry point React, ErrorBoundary, HashRouter, QueryClient, font
│       │   ├── style.css        # entry CSS (Tailwind + import semua stylesheet)
│       │   ├── components/ui/   # AccountMenu, Combo, Dialogs, Extras, kit, Money, Sortable, submit, surfaces, Theme
│       │   ├── data/            # client.ts, exchange.ts, runtime.ts, security.ts, store.ts
│       │   ├── features/
│       │   │   ├── calendar/    # index, Form, Grid, Timeline, Agenda, fields, calendar.css
│       │   │   ├── dashboard/   # index, Metrics, Charts, Heatmap, Preview, widgets, dashboard.css, figures.css
│       │   │   ├── finance/     # index, Form, TxDetails, Exchange, shared, defaultAccounts, receipt
│       │   │   ├── notes/       # index, Editor, task, Focus, CheckOrder, notes.css
│       │   │   └── settings/    # index, Account
│       │   └── styles/          # tokens, base, nav, content, fields, desktop, mobile, editorial, interaction, sort, controls, motion, palette.ts
│       ├── index.html, package.json, playwright.config.ts, tsconfig.json, vite.config.ts
├── packages/
│   ├── config/                  # eslint, prettier, tsconfig bersama
│   └── shared/src/              # contracts.ts, csv.ts, demo.ts, i18n.ts, ics.ts, relations.ts, seed.ts, domain/
├── deploy/                      # Dockerfile, docker-compose.prod.yml, Caddyfile, nginx.conf, skrip backup/restore/init
├── scripts/                     # build-api, dev, doctor, free-ports, init, pnpm-only, ports
├── docs/                        # dokumentasi lain + screenshots/
├── docker-compose.yml, package.json, pnpm-workspace.yaml, tsconfig.json, vitest.config.ts
```

### 1.4 Cara Menjalankan (berdasarkan `package.json` & `README.md`)
- Pertama kali: `pnpm install --frozen-lockfile` → `pnpm init:local` → `pnpm generate` → `pnpm run doctor` → `pnpm dev`.
- `pnpm dev` menjalankan `node --import tsx scripts/dev.mjs` (menyalakan Vite FE dan Fastify API bersama; bawaan FE `http://localhost:5173`, API `http://127.0.0.1:3100`, Swagger dev `/docs`, health `/health`, readiness `/ready`).
- Perintah lain di root `package.json`:
  - `pnpm build`: generate Prisma + typecheck + `build-api.mjs` + build Vite web.
  - `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm audit:deps`.
  - `pnpm test`, `pnpm coverage`, `pnpm e2e` (Playwright).
  - `pnpm db:migrate`, `pnpm demo:seed`, `pnpm demo:clear`, `pnpm reset-password`, `pnpm dev:stop`.

---

## 2. Daftar Semua Route, Halaman, dan Tab

Aplikasi memakai **`HashRouter`** (`apps/web/src/main.tsx`), sehingga URL berbentuk `/#/...`.

### 2.1 Gerbang Autentikasi (sebelum masuk `Shell`, `apps/web/src/Gate.tsx`)
| Kondisi | Tampilan |
| --- | --- |
| Memuat sesi awal | `Loading` (skeleton) |
| Gagal koneksi API / mode | Halaman `Koneksi terputus` + tombol `Coba lagi` |
| `session.data === null` | Halaman **Masuk / Daftar akun** (`Login`) atau form **Pulihkan akun** (`Forgot`, toggle state lokal `forgot`) |
| `useUI.locked === true` | Halaman **Kunci PIN** (`Lock` di `apps/web/src/features/settings/index.tsx`) |

### 2.2 Route Utama (`apps/web/src/App.tsx`)
| Route | Komponen | Judul Dokumen | Tab / Sub-route Internal |
| --- | --- | --- | --- |
| `/` | `Dashboard` (`features/dashboard/index.tsx`) | `Dashboard · DailyHub` | Tidak ada tab; ada dropdown periode (`Bulan ini`, dst. + `Kustom`) |
| `/dashboard` | Redirect `Navigate to="/"` | — | — |
| `/keuangan/:part?` | `Finance` (`features/finance/index.tsx`) | `Keuangan · DailyHub` | Subnav: `/keuangan/tx` (default), `/keuangan/wallet`, `/keuangan/category`, `/keuangan/budget`, `/keuangan/goal`, `/keuangan/debt`. Di tab `tx` ada query `?jenis=semua\|keluar\|masuk\|transfer` |
| `/kalender` | `Calendar` (`features/calendar/index.tsx`) | `Kalender · DailyHub` | Tab: `Bulan` (default), `Minggu`, `Hari`, `Agenda`, `Linimasa` |
| `/catatan` | `Notes` (`features/notes/index.tsx`) | `Catatan & Tugas · DailyHub` | Tab tugas: `Daftar` (default), `Kanban`, `Eisenhower`. Filter bagian: `Aktif` (default), `Disematkan`, `Arsip`, `Sampah` |
| `/utilities/:tool?` | `Utilities` (`features/utilities/index.tsx`) | `Quick Utilities · DailyHub` | Daftar 14 alat bantu (PDF, Gambar, Teks, Lainnya) + sub-halaman alat (`gabung-pdf`, `pisah-pdf`, `kompres-pdf`, `gambar-ke-pdf`, `pdf-ke-gambar`, `kompres-gambar`, `resize-crop`, `ubah-format`, `snippet-teks`, `password-generator`) serta modal `QR Code`, `Color Picker`, dan `Tambah snippet` |
| `/pengaturan` | `Settings` (`features/settings/index.tsx`) | `Pengaturan · DailyHub` | Tidak ada tab (5 panel; `Account` punya 3 `<details>` lipat: Ganti kata sandi, Kode pemulihan, Riwayat perubahan) |
| `*` | Redirect `Navigate to="/"` | — | — |

> **Catatan Navigasi**: `/pengaturan` **tidak** tampil di sidebar utama maupun bottom nav HP; pengguna membukanya lewat `AccountMenu` (profil di bawah sidebar / avatar di topbar HP), hasil pencarian `Ctrl K`, atau tautan `Atur notifikasi browser` di drawer `Pengingat`.

### 2.3 Daftar Semua Modal & Drawer Global (`apps/web/src/components/ui/Dialogs.tsx`)
| Nilai `useUI.view` | Tipe | Komponen | Judul |
| --- | --- | --- | --- |
| `'quick'` | Modal | `Quick` | `Tambah` |
| `'search'` | Modal | `Quick search` | `Pencarian & perintah` |
| `'custom'` | Drawer | `Customize` | `Atur widget` |
| `'alerts'` | Drawer | `Alerts` | `Pengingat` |
| `'tour'` | Modal | `Intro` | `Mulai memakai DailyHub` |
| `'focus'` | Modal | `Focus` | `Timer fokus` |
| `'data'` | Modal (wide) | `Exchange` | `Impor & ekspor` |
| `{ kind: 'tx' \| 'wallet' \| 'category' \| 'budget' \| 'goal' \| 'debt', row? }` | Modal (`wide` untuk `tx`) | `FinanceForm` | `Tambah/Ubah <jenis>` |
| `{ kind: 'event', row?, occ?, start?, end?, task? }` | Modal (wide) | `EventForm` | `Tambah/Ubah kegiatan` |
| `{ kind: 'task', row? }` | Modal (wide) | `TaskForm` | `Tambah/Ubah tugas` |
| `{ kind: 'note', row? }` | Modal (wide) | `Editor` | `Catatan baru` / `Catatan` |

> **Modal direncanakan (`[Tahap 2]` — Quick Utilities, belum di `Dialogs.tsx`)**: `Tambah snippet`, `Color Picker`, `QR Code`, dan `Password Generator` (versi modal selain versi halaman penuh). Referensi desain ada di `design/screen/pop up/`.

---

## 3. Rincian Setiap Halaman, Tab, Pop-up, dan Drawer

### 3.1 Shell Layout (`apps/web/src/App.tsx`)
- **Desktop**: Sidebar kiri (`<aside className="side">`) + Area kerja kanan (`.workspace`: Topbar `<header className="top">` + `<main id="main">`). Skip link `.skip` (`Ke konten`).
- **Sidebar**: Brand (`mark.svg` + `DailyHub`), menu utama (`Dashboard`, `Keuangan`, `Kalender`, `Catatan & Tugas`, serta `Quick Utilities` **[Tahap 2, direncanakan]**), spacer `.grow`, `Pengaturan` + `AccountMenu placement="up"`. Bisa diciutkan lewat tombol topbar `Alihkan sidebar` (`.compact`).
- **Topbar**:
  - Kiri: tombol `Alihkan sidebar` (`PanelLeft`), tanggal hari ini (`EEEE, d MMMM yyyy`), di HP tampil `.mobile-brand` (`mark.svg` + `DailyHub`).
  - Kanan: tombol pencarian (`Cari apa saja...` + `kbd Ctrl K`), tombol `Theme quick` (ganti `terang` → `gelap` → `sistem`), tombol `Pengingat` (`Bell` + titik indikator jika ada alert/peringatan anggaran), tombol `Kunci` (`LockKeyhole`, hanya jika `pinEnabled`), tombol utama `Tambah` (`Plus`), dan `AccountMenu placement="down" mobile`.
- **Banner luring**: muncul di atas konten `<main>` jika `!navigator.onLine`: `Mode luring · Anda dapat membaca data. Sambungkan kembali sebelum menyunting.`
- **Menu Akun (`apps/web/src/components/ui/AccountMenu.tsx`)**:
  - Trigger desktop: inisial avatar + `prefs.name` + `Akun pribadi` + ikon `ChevronsUpDown`. Trigger HP: tombol avatar bulat saja.
  - Isi menu: `Pengaturan` → `/pengaturan`, separator, grup `Tema` (`Terang`, `Gelap`, `Ikuti sistem` sebagai `menuitemradio`), separator, `Keluar` (danger, memanggil `signOut()`).
  - Navigasi keyboard: `ArrowDown`, `ArrowUp`, `Home`, `End`, `Escape`, `Tab`.
- **Perbedaan layar HP (`≤ 760px`, `apps/web/src/styles/mobile.css`)**:
  - Sidebar, tombol toggle sidebar, tanggal topbar, teks/kbd pencarian disembunyikan.
  - Muncul `.bottom` (fixed bottom nav): `Dashboard`, `Keuangan`, `Kalender`, `Catatan` (label dipendekkan dari `Catatan & Tugas`).
  - Muncul `.mobile-brand` dan `.mobile-account` di topbar.
  - Tombol pencarian menjadi ikon saja (32px).

---

### 3.2 Halaman Login, Register, Lupa Password (`Gate.tsx`, `Recovery.tsx`)
- **Susunan dari atas ke bawah** (`main.entry`):
  1. Panel `section.cover`: logo `mark.svg` + `DailyHub`, ilustrasi SVG garis elips 90 rotasi (`.etch`), heading `Uang, waktu, dan rencana.`, subteks `Satu buku untuk mencatatnya.`
  2. Form kanan (`form.stack`): eyebrow (`KeyRound` + `Edisi pribadi` / `Ruang pribadi`), judul (`Buat akun pemilik` / `Daftar akun` / `Masuk ke DailyHub`), field input, pesan error (`role="alert"`), tombol submit (`Masuk` / `Buat akun` + `ArrowRight`), tombol tautan `Lupa password?` (saat login), dan tombol toggle `Buat akun baru` / `Sudah punya akun? Masuk` (khusus `multi-user` saat `registration: true`).
- **Field form Login/Register**:
  | Label | Tipe | Wajib | Validasi (`contracts.ts`) |
  | --- | --- | --- | --- |
  | `Nama` (hanya Register) | text | Ya | `title.max(60)` (trim, 1–60 karakter) |
  | `Surel` | email | Ya | email valid, max 254, lowercase |
  | `Kata sandi` | password | Ya | 12–160 karakter; saat Register wajib `newPassword` (bukan pola lemah/berulang) |
  | `Kode pemilik` / `Kode undangan` (Register & `requiresCode`) | password | Sesuai server | max 256; di mode `personal` hint: `Salin BOOTSTRAP_CODE dari berkas .env di server.` |
- **Form Pulihkan akun (`Forgot` di `Recovery.tsx`)**:
  - Susunan: `h2` (`Pulihkan akun`), field `Surel` (email, wajib), `Kode pemulihan` (text, wajib), `Kata sandi baru` (password, wajib, hint 12–160 karakter), tombol `Atur ulang kata sandi`, tombol `Kirim kode lewat surel` (hanya jika `emailReset` true), teks status (`role="status"`), tombol `Kembali masuk`.
- **Sumber data**: `GET /api/auth/mode`, `POST /api/auth/login`, `/register`, `/email`, `/reset`.
- **Kondisi kosong/loading/error**: `Loading` saat boot; error jaringan → layar `Koneksi terputus`; error validasi/API ditampilkan di `.error` (`role="alert"`).
- **Layar HP**: Mengikuti layout CSS `entry` (`apps/web/src/styles/editorial.css`, detail breakpoint **BELUM DIPASTIKAN** karena `editorial.css` belum dibaca penuh).

### 3.3 Halaman Kunci PIN (`Lock` di `features/settings/index.tsx`)
- **Susunan**: `main.locked` → `form.panel.stack`: logo `mark.svg` (42px), `h1` (`DailyHub`), input `PIN aplikasi` (`inputMode="numeric"`, `type="password"`, wajib), pesan error (`role="alert"`), tombol `Buka kunci`.
- **Aksi & validasi**: Memverifikasi hash PBKDF2-SHA256 (`security.ts`) terhadap `localStorage['ll-pin']`. Jika salah, tombol dinonaktifkan 1200ms.

---

### 3.4 Halaman Dashboard (`/` — `apps/web/src/features/dashboard/`)
- **Susunan dari atas ke bawah**:
  1. `PageTitle`: judul `Dashboard`, dropdown `Periode` (`Bulan ini`, dst. + `Kustom`; daftar lengkap `periods` di `packages/shared/src/domain/period.ts`), tombol `Atur widget` (`SlidersHorizontal`).
  2. Jika periode = `Kustom`: baris 2 `DatePicker` (`Dari` dan `Sampai`).
  3. Grid widget sortable (`SortArea` + `SortList.dashboard`): dapat diseret untuk mengubah urutan (tersimpan di `prefs.order`).
- **Daftar 13 widget (`widgets.ts`)**:
  - **Tampil bawaan (7)**:
    1. `summary` — **Ringkasan saldo** (`Metrics.tsx`): Jika akun baru (`isFresh`: 0 transaksi & semua saldo awal dompet 0), berubah menjadi card onboarding 4 langkah (`Tambah dompet`, `Catat transaksi pertama`, `Buat anggaran`, `Atur kategori`). Jika sudah ada data: link `Saldo seluruh dompet` → `/keuangan/wallet`, tombol mata `Sembunyikan/Tampilkan saldo` (`prefs.private`), nominal total besar + delta % dibanding periode sebelumnya, dan 3 baris angka (`Pemasukan`, `Pengeluaran`, `Selisih`) beserta delta %.
    2. `flow` — **Arus kas** (`Charts.tsx`): Legenda (`Pemasukan`, `Pengeluaran`), selector interval (`Harian`, `Mingguan`, `Bulanan`) jika rentang ≤ 100 hari & ≠ 1 hari. Memakai `BarChart` jika titik < 7, `AreaChart` jika ≥ 7.
    3. `categories` — **Pengeluaran per kategori** (`Donut` di `Charts.tsx`): tombol `...` (`Ellipsis`) untuk ganti tampilan persentase/nominal, `PieChart` donut dengan total kompak di tengah, dan legenda per kategori.
    4. `today` — **Agenda hari ini**: maksimal 3 item (`AgendaPreview`), link `Lihat semua` → `/kalender`.
    5. `tasks` — **Tugas prioritas**: maksimal 3 tugas belum `Done` (tidak diarsip/dihapus), diurutkan prioritas → tenggat, link `Lihat semua` → `/catatan`.
    6. `budget` — **Anggaran**: maksimal 3 anggaran bulan terpilih (`TrackPreview` dengan progress bar), link `Lihat semua` → `/keuangan/budget`.
    7. `saving` — **Target tabungan**: maksimal 3 target (`TrackPreview`), link `Lihat semua` → `/keuangan/goal`.
  - **Tersembunyi bawaan (6, `defaultHidden`)**:
    8. `trend` — **Tren 12 bulan**: `BarChart` pemasukan & pengeluaran 12 bulan terakhir.
    9. `heat` — **Aktivitas pengeluaran** (`Heatmap.tsx`): grid 20 minggu (140 hari), klik/fokus/hover kotak menampilkan nominal harian.
    10. `largest` — **5 pengeluaran terbesar**: daftar 5 tx pengeluaran terbesar (klik → modal ubah tx).
    11. `next` — **Agenda 7 hari**: maksimal 3 agenda setelah hari ini.
    12. `bills` — **Tagihan**: maksimal 3 hutang/piutang yang belum lunas (jatuh tempo terawal).
    13. `insight` — **Wawasan**: 3 kalimat perbandingan % naik/turun per kategori dibanding periode sebelumnya.
- **Penggabungan kondisi kosong pintar**:
  - Jika transaksi & kategori kosong dan `flow`+`categories` aktif → digabung jadi 1 panel penuh `Arus kas & kategori` + tombol `Catat transaksi pertama`.
  - Jika agenda hari ini & tugas kosong dan `today`+`tasks` aktif → digabung jadi 1 panel penuh `Agenda & tugas hari ini` (2 kolom) + tombol `Tambah kegiatan` & `Tambah tugas`.
  - Jika semua widget disembunyikan → `Empty` + aksi `Atur widget`.
- **Sumber data**: `useLedger()` (Dexie `rows` & `prefs`), dihitung di klien lewat fungsi `within`, `breakdown`, `schedule`, `goal`, `budget`, `balances`, `totals`.
- **Layar HP**: `.page-title` jadi bertumpuk, `.page-title .btn` lebih ringkas (min-height 40px di ≤ 495px), `.legend` 0.78rem.

---

### 3.5 Halaman Keuangan (`/keuangan/:part?` — `apps/web/src/features/finance/`)
- **Header & Subnav**:
  - `PageTitle`: `Keuangan`, detail `Total saldo · Rp ...`, tombol `Tambah <jenis>` (mengikuti subnav aktif).
  - Subnav 6 link: `Transaksi` (`/keuangan/tx`), `Dompet` (`/keuangan/wallet`), `Kategori` (`/keuangan/category`), `Anggaran` (`/keuangan/budget`), `Target Tabungan` (`/keuangan/goal`), `Hutang & Piutang` (`/keuangan/debt`).
- **Tab `Transaksi` (`Transactions`)**:
  - Panel `Transaksi (N)` dengan tombol `History` (Undo/Redo) di header.
  - Tabs jenis (sinkron query `?jenis=`): `Semua`, `Pengeluaran`, `Pemasukan`, `Transfer`.
  - Toolbar: input `Cari transaksi`, tombol `Filter` (buka/tutup panel filter), dropdown `Urutkan` (`Terbaru`, `Terlama`, `Terbesar`, `Terkecil`).
  - Panel filter lanjutan: `Mulai` (date), `Sampai` (date), `Minimum` (`MoneyInput`), `Maksimum` (`MoneyInput`), `Tag` (`Combo` bebas), `Kategori` (`Combo`), `Dompet` (`Combo`), tombol `Atur ulang`.
  - Ringkasan angka (`.tx-stats`, `aria-live="polite"`): `Total keluar`, `Total masuk`, `Total transfer`.
  - Daftar virtual (`@tanstack/react-virtual`, 250 item/halaman) berisi `TxLine` (ikon arah/warna, nama, info dompet/transfer `A → B`, waktu, frekuensi jika berulang, nominal `−`/`+`).
  - Paginasi jika > 250 transaksi: `Sebelumnya`, `X / Y`, `Berikutnya`.
  - Kondisi kosong: `Tidak ada transaksi yang cocok.` + `Atur ulang filter` atau `Belum ada transaksi.` + `Catat transaksi pertama`.
- **Tab `Dompet`, `Kategori`, `Anggaran`, `Target Tabungan`, `Hutang & Piutang`**:
  - Panel dengan `History` (khusus `Anggaran` ada tambahan `input[type="month"]` `Bulan anggaran`).
  - Daftar dapat diurutkan ulang (`Ordered` / `dnd-kit`).
  - `Dompet`: ikon, nama, jenis, saldo saat ini (s/d hari ini).
  - `Kategori`: ikon + warna, nama, `Diarsipkan` atau nama kategori induk.
  - `Anggaran`, `Target Tabungan`, `Hutang & Piutang`: komponen `Track` (nama, %, progress bar, terpakai/terkumpul dari target, warning `Hampir habis`/`Batas tercapai` atau `Tercapai` / estimasi / jenis & jatuh tempo).
- **Layar HP**: toolbar wrap, `.scroll-list .badge-icon` disembunyikan di ≤ 495px, tombol toolbar padding lebih ringkas.

#### Modal `FinanceForm` (`features/finance/Form.tsx`)
Semua memakai `Modal` (`wide` khusus `tx`) + `FormEnd` (tombol Hapus ikon merah jika edit, Batal, Simpan — dinonaktifkan jika form invalid/sedang menyimpan).

1. **Transaksi (`tx`)**:
   - Tabs tipe: `Pengeluaran`, `Pemasukan`, `Transfer`.
   - Field utama: `Nominal (Rp)` (`Money`, wajib, > 0, maks 90T, 2 desimal), `Judul transaksi` (text, opsional — default mengikuti kategori/tipe, max 200), `Kategori` (`Combo`, untuk Pengeluaran/Pemasukan) atau `Dompet tujuan` (`Combo`, untuk Transfer), `Dompet` (`Combo`, wajib), `Tanggal` (`DatePicker`, wajib).
   - Pesan bantuan: jika Transfer dan dompet < 2: `Tambahkan dompet kedua lewat menu Dompet sebelum transfer.` Validasi Transfer: `Pilih dompet tujuan yang berbeda.`
   - Bagian lipat `Extras` (`TxDetails.tsx`):
     - `Jam transaksi` (`TimePicker`, wajib)
     - `Subkategori` (`Combo`, kecuali Transfer)
     - `Tag transaksi` (`Suggest`, multi koma)
     - `Pengulangan` (`Select`: `Tidak`, `Harian`, `Mingguan`, `Bulanan`, `Tahunan`; jika ≠ `Tidak` muncul `Setiap (interval)` number ≥ 1 & `Hingga` date)
     - `Lampiran struk` (`file` JPEG/PNG/WebP ≤ 5 MB, pratinjau + tombol hapus)
     - `Catatan transaksi` (`AutoArea`)
     - `Tautan terkait` (`Related` ke kegiatan/transaksi lain)
   - Catatan otomatis: jika belum ada dompet/kategori, form membuat `Tunai` / `Umum` bawaan (`defaultAccounts.ts`).
2. **Dompet (`wallet`)**:
   - Field: `Nama` (wajib, max 200), `Jenis dompet` (`Tunai`, `Bank`, `E-wallet`, `Kartu kredit`, `Tabungan`).
   - `Extras` → `Saldo awal`: `MoneyInput` boleh negatif.
3. **Kategori (`category`)**:
   - Field: `Nama` (wajib), `Kategori induk` (`Combo`: `Kategori utama` atau kategori induk lain).
   - `Extras` → `Warna dan ikon`: `Warna` (`color`), `Arsipkan` (checkbox), pemilih 16 ikon Lucide (`Utensils`, `ShoppingBag`, `Car`, `House`, `HeartPulse`, `Film`, `Wallet`, `Coffee`, `Briefcase`, `GraduationCap`, `Gift`, `Plane`, `PiggyBank`, `Receipt`, `Shirt`, `Plus`).
4. **Anggaran (`budget`)**:
   - Field: `Nominal (Rp)` (wajib), `Kategori` (`Combo`), `Bulan` (`month`, wajib). Validasi tidak boleh ganda untuk kategori + bulan yang sama.
5. **Target Tabungan (`goal`)**:
   - Field: `Nama` (wajib), `Nominal (Rp)` (wajib).
   - `Extras` → `Setoran`: riwayat setoran (bisa hapus per item), `Pembayaran baru (Rp)`, `Tanggal pembayaran`, `Keterangan`.
6. **Hutang & Piutang (`debt`)**:
   - Field: `Nama` (wajib), `Nominal (Rp)` (wajib), `Jenis` (`Hutang`, `Piutang`), `Jatuh tempo` (`DatePicker`, wajib).
   - `Extras` → `Cicilan`: riwayat cicilan + tambah pembayaran baru. Validasi total cicilan ≤ nominal.

---

### 3.6 Halaman Kalender (`/kalender` — `apps/web/src/features/calendar/`)
- **Susunan dari atas ke bawah**:
  1. `PageTitle`: `Kalender`, detail `Zona lokal · <timezone>`, tombol `Blok tugas` (`aria-pressed`).
  2. Panel `.calendar.stack`:
     - Baris kontrol: tombol `Hari ini`, `<` (`Sebelumnya`), `>` (`Berikutnya`), judul rentang bulan/tanggal, Tabs tampilan: `Bulan`, `Minggu`, `Hari`, `Agenda`, `Linimasa`.
     - Panel opsional `Blok tugas` (muncul saat aktif): daftar chip tugas aktif yang bisa diseret ke grid atau diklik untuk dijadwalkan.
     - Area tampilan aktif:
       - **`Bulan`**: grid 7 kolom (Sen–Min). Klik sel/tanggal → buat kegiatan. Maks 3 chip per sel + tombol `+N lagi` (pindah ke tampilan `Hari`). Menerima drop tugas.
       - **`Minggu` & `Hari`** (`Grid.tsx`): grid jam 00:00–23:00 (scroll awal ke 07:00), header hari menampilkan chip `allDay`. Mendukung drag buat blok baru, drag pindah, drag tepi bawah resize, drop tugas, serta keyboard `Alt+Panah` (geser) dan `Alt+Shift+Panah` (resize), `Enter`/`Spasi` simpan, `Esc` batal.
       - **`Agenda`**: daftar 30 hari (`AgendaLine`). Kosong: `Tidak ada agenda 30 hari ke depan.` + `Tambah kegiatan`.
       - **`Linimasa`** (`Timeline.tsx`): baris per jam 00:00–23:00 (scroll awal ke 07:00), klik jam buat kegiatan, mendukung drop tugas.
     - Footer panel: tombol `History`, dropdown `Presisi waktu` (`5 menit`, `15 menit`, hanya di `Minggu`/`Hari`), dan teks pintasan `N · Baru  T · Hari ini  1–5 · Tampilan`.
- **Sumber data**: `schedule(data, from, to)` — menampilkan kegiatan (`event`), transaksi berulang/jatuh tempo (`tx`), dan jatuh tempo hutang/piutang (`debt`).
- **Layar HP**: `.calendar .tabs` lebar penuh, ukuran font tab 0.78rem di ≤ 495px, `.agenda-line .pill` disembunyikan.

#### Modal `EventForm` (`features/calendar/Form.tsx`)
- `Modal` wide, judul `Tambah kegiatan` / `Ubah kegiatan`.
- Jika mengubah kegiatan berulang: `Terapkan pada` (`Select` 3 opsi `scopes`: kejadian ini saja / ini dan selanjutnya / semua — label eksak ada di `packages/shared/src/domain/calendar.ts`).
- Field utama: `Judul kegiatan` (wajib), `Mulai` (`DatePicker`, wajib), `Jam mulai` (`TimePicker`, jika tidak seluruh hari), `Selesai` / `Selesai (eksklusif)` (`DatePicker`, wajib), `Jam selesai` (`TimePicker`), checkbox `Seluruh hari`.
- Peringatan bentrok (`role="status"`): `Jadwal bentrok dengan ... Anda tetap bisa menyimpan.`
- `Extras`:
  - `Zona waktu` (`Combo` semua zona IANA)
  - `Lokasi dan peserta` (`Lokasi`, `Peserta`)
  - `Kategori dan warna` (`Kategori` bebas, `Warna`)
  - `Pengulangan` (jika bukan edit satu kejadian saja): `Berulang`, `Interval`, `Hingga`, `Kecuali (YYYY-MM-DD, …)`, checkbox hari `Min`–`Sab` jika Mingguan
  - `Tautan kegiatan` (`Tautan` URL http/https + link `Buka tautan`)
  - `Pengingat` (checkbox: `Tepat waktu`, `5 mnt`, `10 mnt`, `30 mnt`, `1 jam`, `1 hari`)
  - `Deskripsi kegiatan` (`AutoArea`)
  - `Daftar periksa` (`Checklist` dengan drag urutkan + undo sementara)

---

### 3.7 Halaman Catatan & Tugas (`/catatan` — `apps/web/src/features/notes/`)
- **Susunan dari atas ke bawah**:
  1. `PageTitle`: `Catatan & Tugas`, detail `X tugas terbuka · Y catatan`, tombol `Fokus` (`Timer`).
  2. Toolbar: input search `Cari isi, judul, tag…`, `Folder` (`Combo` compact), `Bagian` (`Select`: `Aktif`, `Disematkan`, `Arsip`, `Sampah`), `History`.
  3. Jika folder > 1: `<details> Atur urutan folder` (drag-and-drop urutan `folderOrder`).
  4. Jika `Bagian === 'Sampah'`: panel `Sampah · disimpan 30 hari` dengan tombol `Pulihkan` per item. Kosong: `Sampah kosong.`
  5. Jika bukan Sampah:
     - Header `Tugas` + Tabs: `Daftar`, `Kanban`, `Eisenhower`.
       - `Daftar`: list `TaskLine` (sortable) dengan checkbox selesai, judul + info (`folder · status · menit fokus / estimasi · #tag`), tombol `Jadwalkan`, tombol `Fokus`, badge prioritas, tenggat (`Hari ini` atau tanggal; merah jika lewat).
       - `Kanban`: 3 kolom sortable (`Belum mulai`, `Dikerjakan`, `Selesai`). Kartu (`Card`) berisi judul, prioritas, tenggat, estimasi, tag, tombol `Jadwalkan`.
       - `Eisenhower`: matriks 2×2 (4 kuadran) untuk tugas yang belum `Done`: `Kerjakan · penting & mendesak`, `Jadwalkan · penting`, `Delegasikan · mendesak`, `Tunda / abaikan`.
     - Header `Catatan` + grid kartu catatan (`.note-grid`, sortable): tombol `Pin` di sudut kartu, judul (dengan ikon Pin jika disematkan), cuplikan teks polos maks 180 karakter, metadata (`folder · tanggal #tag`).
- **Layar HP**: `.task-line .icon` lebar 28px, `.task-line small` tertentu & ikon `Flag` di `.priority` disembunyikan pada ≤ 495px.

#### Modal `TaskForm` (`features/notes/task.tsx`)
- `Modal` wide, judul `Tambah/Ubah tugas`.
- Field utama: `Judul tugas` (wajib), `Status` (`Belum mulai`, `Dikerjakan`, `Selesai`), `Prioritas` (`Tinggi`, `Sedang`, `Rendah`), `Tenggat` (`DatePicker`), `Estimasi (menit)` (number ≥ 0, default 30).
- `Extras`: `Folder tugas`, `Label tugas` (multi koma), `Tautan terkait` (`Related`), `Rincian tugas` (`AutoArea`), `Subtugas` (`Checklist`), `Kuadran Eisenhower` (`Otomatis`, `Kerjakan`, `Jadwalkan`, `Delegasikan`, `Pertimbangkan kembali`), `Sematan dan arsip` (checkbox `Sematkan`, `Arsip`, info waktu fokus saat edit).

#### Modal `Editor` Catatan (`features/notes/Editor.tsx`)
- `Modal` wide, judul `Catatan baru` / `Catatan`, **simpan otomatis** (debounce 550ms + flush saat `visibilitychange` tersembunyi & sebelum tutup).
- Field `Judul catatan` (max 200; jika kosong disimpan sebagai `Tanpa judul`).
- Saat catatan baru: tombol 4 templat (`Rapat`, `Rencana mingguan`, `Jurnal harian`, `Daftar belanja`).
- Toolbar TipTap: `Judul` (H2), `Tebal`, `Miring`, `Daftar`, `Nomor`, `Checklist`, `Kutipan`, `Kode`, `Tabel` (3×3), `Tautan` (prompt URL), `Urungkan`, `Ulangi`.
- Area `EditorContent` + komponen `CheckOrder` (muncul jika ada `taskList` dengan ≥ 2 butir untuk mengurutkan ulang butir via drag-and-drop).
- `Extras`: `Folder catatan`, `Tag catatan`, `Sematan dan arsip`.
- Footer: tombol `Hapus` (saat edit), status (`Tersimpan otomatis` / `Menyimpan…` / `Gagal tersimpan...`), tombol `Selesai`.

#### Modal `Focus` Timer (`features/notes/Focus.tsx`)
- Menampilkan timer countdown besar (`MM:SS`), tersimpan di `localStorage['ll-running']` sehingga tetap berjalan walau modal ditutup dan sinkron antar tab lewat event `storage`.
- Sebelum mulai: `Combo` pilih `Tugas` (aktif & belum selesai), input `Durasi (menit)` (1–180, default 25), tombol `Mulai fokus`.
- Saat berjalan/dijeda: nama tugas, tombol `Jeda`/`Lanjutkan`, `Buang` (konfirmasi), `Akhiri & catat` (`POST /api/focus`).

---

### 3.8 Halaman Pengaturan (`/pengaturan` — `apps/web/src/features/settings/`)
- **Susunan**: `PageTitle` (`Pengaturan`, detail `Akun, tampilan dan cadangan`, tombol `Panduan singkat` → modal `tour`), lalu grid 5 panel (`.settings`, 1 kolom di HP):
  1. **Profil & tampilan**: form ubah `Nama` (max 60) + `Simpan`, komponen `Theme` (Tabs `Terang`, `Gelap`, `Ikuti sistem`), `Select` `Kepadatan` (`Nyaman`, `Ringkas`).
  2. **Akun & keamanan** (`Account.tsx`): info `email · zone`, `<details> Ganti kata sandi` (`Kata sandi sekarang`, `Kata sandi baru`, tombol `Simpan dan akhiri semua sesi`), `<details> Kode pemulihan` (`Codes` dari `Recovery.tsx`: input `Konfirmasi kata sandi`, `Buat kode baru`, daftar 10 kode sekali pakai + tombol `Salin kode`, `Unduh kode` (`dailyhub-pemulihan.txt`), `Sudah disimpan`), `<details> Riwayat perubahan` (`GET /api/audit`, maks 100 entri), tombol `Keluar dari akun`.
  3. **Pengingat**: checkbox `Notifikasi browser` (meminta izin browser), keterangan `Memeriksa pengingat aktif saat aplikasi dibuka.`
  4. **Kunci aplikasi**: form PIN (`PIN lama` jika sudah aktif, `PIN baru (4–12 angka)` pattern `[0-9]{4,12}`, tombol `Simpan PIN`). Kosongkan PIN baru untuk menonaktifkan.
  5. **Data & cadangan**: tombol `Impor / Ekspor & cadangan` (modal `data`), tombol `Hapus data demo` (jika ada data demo) atau `Muat data demo`.

#### Modal `Exchange` — Impor & Ekspor (`features/finance/Exchange.tsx`)
- `Modal` wide, judul `Impor & ekspor`.
- Input `Kata sandi cadangan JSON (opsional)` (min 8 karakter jika diisi, enkripsi `LL-AES-1` PBKDF2 + AES-GCM).
- 3 tombol ekspor: `Ekspor JSON` (`DailyHub-YYYY-MM-DD.json`), `Ekspor CSV` (`Transaksi.csv`), `Ekspor ICS` (`Agenda.ics`).
- Tombol pilih berkas (`accept=".json,.csv,.ics"`, maks 100 MB).
- Saat berkas valid: bagian `Pratinjau impor` (ringkasan jumlah per jenis + tabel maks 8 baris `Jenis`, `Nama`, `Waktu`, `Nominal`).
- Untuk JSON (`pack.prefs` ada): checkbox `Pulihkan penuh dan ganti seluruh data akun` (dengan konfirmasi ulang).
- Tombol submit: `Pulihkan cadangan` / `Konfirmasi impor`.

#### Modal `Intro` — Panduan awal (`tour`)
- Muncul otomatis saat `prefs.welcome === true && navigator.onLine`.
- Teks panduan singkat `Tambah` & `Ctrl/Cmd + K`, tombol `Muat data demo` (jika seluruh data kosong), tombol `Mulai kosong`.

#### Drawer `Customize` — Atur widget (`custom`)
- Daftar 13 widget dengan checkbox tampil/sembunyi + tombol ikon naik/turun (`ChevronUp`/`ChevronDown`) + tombol `Kembalikan bawaan`.

#### Drawer `Alerts` — Pengingat (`alerts`)
- Daftar peringatan anggaran bulan ini (`Hampir habis`/`Batas tercapai`) dan agenda 7 hari ke depan yang memiliki `alerts`.
- Kosong: `Tidak ada pengingat 7 hari ke depan.`
- Link `Atur notifikasi browser` → `/pengaturan`.

---

### 3.9 Halaman Quick Utilities (`/utilities/:tool?` — `apps/web/src/features/utilities/`)
> **Status**: Terimplementasi di `apps/web/src/features/utilities/` (Tahap 2). Seluruh pemrosesan berkas dan alat bantu berjalan 100% di browser tanpa unggah ke server.

- **Prinsip utama**: Semua alat bantu diproses langsung di browser (tanpa mengunggah file ke server).
- **Halaman Daftar Quick Utilities** (`design/screen/quick/daftar/`):
  - Header: judul `Quick Utilities`, subteks `14 alat bantu cepat untuk PDF, gambar, teks, dan utilitas harian`, dan input pencarian `Cari alat bantu...`.
  - Kartu alat dikelompokkan dalam 4 kategori:
    1. **PDF (5 alat)**:
       - `Gabung` — satukan beberapa file PDF (halaman penuh `design/screen/quick/gabung-pdf/`: area seret & lepas / tombol `Pilih file PDF`, batas maks. 25 MB/file, daftar file dapat diurutkan ulang via drag-and-drop & hapus per item, ringkasan jumlah file/halaman/ukuran, tombol `Gabungkan`).
       - `Pisah` — ambil/pisah halaman PDF.
       - `Kompres` — perkecil ukuran berkas PDF.
       - `Gambar ke PDF` — ubah foto/gambar menjadi PDF.
       - `PDF ke Gambar` — ekspor halaman PDF ke PNG/JPG.
    2. **Gambar (3 alat)**:
       - `Kompres` — kurangi ukuran gambar JPG/PNG/WebP (halaman penuh `design/screen/quick/kompres-gambar/`: info file aktif + tombol `Ganti gambar`, slider `Kualitas kompresi` + preset `Rendah (50%)`, `Seimbang (75%)`, `Tinggi (90%)`, kartu perbandingan `Ukuran sebelum` vs `Ukuran sesudah` + badge `Hemat X%`, tombol `Unduh hasil`).
       - `Resize/Crop` — ubah dimensi dan potong gambar.
       - `Ubah format` — konversi antar format PNG, JPG, WebP.
    3. **Teks (3 alat)**:
       - `Snippet`, `Penghitung kata`, dan `Ubah huruf` (halaman penuh `design/screen/quick/snippet-teks/`):
         - Kolom kiri **Snippet Tersimpan**: tombol `+ Baru` (membuka modal `Tambah snippet`: `Nama snippet`, `Kategori`, `Isi teks`, `Batal`, `Simpan`) dan daftar template dengan tombol `Salin` satu klik.
         - Kolom kanan **Penghitung Kata & Ubah Huruf**: textarea teks, tombol `Salin teks`, 4 metrik (`Kata`, `Karakter`, `Kalimat`, `Paragraf`), dan tombol ubah format (`HURUF BESAR`, `huruf kecil`, `Huruf Judul`, `Huruf kalimat`).
    4. **Lainnya (3 alat)**:
       - `QR Code` (modal `design/screen/pop up/qr-code/`): input `Teks atau tautan`, pratinjau PNG `512 × 512 px`, tombol `Tutup` & `Unduh`.
       - `Color Picker` (modal `design/screen/pop up/color-picker/`): pratinjau warna aktif, `Palet cepat` + pemilih warna kustom, input `HEX` dan `RGB` masing-masing dengan tombol `Salin`, tombol `Selesai`.
       - `Password Generator` (tersedia sebagai halaman penuh `design/screen/quick/password-generator/` maupun modal `design/screen/pop up/password-generator/`): tampilan kata sandi acak + tombol regenerasi & `Salin`, badge kekuatan & jumlah karakter, slider `Panjang kata sandi`, checkbox `Huruf besar (A–Z)`, `Huruf kecil (a–z)`, `Angka (0–9)`, `Simbol (!@#$%)`, serta opsi `Hindari karakter mirip (0, O, 1, l, I)` di tampilan halaman penuh.

---

## 4. Fitur Global & Pintasan Keyboard

| Fitur | Lokasi / Pemicu | Mekanisme & Sumber |
| --- | --- | --- |
| Pencarian & perintah | Topbar atau `Ctrl/Cmd + K` | Modal `Quick search` (`Dialogs.tsx`). Cari semua entri (kecuali yang di sampah) maks 30 hasil + perintah `Tambah Transaksi/Kegiatan/Tugas/Catatan`, `Dashboard`, `Pengaturan`, `Impor / Ekspor`. Navigasi ↑/↓ & `Enter`. |
| Tombol Tambah cepat | Topbar `Tambah` | Modal `Quick` berisi 4 tombol: `Tambah Transaksi`, `Tambah Kegiatan`, `Tambah Tugas`, `Tambah Catatan`. |
| Notifikasi / Pengingat | Topbar ikon `Bell` + browser `Notification` | Drawer `Alerts` (7 hari + anggaran). Jika `prefs.notify` aktif, `runtime.ts` mengecek setiap 20 detik (memakai `sw.showNotification` atau `new Notification`). Saat aplikasi terkunci PIN, isi notifikasi disamarkan. |
| Mode gelap / tema | Topbar ikon cepat, `AccountMenu`, `Pengaturan` | `terang`, `gelap`, `sistem`. Skrip sinkron `/theme.js` membaca `localStorage['ll-display-theme']`, memasang class `.dark`, `data-theme`, `color-scheme`, ganti favicon `/mark-dark.svg` / `/mark.svg`, dan transisi `startViewTransition`. |
| Atur widget | Dashboard `Atur widget` | Drawer `custom` + drag-and-drop di grid Dashboard (`prefs.hidden`, `prefs.order`). |
| Sembunyikan saldo | Dashboard ikon mata (`Metrics.tsx`) | Toggle `prefs.private`; mengganti angka saldo/pemasukan/pengeluaran/selisih menjadi `Rp •••••••` dan menyembunyikan delta %. |
| Undo / Redo | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z`, tombol `Urungkan` di toast, komponen `History` | Riwayat in-memory di `store.ts` (maks 40 langkah), mendukung perubahan baris & urutan `order`/`folderOrder`. Dikosongkan jika terdeteksi data sudah berubah atau saat `restore` penuh. |
| Toast | Otomatis di bawah layar / dalam dialog | `Toast` di `kit.tsx` (hilang otomatis 4 detik, tombol `Urungkan` jika `reversible`). |
| Pintasan Kalender | Hanya saat di `/kalender` & tidak di input/modal | `N` (kegiatan baru), `T` (hari ini), `←`/`→` (pindah periode), `1`–`5` (ganti tampilan), `Alt+Panah` (geser blok), `Alt+Shift+Panah` (resize blok). |
| Posting transaksi berulang | Otomatis saat login (`hydrate`) & tiap 60 detik (`runtime.ts`) | `POST /api/finance/posting` saat login; `dueRows()` di klien tiap 60 detik jika daring. |
| Kunci tampilan PIN | Topbar `LockKeyhole` (jika PIN disetel) | Set `useUI.locked = true`. PIN hanya mengunci tampilan, **tidak** mengenkripsi IndexedDB. |

---

## 5. Skema Database, Endpoint API, dan Alur Penting

### 5.1 Skema Database (`apps/api/prisma/schema.prisma` & `sqlite.prisma`)
Skema PostgreSQL dan SQLite identik:
- **`User`**: `id` (PK), `email` (unique), `hash` (Argon2id), `zone`, `slot` (unique nullable; `'owner'` pada mode `personal`), `prefs` (JSON string), `revision` (Int, default 0 — optimistic concurrency control), `created`.
- **`Session`**: `id` (PK), `owner` (FK → `User`, cascade), `access` (SHA-256 unique), `refresh` (SHA-256 unique), `expires`, `deadline`, `revoked` (nullable). Index `[owner]`.
- **`Entry`**: PK komposit `[owner, id]`, `kind` (`wallet\|category\|tx\|budget\|goal\|debt\|event\|task\|note`), `payload` (JSON string berisi `{ tz, timed, row }`, nominal disimpan ×100 sebagai sen integer, waktu disimpan UTC ISO), `search` (teks indeks huruf kecil), `updated`, `deleted` (nullable soft delete 30 hari). Index `[owner, kind, deleted, id]`.
- **`Audit`**: `id` (PK), `owner` (FK), `at`, `action`, `count`. Index `[owner, at]`.
- **`Recovery`**: `digest` (PK, SHA-256), `owner` (FK), `kind` (`'code' \| 'email'`), `expires` (nullable). Index `[owner, kind]`.
- Tabel `"Migration"` dicek oleh `GET /ready`.

### 5.2 Endpoint API (`apps/api/src/routes/auth.ts`, `ledger.ts`, `server.ts`)
Semua endpoint selain `GET/OPTIONS/HEAD` mewajibkan header `X-DailyHub: 1` (CSRF). Origin divalidasi terhadap `env.ORIGIN`. Rate limit global 240/menit; endpoint auth sensitif 8/menit. Cookie sesi: `ll_at` (access, 600s) & `ll_rt` (refresh, 604800s), `HttpOnly`, `SameSite=Strict`, `Path=/api`, `Secure` di produksi.

**Infrastruktur**: `GET /health`, `GET /ready`, `GET /docs` (Swagger, non-produksi saja).

**Autentikasi (`routes/auth.ts`)**:
| Method & Path | Fungsi |
| --- | --- |
| `GET /api/auth/mode` | Info `mode`, `registration`, `requiresCode`, `emailReset` |
| `POST /api/auth/resume` | Cek `ll_at` atau rotasi `ll_rt`, kembalikan `user \| null` |
| `GET /api/auth/me` | Info user aktif dari `ll_at` |
| `POST /api/auth/register` | Daftar akun baru + mulai sesi |
| `POST /api/auth/login` | Login Argon2id (limit 5 percobaan/15 menit per email) |
| `POST /api/auth/refresh` | Rotasi cookie access & refresh |
| `POST /api/auth/logout` | Cabut refresh token & hapus cookie |
| `POST /api/auth/password` | Ganti kata sandi, cabut semua sesi & token email |
| `POST /api/auth/codes` | Terbitkan 10 kode pemulihan baru (konfirmasi sandi) |
| `POST /api/auth/email` | Kirim token pemulihan via SMTPS (khusus `multi-user` + SMTP) |
| `POST /api/auth/reset` | Reset sandi dengan kode pemulihan / token email |

**Ledger (`routes/ledger.ts`)**:
| Method & Path | Fungsi |
| --- | --- |
| `GET /api/snapshot` | Ambil `revision`, `prefs`, dan seluruh `rows` aktif + sampah 30 hari |
| `POST /api/changes` | Commit delta (`rows`, `remove`, `prefs`, `replace`) dengan cek `revision` & integritas relasi |
| `GET /api/entries` | Query berhalaman (`kind`, `q`, `cursor`, `limit`, `trash`) |
| `POST /api/entries/:id/restore` | Pulihkan entri dari sampah |
| `GET /api/audit` | 100 log aktivitas terbaru |
| `POST /api/finance/posting` | Posting otomatis transaksi berulang yang jatuh tempo |
| `GET /api/finance?month=YYYY-MM` | Laporan keuangan server (totals, wallets, budgets, progress) |
| `GET /api/calendar?from=...&to=...` | Slot kalender terhitung di server (maks 366 hari) |
| `GET /api/organize` | Daftar unik `folders` dan `tags` |
| `POST /api/focus` | Tambah durasi detik fokus ke sebuah tugas (`1..10800` detik) |
| `GET /api/export?format=json\|csv\|ics` | Ekspor data dari server |
| `POST /api/import/preview` | Validasi & pratinjau berkas impor di server |

### 5.3 Alur Penting
1. **Login & Bootstrap (`Gate.tsx` → `Auth`)**: `POST /api/auth/resume` → jika null, ambil `GET /api/auth/mode` dan tampilkan `Login`. Setelah login/register, `location.reload()` → `hydrate()` memanggil `POST /api/finance/posting`, `GET /api/snapshot`, menyimpan ke Dexie `DailyHub-v2-<userId>`, dan menyimpan `viewer` di `localStorage['ll-viewer']`.
2. **Transaksi (`FinanceForm` → `store.commit` → `POST /api/changes`)**: Validasi Zod di klien → sanitasi & antrean serial (`client.ts`) → `POST /api/changes` membawa `revision` → server mengecek relasi (`checkLinks`), menyimpan nominal dalam sen (`×100`), menaikkan `revision`, dan menambah baris `Audit` → Dexie diperbarui.
3. **Transfer**: Jenis transaksi `tx` dengan `type: 'Transfer'`, `category: ''`, `wallet` (sumber), dan `to` (tujuan ≠ sumber). Validasi dilakukan baik di klien (`FinanceForm`) maupun skema Zod (`schema.ts`) & `checkLinks` (`relations.ts`).
4. **Perhitungan Saldo (`packages/shared/src/domain/finance.ts`)**: Semua kalkulasi memakai integer sen (`cents(x) = Math.round(x * 100)`). Untuk setiap dompet: mulai dari `opening`; untuk setiap `tx`, dompet sumber ditambah `amount` jika `Pemasukan` dan dikurangi `amount` jika `Pengeluaran` atau `Transfer`; jika `Transfer`, dompet `to` ditambah `amount`. `totals` (pemasukan/pengeluaran/selisih) **tidak** memasukkan `Transfer`.

---

## 6. Tampilan Saat Ini (Tema, Warna, Font, Efek Blur, & Animasi)

- **File tema & urutan import (`apps/web/src/style.css`)**: Tailwind CSS v4 → `tokens.css` → `base.css` → `nav.css` → `content.css` → `fields.css` → `desktop.css` → `mobile.css` → `editorial.css` → `interaction.css` → `sort.css` → `controls.css` → `motion.css`. Ditambah CSS fitur: `dashboard.css`, `figures.css`, `calendar.css`, `notes.css`.
- **Palet warna (`apps/web/src/styles/tokens.css`)**:
  - **Terang**: latar `--bg-app: #f7f8fc` (gradien ke `#eef1fa` + radial `#dcdff7`), permukaan `--bg-surface: #ffffff`, subtle `#eff1f8`, border `#e6e8f0` / `#cbd0e0`, teks `#0f1322` / `#626977` / `#525866`, brand `#2338a6` (hover `#1b2c85`, soft `#dcdff7`), tombol primer `#0f1322`, pemasukan `#0f764a`, pengeluaran/danger `#c0262d`, transfer `#2557a7`, warning `#9a5b00`.
  - **Gelap (`.dark`)**: latar `--bg-app: #050508` (gradien ke `#0b1026`), permukaan `#0b1026`, raised `#141b3a`, border `#1f294d` / `#324070`, teks `#ffffff` / `#a3acce` / `#94a0c7`, brand `#6b7fd7` (hover `#8395e3`), tombol primer `#ffffff`, pemasukan `#34d399`, pengeluaran/danger `#fb7185`, transfer `#7dd3fc`, warning `#fbbf24`.
  - **Catatan penting**: `motion.css` meng-override `.btn.primary` ke `background: var(--accent)` (yaitu `--brand`), bukan `--btn-primary-bg`.
  - **Kepadatan**: `:root[data-density='ringkas']` mengecilkan `--gap` ke `12px`, padding `.panel` `14px`, `.line` `8px`, `.stack` `12px`.
- **Font (`tokens.css` & `main.tsx`)**:
  - `--ui`: `'Hanken Grotesk Variable', system-ui, -apple-system, 'Segoe UI', sans-serif` (dasar 15px, line-height 1.5).
  - `--display`: `'Fraunces Variable', Georgia, serif`.
  - `--mono`: `'JetBrains Mono Variable', monospace` (dipakai untuk input tanggal/jam, angka sumbu grafik, kode pemulihan).
- **Radius & Bayangan**: card `16px`, input `10px`, pill `9999px`, sm `6px`. Shadow dialog `--shadow-dialog`, overlay `--overlay`.
- **Efek Blur (Glassmorphism)**:
  - `apps/web/src/styles/nav.css`: `.side`, `.top`, `.account-menu` memakai `background: var(--surface-glass)` + `backdrop-filter: blur(14px)` di dalam `@supports (backdrop-filter: blur(14px))`.
  - `apps/web/src/styles/fields.css`: `dialog` memakai `background: var(--surface-glass)` + `backdrop-filter: blur(14px)`.
  - Saat `prefers-reduced-transparency: reduce` atau `prefers-contrast: more`, `--surface-glass` otomatis kembali solid (`--surface-solid-fallback`).
- **Animasi (`motion.css`, `interaction.css`, `fields.css`)**:
  - `--curve: cubic-bezier(0.2, 0.75, 0.3, 1)`, `--ease: 160ms`, `--fade: 150ms`.
  - Keyframes: `enter-drawer`, `leave-drawer`, `shrink`, `fill-track`, `shade-in`, `shade-out`, `reveal`, `lift`, `pulse`, `appear`.
  - Transisi tema memakai `document.startViewTransition` (fallback class `.theme-changing` 180ms).
  - Semua animasi/transisi dinonaktifkan saat `prefers-reduced-motion: reduce`.
- **Komponen bersama (`apps/web/src/components/ui/`)**: `Button`, `IconButton`, `Input`, `LocalPicker`, `DatePicker`, `TimePicker`, `TextArea`, `Select`, `Check`, `Tabs`, `Toast`, `Modal`, `Drawer`, `FormEnd`, `History`, `Empty`, `Checklist`, `Table`, `Panel`, `PageTitle`, `Loading`, `Progress`, `Combo`, `Related`, `Suggest`, `Extras`, `AutoArea`, `Money`, `MoneyInput`, `SortArea`/`SortList`/`Ordered`, `AccountMenu`, `Theme`, `Dialogs`.

---

## 7. Tempat Nama "DailyHub" Muncul

### 7.1 Teks yang Dilihat Pengguna (aman diubah untuk rebranding UI)
- `apps/web/index.html:13` — `<title>DailyHub</title>`
- `apps/web/public/manifest.webmanifest:2-3` — `"name": "DailyHub"`, `"short_name": "DailyHub"`
- `apps/web/src/App.tsx:56` — Brand di Sidebar (`<span>DailyHub</span>`)
- `apps/web/src/App.tsx:87` — Brand di Topbar HP (`DailyHub`)
- `apps/web/src/App.tsx:148` — `document.title = ... + ' · DailyHub'`
- `apps/web/src/Gate.tsx:105` — Brand di halaman Login/Register (`DailyHub`)
- `apps/web/src/Gate.tsx:139` — Heading `'Masuk ke DailyHub'`
- `apps/web/src/main.tsx:22` — Error boundary `<h1>DailyHub tidak bisa dimuat</h1>`
- `apps/web/src/components/ui/Dialogs.tsx:229` — Judul modal tour `"Mulai memakai DailyHub"`
- `apps/web/src/features/settings/index.tsx:34` — `<h1>DailyHub</h1>` di halaman kunci PIN
- `apps/web/src/data/runtime.ts:53-54` — Judul notifikasi browser `'DailyHub'`
- `apps/web/src/features/finance/Exchange.tsx:33` — Nama file ekspor `'DailyHub-' + day() + '.json'`
- `apps/web/src/Recovery.tsx:78` — Nama file unduhan `download="dailyhub-pemulihan.txt"`
- `apps/api/src/services/auth.ts:83` — Subjek surel pemulihan `'Pemulihan akun DailyHub'`

### 7.2 Nama Teknis (JANGAN diganti saat hanya mengubah UI)
- Header CSRF API: `'X-DailyHub'` (`apps/web/src/data/client.ts:38`, `apps/api/src/server.ts:40,54`, tes API/e2e).
- Nama IndexedDB lokal: `'DailyHub-v2-' + id` (`apps/web/src/data/store.ts:22`). Menggantinya akan memutus cache lokal pengguna.
- Cache Service Worker: `'dailyhub-__VERSION__'` & filter `'dailyhub-'` (`apps/web/public/sw.js:1,11`).
- Nama paket monorepo: `@dailyhub/api`, `@dailyhub/web`, `@dailyhub/shared`, `@dailyhub/config` (semua `package.json`, import, `scripts/build-api.mjs`, `scripts/doctor.mjs`, Dockerfile).
- Daftar kata sandi terlarang: `dailyhub` di `packages/shared/src/contracts.ts:16`.
- Identifier ekspor kalender ICS: `PRODID:-//DailyHub//ID` & `UID:...@dailyhub` (`packages/shared/src/ics.ts:15,22`).
- OpenAPI Swagger title: `apps/api/src/server.ts:45`.
- Deployment & DB: `deploy/docker-compose.prod.yml` (`name: dailyhub`, `POSTGRES_DB: dailyhub`), `deploy/init.sh`, IPC socket `scripts/ports.mjs`.

---

## 8. Fitur yang Belum Selesai, Inkonsistensi, atau Terbatas

1. **Inkonsistensi warna tema di HTML/Manifest**: `apps/web/index.html:6` dan `apps/web/public/manifest.webmanifest:7-8` masih memakai `#185542` (hijau lama) & `#f6f3ec` (krem lama), berbeda dari `tokens.css` (`#2338a6` indigo & `#f7f8fc`).
2. **Override tombol primer di `motion.css`**: `tokens.css` mendefinisikan `--btn-primary-bg: #0f1322` (terang) / `#ffffff` (gelap), namun `motion.css` menimpa `.btn.primary` menggunakan `var(--accent)` (`--brand`).
3. **Dependensi font tidak terpakai**: `@fontsource-variable/plus-jakarta-sans` tercantum di `apps/web/package.json`, tetapi tidak diimpor di `apps/web/src/main.tsx`.
4. **Field `prefs.dark` warisan**: `prefsSchema` masih menyimpan `dark: z.boolean()`, padahal UI kini sepenuhnya memakai `prefs.theme` (`'sistem' \| 'terang' \| 'gelap'`).
5. **Terjemahan Inggris belum ada**: `packages/shared/src/i18n.ts` hanya berisi `messages.id`.
6. **Mode luring hanya-baca**: Pengguna tidak bisa menambah/mengubah data saat offline; memerlukan kunjungan online sebelumnya pada build PWA.
7. **Sinkronisasi antartab terbatas**: Hanya perubahan `ll-viewer` (memicu reload) dan `ll-running` (timer fokus) yang disinkronkan via event `storage`. Perubahan data dari tab lain tidak muncul otomatis hingga reload.
8. **Pengingat & transaksi berulang bergantung browser terbuka**: Tidak ada cron/push server; pengecekan berjalan via `setInterval` saat aplikasi aktif.
9. **PIN tidak mengenkripsi database browser**: `localStorage['ll-pin']` hanya mengunci lapisan tampilan React.
10. **Quick Utilities belum diimplementasikan (`[Tahap 2, direncanakan]`)**: Rancangan layar (5 halaman utama + 4 pop-up, terang & gelap) sudah tersedia di `design/screen/quick/` dan `design/screen/pop up/`, namun route, komponen, dan pemrosesan browser-side belum dibuat di kode.
11. **Bagian kode yang belum dibaca penuh (`BELUM DIPASTIKAN`)**:
    - File CSS detail tata letak: `base.css`, `content.css`, `controls.css`, `editorial.css`, `interaction.css`, `sort.css`, `dashboard.css`, `figures.css`, `calendar.css`, `notes.css` (sehingga detail grid breakpoint tertentu selain `desktop.css`/`mobile.css` ditandai BELUM DIPASTIKAN).
    - Isi SVG `apps/web/public/mark.svg` dan `mark-dark.svg` (warna/bentuk ikon logo).
    - Daftar konstanta eksak `periods` (`packages/shared/src/domain/period.ts`) dan `scopes` (`packages/shared/src/domain/calendar.ts`).
    - Implementasi detail `apps/api/src/db/migrations.ts`, `apps/web/src/components/ui/Sortable.tsx`, `apps/web/src/features/finance/receipt.ts`.

---

## Pemeriksaan Silang (Cross-Check Route & Komponen)

- **Route di `App.tsx`**: `/` (`Dashboard`), `/dashboard` (redirect), `/keuangan/:part?` (`Finance`), `/kalender` (`Calendar`), `/catatan` (`Notes`), `/pengaturan` (`Settings`), `*` (redirect) — **semua 7 route cocok & terdokumentasi**.
- **Dialog di `Dialogs.tsx`**: `custom`, `quick`, `search`, `alerts`, `tour`, `focus`, `data`, `event`, `task`, `note`, dan default keuangan (`tx`, `wallet`, `category`, `budget`, `goal`, `debt`) — **semua 16 kasus cocok & terdokumentasi**.
- **Gerbang di `Gate.tsx` & `App.tsx`**: `Login`, `Forgot`, `Lock`, `Loading`, `Failed` (ErrorBoundary) — **semua cocok & terdokumentasi**.
