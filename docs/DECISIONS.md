# Keputusan implementasi

- Proyek mandiri generasi kedua memakai kode domain dan interaksi versi lokal yang diuji sebelumnya. Versi lama tetap terpisah.
- SQLite untuk uji dan pengembangan tanpa Docker. PostgreSQL untuk penggunaan publik. Origin tunggal melalui Caddy menyederhanakan autentikasi dan CORS.
- Mode personal memakai kode bootstrap saat pembuatan pemilik. Akun pertama mendapatkan slot unik sehingga pendaftaran bersamaan tidak menciptakan pemilik kedua.
- Waktu absolut disimpan dalam UTC dengan aturan zona IANA. Tanggal murni seperti tenggat, periode dan pengecualian tetap tanggal sipil. Uang disimpan sebagai bilangan bulat sen, dengan input maksimal dua desimal.
- Cache luring mengutamakan pembacaan data yang pernah dibuka. Operasi tulis memerlukan koneksi. Perubahan bersamaan ditolak saat revisi berubah.
- Format monorepo dan ZIP ditujukan untuk VS Code dan VPS mandiri. Tidak ada publikasi otomatis ke internet.

## Batas produk dan alasan

- Akun bersifat independen. Dompet tidak dibagi antarpengguna. Satu proses API menyimpan penghitung laju di memori. Undangan multi-user memakai kode bersama yang dapat diganti. Tidak ada verifikasi email atau sinkronisasi ke bank.
- Setoran target dan cicilan mengubah progres masing-masing. Untuk mencatat arus kas sesungguhnya, masukkan transaksi secara terpisah agar pembayaran yang sudah dicatat tidak terhitung ganda.
- Pengulangan diperiksa saat aplikasi dibuka dan secara periodik ketika aktif. Saat tidak ada tab aktif, pengingat browser tidak dijamin. Pembukuan mengejar tanggal terlewat saat aplikasi berjalan lagi. Urutan bulanan tanggal 31 melewati bulan pendek dan 29 Februari melewati tahun biasa.
- Format kalender mencakup FREQ harian hingga tahunan, INTERVAL, hari mingguan, EXDATE, UNTIL dan impor COUNT sampai 10.000. Konstruksi seperti BYSETPOS tidak didukung. Akhir acara sehari penuh eksklusif. Gunakan zona IANA yang dikenali peramban. Resolusi waktu lokal yang ambigu saat peralihan DST bergantung pada pustaka zona waktu. Simpan JSON bila memerlukan seluruh atribut aplikasi.
- Muatan awal memuat buku akun termasuk lampiran agar dapat dibaca luring. API daftar mendukung cursor dan daftar transaksi di layar divirtualisasi. Banyak foto tetap menambah kebutuhan RAM, disk, waktu sinkronisasi dan ukuran cadangan. Ukuran foto maksimal 5 MB, permintaan 100 MB, dan 50.000 entri per perubahan. Bagi impor besar sebelum mengunggah dan uji restore secara berkala.
- Tema mengikuti sistem bila pengguna belum memilih. Nominal ditampilkan dalam rupiah. Kamus dan format terpusat disiapkan untuk i18n. Sejumlah teks komponen masih berbahasa Indonesia langsung.

## Pembaruan 2.1

