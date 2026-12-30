# Batas perlindungan

Aplikasi mengelola catatan pribadi. Aplikasi tidak menghubungi bank atau memindahkan dana. Operator database dan pemilik host dapat membaca data. Gunakan HTTPS, perangkat tepercaya, enkripsi disk, pembaruan rutin, serta backup terenkripsi di luar host. Peninjauan kode dan tes tidak menjamin keamanan menyeluruh.

## Pemulihan

Simpan sepuluh kode acak 128 bit secara terpisah. Token surel acak 256 bit hanya berlaku 15 menit di multi-user dengan SMTPS. Kiriman berjalan asinkron. Permintaan login, konfirmasi kode, kirim surel dan reset memiliki batas per alamat atau akun dengan jendela 15 menit dan maksimum lima percobaan per jenis, di samping batas IP. Penghitung dalam memori hilang setelah restart. Akses tulis database dan terminal operator memberi kuasa reset lokal. Batasi izin .env dan cadangan. Lihat [panduan pemulihan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Akses

- Argon2id menyimpan hash dengan salt, biaya memori 19.456 KiB, tiga iterasi dan paralelisme satu. Kata sandi harus 12–160 karakter. Simpan di pengelola kata sandi. MFA dan verifikasi kepemilikan surel saat pendaftaran belum tersedia.
- Token acak 256 bit diterbitkan dalam cookie HttpOnly, SameSite Strict, path /api dan Secure pada produksi. Database hanya menyimpan digest SHA-256. Access berlaku 10 menit. Refresh 7 hari, berganti setiap pemakaian. Penggantian kata sandi mencabut semua sesi. Keluar mencabut sesi ini.
- Pendaftaran personal memerlukan kode bootstrap dan slot unik. Dalam multi-user, undangan opsional memakai rahasia bersama yang dapat dirotasi. Gunakan mode terbatas untuk host pribadi.
- Semua operasi data memakai identitas dari sesi. Kunci gabungan owner dan id mencegah pembacaan atau penggantian data akun lain. Login, administrasi CLI dan pembersihan global hanya melakukan operasi sesuai perannya. Perubahan memeriksa revisi di dalam transaksi database dan menghasilkan audit tanpa muatan pribadi.
- Origin tunggal, header X-DailyHub, CORS kredensial dan SameSite membatasi permintaan lintas situs. Proxy dipercaya satu lompatan hanya di balik Caddy. Port API harus privat. Pembatasan bawaan 240 permintaan per menit per IP, 8 untuk setiap rute login, daftar atau ganti kata sandi. Penghitung berada dalam satu proses dan hilang saat restart.
- Helmet, CSP di tepi, sanitasi DOMPurify dan sanitize-html, skema Zod, tipe MIME dan tanda awal berkas struk JPEG, PNG atau WebP (maksimal 5 MB). Pemeriksaan tipe bukan pemindaian malware. Hindari impor berkas tak tepercaya. Permintaan massal dibatasi 100.000.000 byte dan 50.000 entri per perubahan. Batasi kapasitas server dan awasi pemakaian tiap akun.
- Pino mencatat pola rute, status, waktu dan ID permintaan. Tidak mencatat isi, cookie, parameter bebas maupun token. Swagger hanya tersedia di luar produksi. Lakukan audit dependensi lagi pada tanggal rilis.

## Penyimpanan dan pemulihan

Cache Dexie lokal dipisahkan per akun. Tombol Keluar menghapus cache aktif. Saat luring, data yang pernah dimuat bisa dibaca pada profil browser tersebut. Pencabutan sesi jarak jauh tidak dapat menghilangkan salinan perangkat yang terputus. Kunci PIN adalah penghalang antarmuka lokal dengan salt dan PBKDF2. PIN tidak mengenkripsi IndexedDB. Jangan memakai komputer umum. Menghapus data situs akan menghapus PIN dan cache. Masuk ulang untuk memuat salinan server.

Ekspor JSON per akun dapat dienkripsi secara lokal dengan AES-GCM 256, salt acak, IV acak dan PBKDF2 SHA-256 600.000 iterasi. Gunakan frasa unik yang panjang. Tanpa kata sandi cadangan ini tidak dapat dipulihkan. CSV, ICS, JSON biasa dan dump PostgreSQL berupa data yang dapat dibaca. Cadangan per akun tidak menyertakan kredensial, audit dan sesi. Pemulihan penuh menggantikan entri serta preferensi akun, termasuk isi sampah lokal. Simpan ekspor sebelum melakukan penggantian.

Jika ada indikasi kebocoran, batasi akses jaringan, simpan log yang sesuai, rotasi sandi dan kode, cabut sesi, uji pemulihan salinan bersih dan tinjau riwayat. Gunakan hak operator seperlunya. Mengganti POSTGRES_PASSWORD di environment tidak otomatis mengganti sandi dalam volume yang telah diinisialisasi.

