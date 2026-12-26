# Progres Redesign UI DailyHub

Branch: `redesign-ui`
Acuan: [DESIGN.md](../design/DESIGN.md), [SYSTEM.md](./SYSTEM.md), [INDEX.md](../design/screen/INDEX.md)

## Tahap 1 — Redesign Tampilan

- [x] **A. Fondasi & Shell** — Token warna/tipografi (IBM Plex Sans), radius & jarak, branding DailyHub, sidebar, topbar, navigasi HP, serta base styles.
- [x] **B. Dashboard** — Ringkasan saldo 3 kartu sejajar, grid 2 kolom (±64% / ±36%), seluruh 13 widget dan kontrolnya (terang & gelap).
- [x] **C. Halaman Utama**
  - [x] Keuangan (6 tab & modal)
  - [x] Kalender (5 tampilan & modal)
  - [x] Catatan & Tugas (Daftar, Kanban, Eisenhower, Sampah & modal)
- [x] **D. Pengaturan, Gerbang, & Pop-up** — Pengaturan, Masuk/Daftar/Pulihkan/Kunci PIN, serta modal & drawer global (efek blur dipertahankan).

## Tahap 2 — Fitur Baru

- [x] **Quick Utilities** — Menu sidebar & route `/utilities/:tool?`, 14 alat bantu di browser (PDF: Gabung, Pisah, Kompres, Gambar ke PDF, PDF ke Gambar; Gambar: Kompres, Resize/Crop, Ubah format; Teks: Snippet + modal Tambah snippet, Penghitung kata, Ubah huruf; Lainnya: QR Code modal, Color Picker modal, Password Generator).
