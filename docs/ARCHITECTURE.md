# Arsitektur DailyHub

## Rencana kerja

1. Tetapkan kontrak, skema, kepemilikan halaman dan token desain.
2. Siapkan workspace, Prisma, API, autentikasi serta kerangka klien.
3. Integrasikan buku transaksi, anggaran dan tabungan.
4. Integrasikan kalender, kalender keuangan dan pengulangan.
5. Integrasikan catatan, tugas dan pencatatan fokus.
6. Satukan ringkasan, pertukaran berkas, pengaturan dan PWA.
7. Siapkan operasi VPS, CI, pemulihan dan panduan.
8. Audit duplikasi, keamanan, aksesibilitas, pengujian dan pengemasan.

## Jalur data

Browser React → /api satu origin → rute Fastify → pengendali → layanan → repositori Prisma → PostgreSQL atau SQLite. Kontrak dan fungsi domain tinggal di packages/shared. Server merupakan sumber data utama. TanStack Query menangani sesi dan hidrasi, Dexie menjadi salinan lokal untuk pembacaan luring. Zustand mengelola antarmuka. Penulisan memerlukan server untuk mencegah konflik diam-diam.

## Model relasional

| Model | Kunci dan aturan |
| --- | --- |
| User | UUID, surel unik, hash Argon2id, zona IANA, preferensi, revisi monoton, penanda pemilik tunggal |
| Session | ID sesi, pemilik, hash refresh, kedaluwarsa dan pencabutan |
| Entry | Kunci komposit pemilik dan ID lokal, jenis, isi tervalidasi, teks pencarian, waktu UTC dan waktu hapus |
| Audit | ID, pemilik, waktu, operasi, jumlah objek tanpa catatan pribadi |
| Migration | Nama migrasi dan waktu penerapan |

Satu perintah dapat mengubah banyak entri. Pemeriksaan revisi, mutasi dan audit terjadi di transaksi yang sama. Batas pengguna ditentukan server dari sesi. Profil, ID dan zona waktu pihak lain tidak dipakai untuk otorisasi.