1. Basis revisi adalah arsip DailyHub 2.0.0. Struktur monorepo, nama database, rute, sumber data API dan penyimpanan di browser dipertahankan. Kunci IndexedDB dan localStorage yang ada tetap digunakan. Tidak ada perintah reset atau penggantian database pada pembaruan. Uji kompatibilitas menggunakan salinan data sintetis.
2. Tabel Dexie versi 1 tetap menggunakan rows dengan indeks id dan kind serta prefs. Perluasan skema bersifat aditif. Rekaman lama tanpa position, quadrant, related pada transaksi dan folderOrder tetap lolos validasi. Data lama dibaca dalam urutan semula. Saat pengguna menyusun item, indeks posisi mulai dari nol disimpan bersama nilai lainnya. Isi entri API tersimpan sebagai dokumen tervalidasi sehingga tidak memerlukan perubahan kolom SQL. Gunakan server dan web dari versi yang sama agar skema lama tidak membuang properti baru.
3. Daftar transaksi menyimpan jenis di query rute hash. Kueri kosong memuat seluruh periode. Periode, pencarian, filter dan urutan aktif dipakai bersama selama berpindah jenis. Ringkasan menjumlahkan sen pada semua hasil sebelum paginasi. Nilai transfer adalah nominal yang berpindah antar dompet dan tidak mengubah arus kas bersih.
4. Posisi dompet, kategori, subkategori, anggaran, target, tugas serta catatan disimpan pada entri. Urutan butir disimpan dalam daftar saat formulir disimpan. Pengurutan TipTap memindahkan node beserta formatnya. Widget dan folder tidak mempunyai tabel tersendiri. Indeks pada prefs.order dan prefs.folderOrder menjadi posisi permanen supaya tidak ada dua sumber urutan.
5. Tampilan memproyeksikan pemindahan sebelum respons API. Jika permintaan ditolak, tampilan kembali ke data tersimpan. Undo dan redo berlaku pada sesi aktif. Urutan daftar tugas berlaku juga di Kanban dan matriks. Seret kartu ke kolom lain untuk mengubah status. Pemilihan kuadran manual mempertahankan tenggat dan prioritas. Kembali ke perhitungan otomatis lewat pengaturan Kuadran pada formulir tugas. Catatan yang diseret melintasi kelompok sematan mengikuti status sematan tujuannya.
6. Daftar memakai sensor dnd-kit. Kalender jam mempertahankan pointer capture yang mengubah koordinat menjadi menit dengan presisi 5 atau 15 menit, termasuk saat mengubah durasi. Kontrol papan ketik terpisah menjaga navigasi hari. Kegiatan berulang atau lintas hari tetap memakai dialog untuk menentukan cakupan dan memeriksa waktu.
7. Kolom terkait tetap tunggal sesuai kontrak data. Combobox memuat hasil bertahap agar dokumen panjang tidak membuat puluhan ribu node saat dibuka. Tag dan folder menerima entri baru. Judul transaksi dapat dikosongkan agar input cepat versi lama tetap berfungsi. Nilai terakhir dompet serta kategori dipisahkan menurut ID pengguna. Angka ribuan menggunakan titik dan pecahan menggunakan koma.
8. Warna komponen berasal dari token CSS. Warna pilihan pengguna dan metadata aset statis dipertahankan. Skrip tema eksternal di head dijalankan sebelum React sehingga tetap sesuai dengan CSP yang membatasi skrip ke origin sendiri. Mode awal mengikuti sistem. Preferensi akun dikonfirmasi setelah hidrasi. Favicon dan warna bilah peramban mengikuti tema, sedangkan tampilan layar pembuka aplikasi terpasang juga ditentukan oleh sistem operasi.

## Dev dan pemulihan akun 2.1

Peluncur memeriksa port sebelum generate dan migrasi. Vite memakai strictPort dan berbagi proses dengan pengendali dev. Fastify adalah anak Node dengan IPC. Ctrl+C, penutupan IPC dan dev:stop menutup layanan. Pipa kontrol dibedakan menurut pengguna dan direktori sehingga proyek lama tetap berjalan. Diagnosis DailyHub memakai pnpm run doctor karena nama doctor dicadangkan pnpm.

Migrasi 002-recovery menambah tabel serta indeks dalam transaksi yang sama dengan catatan migrasi. Digest SHA-256 dari rahasia acak tersimpan terpisah dari data buku. Penggunaan kode, perubahan hash Argon2id, pencabutan sesi dan audit bersifat atomik. Reset lokal mencabut seluruh kode. Reset melalui kode menghabiskan kode tersebut serta membatalkan token surel. Kebijakan sandi baru tidak menghalangi login dengan sandi lama.

Pengujian menggunakan direktori sementara unik. Vitest membersihkannya sesudah worker keluar agar handle SQLite Windows telah dilepas. Konfigurasi Vite membaca port tanpa mengubah NODE_ENV build produksi sehingga service worker tetap terdaftar.
