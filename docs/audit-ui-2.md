# Audit Layout & Konsistensi (Revisi 2)

## 1. Dashboard (`/`)
- **Tinggi kartu tidak seragam**: `.dashboard` memakai 12 kolom dengan `align-items: stretch`, namun `.donut-layout` memaksa `min-height: 208px` dan `Flow` memakai tinggi tetap `224px` sementara kartu di sebelahnya lebih pendek/lebih tinggi.
- **Grafik Arus Kas dengan data sedikit**: jika titik data `< 7`, `AreaChart` menampilkan garis lonjakan tajam dari nol dan sumbu X/Y terasa kosong. Perlu beralih otomatis ke `BarChart` jika titik data `< 7`, dengan sumbu Y mulai dari `0` dan rentang X mengikuti periode.
- **Donut Pengeluaran per Kategori**: legenda di samping sering menyisakan ruang kosong di bawah/atas; letakkan legenda rapi sejajar di bawah atau samping sesuai proporsi tanpa `min-height` kaku.
- **Kartu saldo (Pemasukan, Pengeluaran, Selisih)**: kolom kanan memakai `grid-template-columns: 1fr auto 20%`, perlu disusun rapi 2 kolom (label + ikon seragam di kiri, nilai + persentase rata kanan `tabular-nums`) dengan jarak baris sama.
- **Format angka negatif**: `rp(-15000)` menghasilkan `"Rp -15.000"` alih-alih `"-Rp 15.000"`. Persentase perbandingan perlu ikon panah (`ArrowUpRight`/`ArrowDownRight`) selain warna semantik.
- **Letter-spacing**: aturan umum pada judul kecil/panel memakai `-0.02em` sampai `-0.035em`; kembalikan ke `0` sampai `-0.01em` untuk teks biasa dan judul kartu, dan pertahankan `-0.025em` hanya untuk angka besar dan `h1`.
- **Handle drag widget**: `.grip` selalu dirender di sudut atas kartu dan muncul saat hover; seharusnya hanya tampil saat mode `Atur widget` aktif.
- **Agenda hari ini & Tugas prioritas**: jika keduanya kosong, gabungkan menjadi satu baris dua kolom yang tipis agar tidak memakan tinggi penuh.

## 2. Tombol, Kontrol, & Topbar
- **Varian tombol**: seragamkan 3 varian (primer pill `.btn.primary`, sekunder outline `.btn`, ghost `.btn.ghost`/`.btn.icon`) dengan tinggi konsisten (`40px` standar, `36px` ringkas) serta radius identik antara tombol `Bulan ini`, `Atur widget`, dropdown `<select>`, dan `<input>`.
- **Topbar**: jarak antar elemen (`.actions`) perlu seragam (`8px`), sejajar tengah vertikal tanpa elemen menggantung.

## 3. Keuangan, Kalender, Catatan & Tugas, Pengaturan, & Modal
- **Keuangan**: pastikan baris transaksi (`.tx-item`) memiliki ikon ukuran seragam (`36px`), nominal rata kanan (`tabular-nums`), baris sama tinggi, dan hover/focus-visible yang jelas.
- **Mobile 390px**: semua kartu menumpuk 1 kolom, tanpa overflow horizontal, bottom-nav rapi.
