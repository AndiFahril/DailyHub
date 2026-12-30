# Audit lokal DailyHub 2.1.0

24 Desember 2026 · Windows PowerShell · Node 24.11.0 · pnpm 10.30.2

## Diagnosis

Get-NetTCPConnection dan Get-Process menunjukkan Node/Vite PID 16448 di ::1 port 5173 dari DailyHub-2.0.0. PID 36376 di 127.0.0.1 port 3100 menjalankan Node --import tsx src/main.ts. Pada pemeriksaan akhir, port 3100 dipegang PID 11060. Rantai induknya mengarah ke concurrently PID 33436 di DailyHub-2.0.0. Kedua layanan lama dibiarkan berjalan. Pengujian dengan port lama berhenti sebelum migrasi dan menampilkan kedua port serta petunjuk perbaikan. Proyek aktif memakai localhost 5174 dan API 3101. Vite sudah memakai strictPort sejak awal.

Tidak ada metadata .git di akar ketika diperiksa. Inventaris berikut disusun dari pekerjaan yang dijalankan.

## Berkas dan alasan perubahan

| Berkas | Tujuan |
| --- | --- |
| package.json, .nvmrc, .gitignore, pnpm-lock.yaml, apps/api/package.json | Versi lokal, skrip, pengecualian store dan dependensi SMTP. package-lock.json dihapus. Tidak ditemukan yarn.lock di sumber proyek. |
| .env, .env.example, apps/api/src/config.ts | Port web dan API, origin lokal, validasi Zod, SMTPS opsional. Kunci kedua berkas cocok. Nilai port, origin dan rahasia lokal berbeda dari contoh. |
| scripts/dev.mjs, ports.mjs, free-ports.mjs, doctor.mjs, pnpm-only.mjs | Pemeriksaan awal, IPC, penghentian terarah, diagnosis dan penjagaan pnpm. |
| apps/api/src/main.ts, apps/web/vite.config.ts | Shutdown Fastify, proxy, pemisahan bundel React, build produksi tanpa pengaruh NODE_ENV dev dari berkas lokal. |
| apps/api/prisma/schema.prisma, apps/api/src/db/migrations.ts | Tabel Recovery dan indeks baru, tanpa mengganti isi buku. |
| apps/api/src/{controllers,repositories,routes,services}/auth.ts, reset-password.ts, packages/shared/src/contracts.ts | Konfirmasi, kode acak, token surel, pembatasan, validasi sandi, reset dan pencabutan sesi atomik. |
| apps/web/src/Gate.tsx, Recovery.tsx, features/settings/Account.tsx | Lupa password, pembuatan kode hanya di pengaturan, salin dan unduh. |
| apps/web/src/main.tsx, styles/base.css, styles/tokens.css | Font lokal Fraunces, Hanken Grotesk dan JetBrains Mono serta kontras tema terang. |
| apps/web/src/components/ui/Money.tsx, kit.tsx, features/finance/index.tsx, features/dashboard/index.tsx | Desimal, kestabilan tombol Simpan saat saran tag terbuka, total nol pada filter, pemindahan widget. |
| packages/config/tsconfig.json, vitest.config.ts, apps/api/test/{fixture,setup,recovery.test}.ts, apps/web/src/components/ui/Money.test.tsx | Konsistensi kapitalisasi, pembersihan SQLite sesudah worker Windows keluar, tes pemulihan dan pecahan. |
| apps/web/playwright.config.ts, apps/web/e2e/{auth,integrations,ledger,main,recovery,revisions}.spec.ts | Isolasi SMTP dan port, pengujian browser, selector dialog dan ekspektasi format rupiah. |
| deploy/api.Dockerfile, deploy/docker-compose.prod.yml | Skrip instalasi di image build, port dan SMTP. |
| apps/api/src/demo.ts, apps/web/src/components/ui/AccountMenu.tsx, apps/web/src/features/dashboard/Charts.tsx, packages/shared/src/i18n.ts | Perapian Prettier. |
| README.md, PROGRESS.md, docs/{API,DECISIONS,SECURITY,AUDIT-2.1}.md, docs/screenshots | Panduan, keputusan, kontrak, batas dan hasil uji visual Playwright. |

## Bukti lokal

- pnpm install, pnpm generate, pnpm typecheck, pnpm lint, pnpm format:check dan pnpm build berhasil. TypeScript API dan web terpisah juga berhasil. Pemeriksaan graf impor statis TypeScript tidak menemukan siklus runtime. Panel Problems VS Code menyatakan tidak ada masalah di workspace.
- pnpm test menghasilkan 57 tes lulus dalam 18 berkas. pnpm e2e dengan Google Chrome headless melalui CHROMIUM_PATH menghasilkan 38 tes lulus. Log lokal audit-final.log. Termasuk audit axe untuk lima halaman pada kedua tema dan PWA luring.
- pnpm dev dengan database pengujian terpisah dan Playwright menjalankan ulang tujuh skenario. Login, transaksi desimal dan modal, kegiatan, Kanban, pemulihan, riwayat per jenis dan tema lulus. Log lokal audit-dev.log.
- pnpm db:migrate berulang menyisakan satu catatan per migrasi. Hash isi baris empat tabel lama sama dengan salinan awal. Cadangan awal .env dan dailyhub.db ada di backups/audit-2.1. Jangan membagikan folder tersebut.
- pnpm reset-password pada database CLI pengujian menyembunyikan kedua entri sandi, meninggalkan nol sesi aktif dan mencatat Reset lokal. Akun asli tidak direset.
- pnpm doctor menjalankan pemeriksaan internal pnpm. pnpm run doctor menjalankan skrip khusus yang lulus saat layanan berhenti. Ctrl+C dan pnpm dev:stop membebaskan kedua port dev.

## Batas

Pengiriman surel memakai tiruan Nodemailer. SMTP nyata, PostgreSQL, Docker, perangkat lain dan SIGTERM pada sistem Unix belum dijalankan pada audit ini. Daftar sandi umum bersifat lokal dan terbatas. Penghitung percobaan berlaku per proses. Tidak ada tindakan pada akun pengguna atau proyek lama.
