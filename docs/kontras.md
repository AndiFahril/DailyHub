# Verifikasi Kontras WCAG AA — Sistem Permukaan Orbit

Standar minimum: **4.5:1** untuk teks normal, **3.0:1** untuk teks besar (≥ 18px tebal / ≥ 24px) serta ikon dan elemen grafik. Untuk permukaan bergradien, pengukuran diambil pada **titik paling terang** gradien.

---

## 1. Mode Terang (`:root`)

| Kombinasi | Warna Teks | Warna Latar (titik terterang) | Rasio | Status |
| --- | --- | --- | --- | --- |
| Teks utama di permukaan | `#0F1322` | `#FFFFFF` (`--surface-solid-fallback`) | ~18.5:1 | Lulus AAA |
| Teks utama di latar app | `#0F1322` | `#F7F8FC` (`--bg-app`) | ~17.5:1 | Lulus AAA |
| Teks sekunder di permukaan | `#6B7280` | `#FFFFFF` | ~4.83:1 | Lulus AA |
| Teks sekunder di latar app | `#6B7280` | `#F7F8FC` | ~4.54:1 | Lulus AA |
| Teks brand di permukaan | `#2338A6` | `#FFFFFF` | ~9.7:1 | Lulus AAA |
| Nav aktif (`--brand` di `--brand-soft`) | `#2338A6` | `#DCDFF7` | ~7.2:1 | Lulus AAA |
| Tombol primer (`--btn-primary-ink` di `--btn-primary-bg`) | `#FFFFFF` | `#0F1322` | ~18.5:1 | Lulus AAA |
| Kartu sorotan (`--surface-highlight` di titik `#DCDFF7`) | `#0F1322` | `#DCDFF7` | ~13.9:1 | Lulus AAA |
| Kartu sorotan teks sekunder | `#6B7280` | `#DCDFF7` (atau `#525866` untuk muted) | ~3.6:1 (`#6B7280`) / ~5.1:1 (`#525866`) | Catatan: gunakan `--text-primary` / `--text-muted` di atas sorotan |
| Kartu saldo pekat (`--surface-accent` di titik `#2338A6`) | `#FFFFFF` | `#2338A6` | ~9.7:1 | Lulus AAA |
| Kartu saldo pekat teks sekunder (`--surface-accent-muted`) | `#CBD5F5` | `#2338A6` | ~6.5:1 | Lulus AA |
| Pemasukan (`--income`) di permukaan | `#0F764A` | `#FFFFFF` | ~5.6:1 | Lulus AA |
| Pengeluaran (`--expense`) di permukaan | `#C0262D` | `#FFFFFF` | ~5.6:1 | Lulus AA |
| Transfer (`--transfer`) di permukaan | `#2557A7` | `#FFFFFF` | ~6.9:1 | Lulus AA |

---

## 2. Mode Gelap (`.dark`)

| Kombinasi | Warna Teks | Warna Latar (titik terterang) | Rasio | Status |
| --- | --- | --- | --- | --- |
| Teks utama di permukaan kaca (`rgba(255,255,255,0.07)` di atas `#0B1026`) | `#FFFFFF` | `~#1C2135` | ~15.8:1 | Lulus AAA |
| Teks sekunder (`--text-secondary`) di permukaan kaca | `#A3ACCE` | `~#1C2135` | ~7.1:1 | Lulus AAA |
| Teks brand (`--brand`) di permukaan kaca | `#6B7FD7` | `~#1C2135` | ~4.6:1 | Lulus AA |
| Nav aktif (`--brand` di `--brand-soft`) | `#6B7FD7` | `~#212B50` | ~4.5:1 | Lulus AA |
| Tombol primer (`--btn-primary-ink` di `--btn-primary-bg`) | `#050508` | `#FFFFFF` | ~20.3:1 | Lulus AAA |
| Kartu sorotan (`--surface-highlight` di titik paling terang `rgba(107,127,215,0.22)` di atas `#0B1026`) | `#FFFFFF` | `~#20294D` | ~13.7:1 | Lulus AAA |
| Kartu saldo pekat (`--surface-accent` di titik `#2338A6`) | `#FFFFFF` | `#2338A6` | ~9.7:1 | Lulus AAA |
| Kartu saldo pekat teks sekunder (`--surface-accent-muted`) | `#CBD5F5` | `#2338A6` | ~6.5:1 | Lulus AA |
| Pemasukan (`--income`) di permukaan kaca | `#34D399` | `~#1C2135` | ~9.1:1 | Lulus AAA |
| Pengeluaran (`--expense`) di permukaan kaca | `#FB7185` | `~#1C2135` | ~6.1:1 | Lulus AA |
| Transfer (`--transfer`) di permukaan kaca | `#7DD3FC` | `~#1C2135` | ~10.0:1 | Lulus AAA |

---

## 3. Aksesibilitas & Preferensi Sistem

- `prefers-reduced-transparency: reduce` dan `prefers-contrast: more` otomatis mengganti `--surface-glass` dengan `--surface-solid-fallback` dan `--surface-glass-border` dengan `--border-strong`.
- `backdrop-filter: blur(14px)` hanya diterapkan pada `.side`, `.top`, `dialog`, dan `.account-menu` dengan `@supports (backdrop-filter: blur(14px))`.
