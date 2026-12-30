# Rilis mandiri di VPS Ubuntu

Gunakan host Ubuntu 24.04 LTS yang Anda kelola, akun dengan hak menjalankan Docker, 2 vCPU, RAM 4 GB atau lebih untuk kompilasi dan ruang untuk PostgreSQL beserta setidaknya 14 salinan. Periksa kebutuhan riil setelah mengunggah foto. Tidak ada layanan cloud wajib.

## 1. DNS dan jaringan

Buat A untuk subdomain pilihan menuju IP publik VPS. Pasang AAAA hanya jika IPv6 bisa dijangkau. Mulai dengan DNS tanpa proxy. Pastikan port 80 dan 443 TCP bebas dan bisa diakses dari luar. UDP 443 opsional untuk HTTP/3. Batasi SSH pada alamat pengelola dan uji sesi SSH kedua sebelum mengaktifkan firewall. Jangan publikasikan 5432, 3100, 8080 atau 8081. Periksa pula firewall penyedia VPS.

## 2. Docker Engine dan Compose v2

Jika belum tersedia di host Ubuntu bersih, jalankan sebagai administrator melalui sudo.

```sh
sudo apt-get update
sudo apt-get install -y ca-certificates curl unzip openssl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker compose version
```

Langkah berikut mengasumsikan akun yang memiliki akses ke daemon. Bila perlu gunakan sudo untuk setiap perintah docker. Hak ke soket Docker setara dengan hak administrator host.

## 3. Pasang dari ZIP

Kirim ZIP dari komputer ke VPS melalui SCP atau SFTP. Ekstrak ke direktori baru di /opt sehingga terdapat /opt/dailyhub/package.json. Gunakan akun pemilik proyek untuk pengaturan rahasia. Ganti nama domain dan surel contoh dengan milik Anda.

```sh
sudo unzip DailyHub-2.1.0-source.zip -d /opt
sudo chown -R "$(id -u):$(id -g)" /opt/dailyhub
cd /opt/dailyhub
sh deploy/init.sh buku.contoh.id admin@contoh.id
chmod 600 deploy/.env
docker compose -f deploy/docker-compose.prod.yml config --quiet
docker compose -f deploy/docker-compose.prod.yml up -d
```

Skrip init membuat deploy/.env sekali, dengan kata sandi PostgreSQL dan kode pemilik acak. Berkas itu disimpan terpisah dari .env pengembangan. Gunakan direktori khusus produksi tanpa .env di akar atau variabel shell yang menimpa konfigurasi. Jika Compose versi lain memilih lokasi environment berbeda, tambahkan --env-file deploy/.env setelah compose. Jangan bagikan hasil config tanpa --quiet.

Mode awal personal. Salin BOOTSTRAP_CODE dari deploy/.env di terminal tepercaya. Buka domain HTTPS, masukkan nama, surel, kata sandi dan kode. Pendaftaran ditutup setelah satu akun terbentuk. Simpan kode secara aman. Untuk layanan multi-user, atur MODE=multi-user sebelum pendaftaran pertama. Isi INVITE_CODE dengan hasil `openssl rand -hex 24` untuk membatasi pendaftaran. Nilai kosong mengizinkan publik mendaftar. Jangan beralih dari multi-user ke personal tanpa rencana pemindahan akun.

## 4. Verifikasi

```sh
docker compose -f deploy/docker-compose.prod.yml ps
docker compose -f deploy/docker-compose.prod.yml logs --tail=80 api caddy backup
curl -fsS https://buku.contoh.id/health
curl -fsS https://buku.contoh.id/ready
```

Caddy memperoleh dan memperpanjang sertifikat di volume certificates. Rute kesehatan Caddy internal hanya memeriksa proses. Uji akses HTTPS eksternal secara terpisah. API memigrasikan database sebelum mendengarkan koneksi. Pada kondisi normal kedua endpoint mengembalikan JSON dengan ok bernilai true. Uji daftar, login, penyimpanan, unduh JSON dan reload sebelum memakai data asli.

## 5. Backup, salinan luar host, dan uji restore

