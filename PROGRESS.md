# DailyHub 2.1

Revisi antarmuka melanjutkan sumber 2.0. Daftar interaksi, kompatibilitas data dan hasil uji tersedia dalam docs/DESIGN.md, docs/DECISIONS.md dan docs/QA.md.

## Verifikasi Windows 24 Desember 2026

- Konflik port direproduksi pada 5173 dan 3100. Server aktif diuji pada 5174 dan 3101, termasuk Ctrl+C dan pnpm dev:stop. Peluncur menjaga proses dari folder lain.
- Migrasi 002-recovery dijalankan berulang. Isi User, Session, Entry dan Audit sama dengan salinan sebelum migrasi. CLI reset diuji dengan akun sintetis.
- Node 24.11.0 dan pnpm 10.30.2. Instalasi, TypeScript, lint, format, 57 tes Vitest, build dan 38 tes Playwright lulus. Tujuh skenario UI juga lulus langsung pada Vite memakai SQLite terpisah. Panel Problems VS Code kosong.
- Lihat [laporan audit](docs/AUDIT-2.1.md) untuk cakupan dan batas verifikasi.

## Riwayat rilis 2.0

Fase terakhir selesai 7 — Audit akhir, tes dan ZIP

Berikutnya — rilis final tersedia

## Daftar tugas

- [x] 0. Rencana, kontrak dan desain
- [x] 1. Fondasi, autentikasi dan navigasi
- [x] 2. Keuangan
- [x] 3. Kalender
- [x] 4. Catatan dan tugas
- [x] 5. Ringkasan, PWA dan pertukaran data
- [x] 6. Deployment, cadangan dan CI
- [x] 7. Audit akhir, tes dan ZIP

## Masalah yang diketahui

Uji container Docker, DNS, TLS publik, jadwal harian, CI GitHub, pembaca layar dan peramban lain belum dilakukan. Batas fitur dan bukti pengujian ada di docs/DECISIONS.md dan docs/QA.md.

## Riwayat

- Fase 0 — Kontrak awal, model data, peta fitur, token dan keputusan direkam.

- Fase 1 — Migrasi SQLite, akun personal dan multi-user, UI, cache per akun. TypeScript, lint dan 29 tes lolos.

- Fase 2 — Laporan keuangan, pencatatan berkala, validasi foto, form ringkas, uji isolasi antar akun. 31 tes, lint dan tipe lulus.

- Fase 3 — Rentang API, agenda keuangan, grid waktu, zona dan pengulangan. 32 tes lulus bersama tipe dan lint.

- Fase 4 — Catatan, pencarian, facet folder, Kanban, fokus dan restore. 33 tes, tipe dan lint lulus.

- Fase 5 — Tujuh widget awal, tema dan akun, PWA, CSV/ICS/JSON dan demo. Lulus 34 Vitest, 7 pengujian API di PostgreSQL serta perbaikan 2 skenario E2E yang gagal pada putaran awal.

- Fase 6 — Konfigurasi Compose dan Caddy valid. PostgreSQL 17, tujuh tes API, demo, backup, rotasi, restore ke DB terpisah 2.573 entri dan penolakan penimpaan diuji. Dependensi produksi diperbarui dan diaudit.

- Fase 7 — Audit duplikasi dan keamanan, 38 Vitest, 22 Playwright, 9 tes API di PostgreSQL, pemulihan 2.574 entri, lint, tipe dan build lulus. Proyek dikemas untuk instalasi bersih.

- Perbaikan UI & anti-AI-slop — Audit semua halaman di docs/audit-ui.md, penyatuan token radius, empty state ringkas satu baris, kartu onboarding akun baru pada Ringkasan, penggabungan widget grafik kosong, perbaikan indikator lonceng pengingat, fokus/navigasi keyboard pada Ctrl+K & modal Tambah, sinkronisasi Atur widget, serta script `pnpm seed:demo` dan `pnpm seed:demo:reset` (2–3 bulan, 40+ transaksi realistis, blokir di production).
