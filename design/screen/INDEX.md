# Indeks Layar Desain (`design/screen/`)

Ringkasan penataan hasil ekspor desain dari `_mentah/` ke folder kategori.
Setiap layar disusun dalam struktur `<kategori>/<nama-halaman>/terang` dan `<kategori>/<nama-halaman>/gelap`, masing-masing berisi `code.html` dan `screen.png`. Folder `_mentah/` tetap dipertahankan utuh sebagai sumber arsip.

- **Total folder di `_mentah/`**: 92 folder
- **Total layar berpasangan (terang + gelap)**: 46 layar (92 folder)
- **Total layar tanpa pasangan**: 0

---

## 1. Dashboard (`dashboard/`) — 1 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Dashboard Utama | `dashboard/utama/` | `dashboard_dailyhub` | `dashboard.html` |

---

## 2. Keuangan (`keuangan/`) — 6 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Transaksi | `keuangan/transaksi/` | `keuangan_halaman_transaksi` | `keuangan_transaksi.html` |
| Dompet | `keuangan/dompet/` | `keuangan_halaman_dompet` | `keuangan_dompet.html` |
| Kategori | `keuangan/kategori/` | `keuangan_halaman_kategori` | `keuangan_kategori.html` |
| Anggaran | `keuangan/anggaran/` | `keuangan_halaman_anggaran` | `keuangan_anggaran.html` |
| Target Tabungan | `keuangan/target-tabungan/` | `keuangan_halaman_target_tabungan` | `keuangan_targettabungan.html` |
| Hutang & Piutang | `keuangan/hutang-piutang/` | `keuangan_halaman_hutang_piutang` | `keuangan_hutangpiutang.html` |

---

## 3. Kalender (`kalender/`) — 5 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Bulan | `kalender/bulan/` | `kalender_bulan` | `kalender_bulan.html` |
| Minggu | `kalender/minggu/` | `kalender_minggu` | `kalender_minggu.html` |
| Hari | `kalender/hari/` | `kalender_hari` | `kalender_hari.html` |
| Agenda | `kalender/agenda/` | `kalender_agenda` | `kalender_agenda.html` |
| Linimasa | `kalender/linimasa/` | `kalender_linimasa` | `kalender_linimasa.html` |

---

## 4. Catatan & Tugas (`catatan/`) — 4 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Daftar | `catatan/daftar/` | `catatan_tugas_daftar` | `catatan_daftar.html` |
| Kanban | `catatan/kanban/` | `catatan_tugas_kanban` | `catatan_kanban.html` |
| Eisenhower | `catatan/eisenhower/` | `catatan_tugas_eisenhower` | `catatan_eisenhower.html` |
| Sampah | `catatan/sampah/` | `catatan_tugas_sampah` | `catatan_sampah.html` |

---

## 5. Quick Utilities (`quick/`) — 5 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Daftar Quick Utilities | `quick/daftar/` | `quick_utilities_daftar` | `utilities_utama.html` |
| Gabung PDF | `quick/gabung-pdf/` | `quick_utilities_gabung_pdf` | `utilities_gabungpdf.html` |
| Kompres Gambar | `quick/kompres-gambar/` | `quick_utilities_kompres` | `utilities_kompresgambar.html` |
| Snippet & Teks | `quick/snippet-teks/` | `quick_utilities_snippet_teks` | `utilities_snippetteks.html` |
| Password Generator (Halaman) | `quick/password-generator/` | `quick_utilities_pass_generator` | `utilities_passwordgenerator.html` |

---

## 6. Pengaturan (`pengaturan/`) — 1 layar

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Pengaturan Utama | `pengaturan/utama/` | `pengaturan` | `pengaturan.html` |

---

## 7. Pop-up, Modal & Drawer (`pop up/`) — 24 layar

