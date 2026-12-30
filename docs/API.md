# Kontrak HTTP DailyHub 2

Semua path di tabel dimulai dengan /api. API memakai JSON UTF-8, kredensial cookie HttpOnly dan origin tunggal. Setiap POST memerlukan header `X-DailyHub: 1` dan `Content-Type: application/json`. Kirim objek kosong bila tidak ada parameter. Aplikasi web menyertakan X-Ledger-User berisi ID akun aktif saat mengakses buku. Header ini memeriksa pergantian akun antar tab. Identitas tetap diturunkan dari sesi.

Swagger UI tersedia di [dokumentasi lokal](http://127.0.0.1:3100/docs) dan definisi OpenAPI di [JSON lokal](http://127.0.0.1:3100/docs/json). Keduanya dinonaktifkan dalam produksi. Lihat contracts.ts dan domain/schema.ts di packages/shared/src untuk kontrak Zod.

## Sesi

| Rute | Input | Hasil |
| --- | --- | --- |
| GET /auth/mode | — | mode, registration, requiresCode, emailReset |
| POST /auth/codes | current dan sesi aktif | 10 kode pemulihan baru |
| POST /auth/email | email | ok dengan respons netral |
| POST /auth/reset | email, code, next | cabut sesi dan konsumsi kode |
| POST /auth/register | email, password, name, zone, code jika diminta | akun dan dua cookie |
| POST /auth/login | email, password | akun dan dua cookie |
| GET /auth/me | — | id, email, zone |
| POST /auth/resume | {} | akun atau null, merotasi refresh bila perlu |
| POST /auth/refresh | {} | akun dan pasangan baru. Token lama ditolak |
| POST /auth/password | current, next | semua sesi dicabut |
| POST /auth/logout | {} | pencabutan dan penghapusan cookie |

## Buku akun

| Rute | Fungsi |
| --- | --- |
| GET /snapshot | Memuat revision, prefs dan rows, termasuk catatan dan tugas di sampah selama 30 hari |
| GET /entries | Filter kind, q, limit 1–250 (50 awal), cursor dan trash 0/1. Ulangi dengan cursor balasan sampai null |
| POST /changes | Menyimpan baris baru dan perubahan, menghapus ID di remove atau memulihkan salinan penuh dengan replace dan prefs |
| POST /entries/:id/restore | Pulihkan satu ID dengan revision yang berlaku dan referensi yang masih sah |
| GET /finance?month=2026-12 | Pemasukan, pengeluaran dan selisih bulan, saldo dompet, anggaran dan progres |
| POST /finance/posting | Membukukan transaksi berulang sampai saat ini dalam zona pemilik. Mengembalikan revisi |
| GET /calendar?from=2026-12-14&to=2026-12-20 | Agenda inklusif sampai selisih 366 hari. start/end UTC, tanggal occ, offset, kolom dan jumlah kolom |
| GET /organize | Folder dan tag unik dari entri aktif |
| POST /focus | id tugas, revision, seconds 1–10.800. Mengembalikan task dan revision |
| GET /audit | 100 tindakan terakhir akun tanpa isi entri |
| GET /export?format=json | Objek format dan content. Gunakan csv untuk transaksi, ics untuk kalender, json untuk seluruh isi snapshot akun |
| POST /import/preview | Objek format dan content. Memvalidasi tanpa menyimpan. Hasil rows, dan prefs untuk JSON |
| GET /health dan GET /ready di akar | Proses hidup dan koneksi ke tabel migrasi |

### Menulis

ID ditetapkan klien, unik per pengguna. Tiap row adalah objek lengkap dengan id, kind, name dan kolom menurut kind. Nama jenis adalah wallet, category, tx, budget, goal, debt, event, note dan task. Contoh penambahan dompet saat revisi akun masih nol.

```json
{
  "revision": 0,
  "rows": [
    {"kind":"wallet","id":"kas-utama","name":"Tunai","type":"Tunai","opening":1250000}
  ],
  "remove": []
}
```

Respons sukses berisi revision berikutnya. Gunakan angka tersebut untuk perintah selanjutnya. Bila server menjawab 409, muat snapshot baru dan bandingkan perubahan secara eksplisit. Aplikasi tidak mengulang penulisan lama secara membabi buta. Semua perubahan pada satu permintaan bersifat atomik dan terikat pada pemilik. Fitur yang berbagi /changes memakai validator masing-masing.

Nominal pada batas API dalam rupiah dengan maksimal dua desimal. Lapisan penyimpanan mengubah uang menjadi integer sen. Tanggal kalender memakai yyyy-MM-dd. Waktu dinding memakai yyyy-MM-ddTHH:mm dan zona IANA, misalnya Asia/Makassar. Gunakan akhir eksklusif untuk kegiatan sehari penuh. Pengulangan memakai freq Tidak, Harian, Mingguan, Bulanan, Tahunan dengan interval, until, except dan days (Minggu bernilai 0). Konversi ke sintaks RRULE dilakukan di batas ICS.

### Impor dan kesalahan

Tampilkan hasil preview kepada pengguna, lalu POST /changes berisi revision dan rows, tambahkan replace bernilai true dan prefs untuk pemulihan utuh. Antarmuka web mempratinjau secara lokal memakai parser bersama dan melakukan validasi kedua saat perubahan diterima server. Enkripsi JSON hanya berlangsung di perangkat. Jangan mengirim kata sandi cadangan ke API.

Bentuk kesalahan adalah `{"error":{"code":"CONFLICT","message":"Data sudah berubah. Muat ulang sebelum menyunting lagi."}}`. Status 400 untuk validasi, 401 untuk sesi tidak sah, 403 untuk asal atau hak, 404 untuk objek tidak tersedia, 409 untuk konflik revisi atau akun, 413 untuk batas berkas, 429 untuk pembatasan laju, 500 untuk kegagalan internal.