Container backup membuat dump format kustom saat dimulai dan tiap 24 jam sesudah sukses, lalu menghapus dump berumur sekurang-kurangnya KEEP_DAYS hari (bawaan 14). Saat gagal, ia mencoba kembali tiap 15 menit. Periksa log dan kesehatan container. Volume backups berada di host yang sama. Buat salinan terenkripsi pada host lain secara teratur. Dump memuat data semua akun termasuk hash dan foto. Jangan taruh di web root.

```sh
dc() { docker compose -f deploy/docker-compose.prod.yml "$@"; }
umask 077
file=$(dc exec -T backup sh /opt/ledger/backup.sh)
dc cp "backup:$file" ./salinan.dump
dc exec -T backup sh /opt/ledger/restore.sh "$file" ledger_verifikasi
dc exec -T db psql -U ledger -d ledger_verifikasi -c 'SELECT count(*) FROM "Entry"'
```

Nama database tujuan harus baru. Proses menolak menimpa database aktif maupun database yang sudah ada. Gunakan nama berbeda untuk tiap latihan. Untuk dump dari luar host, salin lewat `dc exec -T backup sh -c 'umask 077; cat > /backups/pemulihan.dump' < salinan.dump`, lalu gunakan /backups/pemulihan.dump sebagai argumen pertama skrip restore. Gunakan dump tepercaya. Periksa jumlah data dan isi sebelum mengalihkan aplikasi.

Untuk pemulihan nyata, hentikan penulisan, cadangkan keadaan terakhir, lalu hentikan caddy dan api melalui `dc stop caddy api`. Pulihkan ke database baru, cabut sesi lama dengan `dc exec -T db psql -U ledger -d ledger_verifikasi -c 'DELETE FROM "Session"'` pada database pemulihan saja. Ganti LEDGER_DB di deploy/.env menjadi ledger_verifikasi, jalankan `dc up -d --wait`, lalu periksa /ready dan masuk kembali. Untuk kembali ke keadaan semula, arahkan LEDGER_DB ke database lama dan ulangi. Jangan menghapus volume. Data baru setelah perpindahan tidak ikut berpindah otomatis.

## 6. Pembaruan versi dan CI

Cadangkan basis data dan deploy/.env sebelum memperbarui. Ekstrak rilis ke folder baru, salin deploy/.env secara aman, lalu dari akar baru jalankan `docker compose -f deploy/docker-compose.prod.yml up -d --build --wait`. Nama proyek dan volume tetap sama. Periksa skema dan catatan rilis sebelum menurunkan versi. Gunakan dump yang sesuai bila skema berubah. Jangan gunakan down -v pada data nyata.

Workflow CI memeriksa kode, dependensi, SQLite, PostgreSQL, browser, dan startup Compose. Untuk rilis opsional melalui GitHub gunakan checkout Git di /opt/dailyhub dengan akses baca ke origin, branch main, direktori bersih, dan stack yang sudah berjalan. Buat environment production dengan persetujuan pemilik dan rahasia SSH_KEY, KNOWN_HOSTS yang sidik jarinya sudah diverifikasi serta DEPLOY_TARGET berupa pengguna@host. Jalankan workflow Rilis VPS secara manual hanya setelah CI hijau. Workflow menolak pembaruan non-fast-forward. ZIP saja tidak mengaktifkan GitHub Actions.

## Pemecahan masalah

| Gejala | Pemeriksaan |
| --- | --- |
| Sertifikat gagal | Periksa DNS A/AAAA, port, jam VPS, alamat ACME, log caddy dan akses keluar ke CA |
| API tidak siap | Periksa log api dan db, kapasitas disk, nama database dan kecocokan sandi dengan volume lama |
| 403 atau login berulang | Gunakan origin HTTPS yang sama, aktifkan cookie dan periksa DOMAIN serta header proxy |
| 409 | Salin perubahan yang belum tersimpan, muat ulang, lalu terapkan kembali |
| 413 | Kurangi foto atau pecah CSV. Permintaan JSON dibatasi 100 MB termasuk enkode |
| Backup tidak sehat | Periksa ruang volume, kredensial dan izin direktori, jalankan backup manual |
| Tampilan versi lama | Tutup seluruh tab dan buka kembali untuk mengaktifkan service worker baru |