### Modal Keuangan (8 layar)

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Tambah Transaksi (Pemasukan) | `pop up/keuangan-transaksi-pemasukan/` | `keuangan_modal_transaksi_pemasukan` | `modal_transaksipemasukan.html` |
| Tambah Transaksi (Pengeluaran) | `pop up/keuangan-transaksi-pengeluaran/` | `keuangan_modal_transaksi_pengeluaran` | `modal_transaksipengeluaran.html` |
| Tambah Transaksi (Transfer) | `pop up/keuangan-transaksi-transfer/` | `keuangan_modal_transaksi_transfer` | `modal_transaksitransfer.html` |
| Tambah Dompet | `pop up/keuangan-dompet/` | `keuangan_modal_dompet` | `modal_dompet.html` |
| Tambah Kategori | `pop up/keuangan-kategori/` | `keuangan_modal_kategori` | `modal_kategori.html` |
| Tambah Anggaran | `pop up/keuangan-anggaran/` | `keuangan_modal_anggaran` | `modal_anggaran.html` |
| Tambah Target Tabungan | `pop up/keuangan-target-tabungan/` | `keuangan_modal_target_tabungan` | `modal_targettabungan.html` |
| Tambah Hutang & Piutang | `pop up/keuangan-hutang-piutang/` | `keuangan_modal_hutang_piutang` | `modal_hutangpiutang.html` |

### Pop-up & Drawer Umum / Modul Lain (16 layar)

| Layar | Path Tujuan | Sumber Terang (`_mentah/`) | Sumber Gelap (`_mentah/`) |
|---|---|---|---|
| Atur Widget (Drawer) | `pop up/atur-widget/` | `aturwidget.html` | `popup_aturwidget.html` |
| Catatan Baru | `pop up/catatan-baru/` | `catatanbaru.html` | `popup_catatanbaru.html` |
| Color Picker | `pop up/color-picker/` | `colorpicker.html` | `popup_colorpicker.html` |
| Impor & Ekspor | `pop up/impor-ekspor/` | `imporekspor.html` | `popup_imporekspor.html` |
| Konfirmasi Hapus | `pop up/konfirmasi-hapus/` | `konfirmasihapus.html` | `popup_konfirmasihapus.html` |
| Password Generator (Modal) | `pop up/password-generator/` | `passwordgenerator.html` | `popup_passwordgenerator.html` |
| Pencarian & Perintah | `pop up/pencarian-perintah/` | `pencarianperintah.html` | `popup_pencarianperintah.html` |
| Pengingat (Drawer) | `pop up/pengingat/` | `pengingatdrawer.html` | `popup_pengingat.html` |
| QR Code | `pop up/qr-code/` | `qrcode.html` | `popup_qrcode.html` |
| Tambah Global | `pop up/tambah-global/` | `tambahglobal.html` | `popup_tambah.html` |
| Tambah Kegiatan | `pop up/tambah-kegiatan/` | `tambahkegiatan.html` | `popup_tambahkegiatan.html` |
| Tambah Snippet | `pop up/tambah-snippet/` | `tambahsnippet.html` | `popup_tambahsnippet.html` |
| Tambah Tugas | `pop up/tambah-tugas/` | `tambahtugas.html` | `popup_tambahtugas.html` |
| Timer Fokus (Sebelum Mulai) | `pop up/timer-fokus-awal/` | `timerfokusawal.html` | `popup_timerfokusawal.html` |
| Timer Fokus (Berjalan) | `pop up/timer-fokus-berjalan/` | `timerfokusberjalan.html` | `popup_timerfokusberjalan.html` |
| Ubah Kegiatan Berulang | `pop up/ubah-kegiatan-berulang/` | `ubahkegiatanberulang.html` | `popup_ubahkegiatanberulang.html` |

---

## 8. Tanpa Pasangan & Catatan / Meragukan

- **Tanpa pasangan**: Tidak ada. Seluruh 92 folder di `_mentah/` berhasil dipasangkan (46 pasang terang–gelap lengkap).
- **Pengecualian aturan akhiran `.html`**: 16 folder pop-up/drawer mode **terang** di `_mentah/` (`aturwidget.html`, `catatanbaru.html`, `colorpicker.html`, `imporekspor.html`, `konfirmasihapus.html`, `passwordgenerator.html`, `pencarianperintah.html`, `pengingatdrawer.html`, `qrcode.html`, `tambahglobal.html`, `tambahkegiatan.html`, `tambahsnippet.html`, `tambahtugas.html`, `timerfokusawal.html`, `timerfokusberjalan.html`, `ubahkegiatanberulang.html`) tetap memiliki akhiran `.html`, namun hasil pengecekan `screen.png` dan `code.html` memastikan semuanya adalah **mode terang**, sedangkan pasangan **mode gelap**-nya memakai prefiks `popup_`.
- **Dua variasi Password Generator**: Terdapat versi halaman penuh di `quick/password-generator/` dan versi modal di `pop up/password-generator/`. Keduanya dipertahankan sesuai jenis tampilannya (halaman penuh vs modal).
