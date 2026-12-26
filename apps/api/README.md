# API

main.ts memuat konfigurasi, membuka koneksi Prisma, menjalankan Fastify dan menutup koneksi saat proses dihentikan. server.ts memasang plugin, validasi dan penanganan error. Rute merujuk pengendali, pengendali menggunakan layanan, repositori membatasi data dengan pemilik dari sesi. domain/storage.ts memisahkan data transport dari representasi uang dan waktu. Jalankan perintah di akar workspace. Baca [kontrak HTTP](../../docs/API.md).
