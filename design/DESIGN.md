# Panduan Desain DailyHub

> **Fungsi dokumen ini:** Acuan tampilan visual DailyHub — identitas, palet warna, tipografi, bento grid, batas kartu, pop-up transparan, animasi, dan tata letak setiap halaman.
> Untuk cara kerja sistem, API, database, dan alur fitur, lihat [`docs/SYSTEM.md`](../docs/SYSTEM.md).

---

## Daftar Isi

1. [Aturan Utama & Karakter](#1-aturan-utama--karakter)
2. [Sistem Warna](#2-sistem-warna)
3. [Tipografi](#3-tipografi)
4. [Bento Grid, Jarak & Border](#4-bento-grid-jarak--border)
5. [Navigasi & Header](#5-navigasi--header)
6. [Komponen UI & Glassmorphism](#6-komponen-ui--glassmorphism)
7. [Animasi & Transisi](#7-animasi--transisi)
8. [Panduan Tata Letak per Halaman](#8-panduan-tata-letak-per-halaman)
9. [Branding & Metadata](#9-branding--metadata)

---

## 1. Aturan Utama & Karakter

### Aturan Utama
1. **Jangan merusak logika sistem:** Perubahan tampilan tidak boleh mengubah kontrak API, skema database, validasi, maupun perilaku fitur yang tercatat di `docs/SYSTEM.md`.
2. **Jika ada bentrokan:** Pertahankan fitur yang berjalan di `docs/SYSTEM.md` dan konfirmasi ke pemilik sebelum membuang atau mengubahnya.
3. **Gunakan data asli:** Data contoh di mockup (`design/screen/`) hanya referensi visual dan tidak boleh masuk ke kode produksi.

### Batas Penerapan Referensi
- Gunakan referensi Kampus Berdampak hanya untuk **ukuran dan posisi logo beserta nama aplikasi di sidebar**, **tipografi di kedua tema**, dan **warna antarmuka mode gelap**.
- Pertahankan logo asli, ejaan `DailyHub`, seluruh teks antarmuka, data pengguna, navigasi, urutan widget pilihan pengguna, dan perilaku fitur sesuai `docs/SYSTEM.md`. Konten dan identitas kampus tidak digunakan.
- Mode terang tetap memakai palet yang ada. Saat tema `Ikuti sistem` aktif, gunakan palet sesuai tema perangkat.

### Karakter Produk
- **Nuansa:** Aplikasi harian pribadi yang jelas, tenang, berkarakter, dan terasa dibuat dengan sengaja — tanpa hiasan berlebihan, emoji, atau ilustrasi dekoratif.
- **Bahasa & Format:** Bahasa Indonesia. Format mata uang: `Rp4.250.000` (tanpa spasi setelah `Rp`, pemisah ribuan titik).

---

## 2. Sistem Warna

### 2.1 Proporsi Identitas
- **Mode terang:** Pertahankan proporsi 75% netral, 20% Ultramarine Blue (`#3670FF`), dan 5% Golden (`#F9D601`). Indikator menu aktif, detail logo, ikon saldo, target tabungan, catatan disematkan, prioritas sedang, tanggal hari ini, dan progres timer tetap memakai aksen yang ada.
- **Mode gelap:** Gunakan latar navy pekat, kartu dan topbar sedikit lebih terang, serta garis pemisah abu-abu kebiruan. Biru solid menandai menu aktif, tab terpilih, dan tombol utama. Gunakan gradasi biru hanya pada kartu saldo utama. Pertahankan warna asli logo dan pakai emas lembut untuk penanda khusus DailyHub.

### 2.2 Permukaan & Teks

| Peran | Mode Terang | Mode Gelap |
| --- | --- | --- |
| Latar halaman | `#F5F7FC` | `#0B1220` |
| Sidebar | `#FFFFFF` | `#0F172B` |
| Header / Topbar | `#FFFFFF` | `#101B2E` |
| Kartu | `#FFFFFF` | `#101B2E` |
| Permukaan terangkat | `#FFFFFF` | `#1B273F` |
| Permukaan hover | `#E7EEFB` | `#22314A` |
| Teks utama | `#101C35` | `#F1F5F9` |
| Teks sekunder | `#52617B` | `#A8B6CC` |

Pada mode gelap, gunakan `#CBD5E1` untuk label menu biasa dan `#94A3B8` untuk keterangan, placeholder, judul grup, dan sumbu grafik. Gunakan warna tersebut pada opasitas penuh.

### 2.3 Aksen, Border & Semantik

| Peran | Mode Terang | Mode Gelap |
| --- | --- | --- |
| Primary / Ultramarine | `#3670FF` (hover `#2459DC`) | `#2563EB` (hover `#1D4ED8`) |
| Teks aksen primer | `#2456CB` | `#6EA0FF` |
| Golden accent | `#F9D601` (teks `#886700`, latar `#FFF8D6`) | `#FDBA74` (latar `rgba(253,186,116,0.10)`) |
| Subtle border | `rgba(54, 112, 255, 0.12)` | `#263144` |
| Card border | `rgba(54, 112, 255, 0.16)` | `#2B3443` |
| Interactive border | `rgba(54, 112, 255, 0.42)` | `#64748B` |
| Hover border | `rgba(54, 112, 255, 0.65)` | `#94A3B8` |
| Focus ring | `#3670FF` | `#6EA0FF` |
| Kartu saldo utama | `linear-gradient(125deg, #174BC7, #285DE0, #163FA9)` | `linear-gradient(110deg, #1E3A8A, #2563EB)` |
| Pemasukan (teks, tanda `+`) | `#2456CB` | `#6EA0FF` |
| Pengeluaran / Transfer | `#101C35` | `#F1F5F9` |
| Bahaya / Error / Lewat tenggat | `#C9363B` | `#FF8A8F` |

> **Warna semantik:** Pertahankan arti warna kategori dan status di `docs/SYSTEM.md`. Gunakan merah untuk aksi hapus, kesalahan, batas terlampaui, dan tenggat terlewat. Jangan mewarnai semua pengeluaran dengan merah.

### 2.4 Aturan Kontras
- Di mode gelap, gunakan teks dan ikon putih (`#FFFFFF`) pada tombol utama, menu terpilih, dan tab aktif. Kartu saldo memakai teks putih dengan ikon saldo beraksen emas. Di atas navy, ikuti hierarki teks pada bagian 2.2.
- Di mode terang, gunakan teks gelap `#101C35` pada emas solid dan `#886700` pada latar `#FFF8D6`. Di mode gelap, pasangkan `#FDBA74` dengan latar `rgba(253,186,116,0.10)`.
- Gunakan border tipis `1px` pada kartu dan garis pemisah. Gunakan aksen biru terang untuk tautan, progres, dan fokus keyboard. Periksa kontras teks biasa minimal `4,5:1` pada semua permukaan mode gelap, termasuk panel di atas efek blur.

---

## 3. Tipografi

### 3.1 Keluarga Font
Gunakan **Plus Jakarta Sans** untuk semua teks DailyHub di desktop dan HP, dalam mode terang maupun gelap. Pilihan ini mendekati bentuk huruf pada referensi. Nama font asli tidak dapat dipastikan dari gambar saja.

- Muat bobot `400`, `500`, `600`, `700`, dan `800` dari aset lokal. Gunakan gaya miring asli untuk isi editor yang diformat miring. Hindari penebalan sintetis.
- Tetapkan `--font-ui: "Plus Jakarta Sans", system-ui, sans-serif` pada token global. Gunakan `font-family: var(--font-ui)` pada halaman utama dan akar portal. Pastikan kontrol formulir, tombol, dialog, menu, editor, tooltip, legenda, serta teks SVG/Recharts mewarisi keluarga yang sama.
- Entri tipografi di bagian 1.2 `docs/SYSTEM.md` mencatat font implementasi sebelumnya. Untuk perubahan visual ini, gunakan keluarga font dan skala berikut.

### 3.2 Skala Teks
Ukuran berikut berlaku pada zoom browser 100%. Kolom terakhir menunjukkan tinggi baris. Gunakan satuan `rem` yang setara agar teks mengikuti preferensi ukuran browser.

| Peran | Ketebalan | Ukuran | Tinggi baris |
| --- | --- | --- | --- |
| Saldo utama pada kartu bergradasi | ExtraBold `800` | `30px` | `36px` |
| Judul halaman / sapaan Dashboard | ExtraBold `800` | `24px` | `32px` |
| Nominal pemasukan, pengeluaran & ringkasan | Bold `700` | `20px` | `28px` |
| Judul kartu, panel, dialog & bagian | Bold `700` | `18px` | `24px` |
| Nama `DailyHub` di sidebar | ExtraBold `800` | `16px` | `20px` |
| Teks pendukung pada kartu saldo utama | Medium `500` | `16px` | `24px` |
| Menu aktif, tombol utama & tab terpilih | Bold `700` | `14px` | `20px` |
| Menu biasa, tombol sekunder, tab, nama item, nominal daftar & label form | SemiBold `600` | `14px` | `20px` |
| Tanggal, kontrol topbar, isi tabel & nilai input | Medium `500` | `14px` | `20px` |
| Paragraf, deskripsi, isi catatan & placeholder | Regular `400` | `14px` | `21px` |
| Label grup sidebar & label ringkas kartu saldo | Bold `700` | `12px` | `16px` |
| Badge, chip, pintasan, legenda & persentase kecil | SemiBold `600` | `12px` | `16px` |
| Metadata, teks bantuan, keterangan, tanggal kecil & sumbu grafik | Regular `400` | `12px` | `16px` |

### 3.3 Penerapan
- Gunakan `letter-spacing: -0.02em` pada judul halaman dan saldo utama, `-0.01em` pada judul kartu, dan `normal` pada teks isi. Label grup sidebar memakai `0.06em` dan `text-transform: uppercase` lewat CSS. Pertahankan kapitalisasi asli nama produk, menu, dan konten pengguna.
- Gunakan `font-variant-numeric: tabular-nums` dan `white-space: nowrap` untuk nominal dan waktu. Saat ruang menyempit, izinkan baris kontrol membungkus sebelum nominal terpotong. Pertahankan format rupiah dan waktu DailyHub.
- Teks terkecil `12px`. Pada HP, gunakan `16px` untuk input yang dapat disunting. Pertahankan format tebal, miring, dan hierarki heading dalam catatan tanpa mengubah dokumen yang disimpan.
- Terapkan skala yang sama pada halaman autentikasi, keadaan kosong, pesan galat, notifikasi, modal, dan drawer. Untuk kode pemulihan, gunakan keluarga font yang sama dengan jarak huruf `0.06em` dan pertahankan karakter aslinya.

---

## 4. Bento Grid, Jarak & Border

### 4.1 Susunan Kartu Responsif
Gunakan **bento grid** untuk mengelompokkan informasi yang saling berkaitan. Kartu utama mendapat ruang lebih luas, kartu pendamping lebih ringkas. Sejajarkan tepi kiri dan kanan grid dengan judul halaman serta baris kontrol. Gunakan satu garis awal yang sama untuk judul, isi, dan footer di dalam setiap kartu.

Tentukan jumlah kolom berdasarkan **lebar area konten yang tersedia** setelah ruang sidebar dan padding halaman dikurangi. Hitung ulang saat sidebar diciutkan. Ambang navigasi HP tetap mengikuti bagian 5.

| Lebar area konten | Kolom | Jarak antarkartu | Padding kartu | Pasangan utama + pendamping |
| --- | --- | --- | --- | --- |
| Mulai `1080px` | 12 | `16px` | `20px` | 8 + 4 kolom |
| `720px` hingga di bawah `1080px` | 8 | `16px` | `16px` | 4 + 4 kolom |
| Di bawah `720px` | 4 | `12px` | `16px` | Masing-masing 4 kolom, ditumpuk |

- Gunakan CSS Grid dengan `repeat(var(--grid-columns), minmax(0, 1fr))` dan nilai `--grid-columns` sesuai tabel. Atur `gap` pada kontainer grid. Pakai `min-width: 0` pada isi kartu, `box-sizing: border-box`, dan `align-items: stretch`. Hindari penambahan margin di sisi kartu yang sudah memiliki jarak dari grid.
- Biarkan tinggi baris mengikuti isi terpanjang pada baris itu. Ratakan bagian bawah kartu yang berdampingan. Gunakan ruang fleksibel sebelum footer jika ada. Jangan menyamakan tinggi seluruh baris atau memotong isi untuk mengejar simetri.
- Pertahankan urutan baca, fokus keyboard, dan hasil seret pengguna. Isi ulang baris sesuai urutan setelah suatu widget disembunyikan. Jika satu widget tersisa di baris terakhir, gunakan lebar penuh. Hindari `grid-auto-flow: dense` yang dapat mengubah urutan visual.
- Pertahankan satu panel lebar penuh untuk tabel, editor, kalender, dan daftar virtual. Gunakan grid pada ringkasan di sekitarnya. Jika tabel atau Kanban memerlukan gulir horizontal, batasi gulir pada kontainer tersebut.

### 4.2 Garis Tepi & Sudut
Gunakan token warna bagian 2.3 untuk kedua tema. Ukur seluruh jarak dengan kelipatan `4px`.

| Elemen | Garis & radius | Perataan |
| --- | --- | --- |
| Kartu dan panel solid | `1px` Card border, radius `12px` | Satu garis luar. Hindari bingkai kedua yang mengelilingi seluruh isi. |
| Baris tabel, daftar, dan sel kalender | `1px` Subtle border | Beri satu pemisah di antara dua elemen. Hilangkan garis terakhir jika bertemu bingkai luar. |
| Tombol dan input berbingkai | `1px` Interactive border, radius `8px` | Sejajarkan tinggi kontrol dalam satu baris. Hover mengubah warna garis tanpa mengubah ketebalan. |
| Fokus keyboard | Outline `2px` Focus ring, jarak `2px` | Tampilkan di luar kontrol tanpa menggeser grid. Jangan memotong outline di tepi panel. |
| Pop-up dan modal | `1px` sesuai bagian 6.2, radius `16px` | Jarak dalam `20px` di desktop dan `16px` di HP. Header, isi, dan tombol memakai garis tepi yang sama. |
| Dropdown dan popover | `1px` Card border, radius `12px` | Padding luar `8px`. Sejajarkan dengan sisi tombol pemicu yang paling dekat. |

### 4.3 Detail Kartu & Pegangan Seret
- Gunakan jarak `8px` antara ikon dan label, `12px` antara elemen terkait, serta `16px` antarbagian. Saat judul panjang, izinkan teks membungkus dan pertahankan ruang tombol aksi di kanan.
- Pada kartu yang dapat diseret, sejajarkan pegangan (*grip*) dengan tombol aksi di header. Gunakan ikon garis Lucide `16px` di dalam area sentuh minimal `44 × 44px`. Sisakan ruang sejak awal agar posisi judul tidak meloncat saat pegangan ditampilkan.
- Saat diseret, pertahankan tempat kartu dengan garis putus-putus `1px` dan radius yang sama. Sorot tujuan dengan outline biru. Setelah dilepas, kembalikan border asli sesuai bagian 7.5.
- Kartu tetap solid. Mode terang memakai permukaan putih dengan bayangan tipis. Mode gelap memakai `#101B2E` dengan border `#2B3443`. Pertahankan gradasi khusus kartu saldo dan hindari efek cahaya di sekeliling panel.

---

## 5. Navigasi & Header

- **Sidebar (Desktop):**
  - **Identitas:** Letakkan logo asli DailyHub di kiri atas dengan ukuran `48 × 48px`, jarak kiri `16px`, dan jarak atas `20px`. Pertahankan proporsi dan warna aset (`object-fit: contain`, `flex-shrink: 0`).
  - **Nama aplikasi:** Letakkan `DailyHub` di kanan logo dengan jarak `10px`, rata tengah vertikal, satu baris, ukuran `16px/20px`, bobot `800`. Pakai warna teks utama sesuai tema. Jangan menambahkan subjudul, slogan, atau baris identitas baru.
  - **Urutan:** Setelah blok identitas, pertahankan grup `Utama` dengan `Dashboard`, `Keuangan`, `Kalender`, `Catatan & Tugas`, dan `Kesehatan` sesuai statusnya di `docs/SYSTEM.md`. Grup `Alat` berisi `Quick Utilities`. Bagian bawah tetap memuat `Pengaturan` dan menu akun.
  - **Saat diciutkan:** Pusatkan logo di ruang yang tersedia dengan ukuran maksimal `48px`. Sembunyikan teks secara visual dan pertahankan nama aksesibel `DailyHub`. Lebar sidebar dan cara menciutkannya tetap mengikuti aplikasi.
  - **Menu aktif:** Mode terang mempertahankan garis Golden `#F9D601` di kiri dan teks `#2456CB`. Mode gelap memakai latar biru solid `#2563EB` dengan ikon dan teks putih, tanpa garis emas. Pertahankan ukuran, radius, dan area klik item yang ada.
- **Topbar:** Mempertahankan seluruh kontrol sistem — ciutkan sidebar, tanggal hari ini, pencarian (`Ctrl K`), tema cepat, pengingat, kunci PIN (jika aktif), tombol utama `Tambah`, dan menu akun (HP).
- **Layar HP (`≤ 760px`):** Pertahankan logo dan avatar di topbar serta *bottom navigation* sesuai sistem. Ukuran logo sidebar desktop tidak diterapkan pada topbar HP.

---

## 6. Komponen UI & Glassmorphism

### 6.1 Komponen Standar
- **Tombol Utama:** Biru solid sesuai tema (terang `#3670FF`, gelap `#2563EB`), teks putih.
- **Tombol Sekunder:** Latar mengikuti kartu dan border sesuai tema. Pada mode gelap, gunakan permukaan terangkat untuk dropdown dan menu akun.
- **Tab:** Item aktif mengikuti warna tombol utama. Saat gelap, gunakan `#1B273F` untuk latar kelompok tab.
- **Badge Prioritas:**
  - `Tinggi` → Navy `#101C35` teks putih (gelap: `#F1F5F9` teks `#101C35`).
  - `Sedang` → Golden lembut (`#FFF8D6` teks `#886700`; gelap: `rgba(253,186,116,0.10)` teks `#FDBA74`).
  - `Rendah` → Permukaan netral halus.
- **Progress Bar:** Biru di mode terang. Di mode gelap gunakan isian `#6EA0FF` pada jalur `#1B273F`. Pertahankan aksen emas untuk Target Tabungan dan merah untuk anggaran terlampaui. Status khusus mengikuti aturan fitur.
- **State UI:** Kondisi kosong (*empty state*), memuat (*loading*), dan galat (*error*) wajib mengikuti token warna & tipografi di atas.

### 6.2 Glassmorphism pada Pop-up & Modal
Gunakan **kaca buram tipis** pada panel mengambang seperti `Tambah`, pencarian `Ctrl K`, formulir transaksi, editor catatan, dialog konfirmasi, dan impor/ekspor. Warna halaman di belakangnya masih tampak samar. Tulisan, ikon, dan kontrol di dalam panel tetap tajam.

| Properti | Mode terang | Mode gelap |
| --- | --- | --- |
| Latar panel | `rgba(255, 255, 255, 0.92)` | `rgba(16, 27, 46, 0.90)` |
| Garis luar | `1px solid rgba(54, 112, 255, 0.20)` | `1px solid rgba(203, 213, 225, 0.20)` |
| Efek di belakang panel | `blur(16px) saturate(115%)` | `blur(16px) saturate(110%)` |
| Bayangan panel | `0 16px 48px rgba(16, 28, 53, 0.16)` | `0 16px 48px rgba(0, 0, 0, 0.32)` |
| Lapisan peredup di belakang modal | `rgba(11, 18, 32, 0.28)` | `rgba(3, 7, 18, 0.48)` |
| Latar solid pengganti | `#FFFFFF` | `#101B2E` |

- **Panel:** Terapkan transparansi melalui `background-color` dan blur melalui `backdrop-filter` pada permukaan panel di `fields.css`. Pada kondisi terbuka, pertahankan `opacity: 1` untuk kontainer dan seluruh isi. Gunakan permukaan solid pada input, daftar pilihan, serta tombol agar teks mudah dibaca.
- **Latar:** Gunakan satu lapisan peredup untuk dialog yang memblokir halaman. Untuk popover kecil di luar modal, gunakan efek kaca tanpa peredup layar dan radius sesuai bagian 4.2. Jika popover dibuka di dalam modal, gunakan latar solid agar blur tidak bertumpuk.
- **Batas efek:** Sidebar, topbar, menu akun, dropdown standar, drawer, kartu, dan tabel tetap solid. Dialog PIN, kode pemulihan, dan panel yang menampilkan rahasia juga selalu solid. Pertahankan gerak masuk dan keluar sesuai bagian 7.6.
- **HP:** Kurangi blur menjadi `10px`. Sisakan jarak minimal `16px` dari tepi layar dan batasi tinggi panel sesuai ruang yang terlihat. Jika formulir panjang, gulirkan bagian isi agar judul, tombol tutup, dan aksi utama tetap terjangkau.

### 6.3 Keterbacaan & Pemeriksaan Tampilan
- Gunakan warna solid pengganti sebagai gaya dasar. Aktifkan kaca hanya jika `backdrop-filter` didukung. Kembali ke latar solid saat `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, atau `forced-colors: active` berlaku. Pada mode warna paksa, ikuti warna sistem.
- Buka pop-up di atas kartu saldo biru, grafik, dan tabel padat pada kedua tema. Pastikan teks biasa memiliki kontras minimal `4,5:1`. Jika tulisan di belakang mengganggu, tingkatkan kepekatan panel atau gunakan latar solid.
- Periksa grid pada lebar konten `320px`, `719px`, `720px`, `1079px`, `1080px`, dan `1440px`. Ulangi saat sidebar diciutkan, widget disembunyikan, atau judul panjang. Pastikan tepi sejajar, jarak seragam, tanpa garis ganda, tumpang tindih, maupun gulir horizontal pada halaman.

---

## 7. Animasi & Transisi

Gerak di DailyHub membantu pengguna melihat **apa yang berubah**. Saat pengguna menyelesaikan tugas, tanda centang langsung muncul, lalu daftar merapat ke ruang yang kosong. Judul halaman, sidebar, dan kartu lain tetap tenang.

### 7.1 Prinsip Gerak
- Beri respons sejak klik atau sentuhan pertama. Pengguna tetap bisa mengetik, berpindah halaman, atau membatalkan tindakan saat transisi berjalan.
- Animasikan hanya bagian yang berubah. Hindari pantulan, putaran dekoratif, efek paralaks, dan animasi masuk yang berulang saat data disegarkan.
- Gunakan gerak yang sama di kedua tema. Pada HP, kurangi jarak perpindahan halaman dan hindari efek yang bergantung pada hover.

### 7.2 Durasi & Kurva Gerak
Nilai berikut berlaku untuk CSS dan JavaScript. Gunakan kurva **masuk** `cubic-bezier(0.22, 1, 0.36, 1)` agar respons awal cepat lalu melambat. Gunakan kurva **perubahan** `cubic-bezier(0.4, 0, 0.2, 1)` saat elemen berpindah posisi dan kurva **keluar** `cubic-bezier(0.4, 0, 1, 1)` saat elemen ditutup.

| Interaksi | Durasi | Perubahan visual |
| --- | --- | --- |
| Tombol ditekan | 120 ms | Skala `1 → 0.97 → 1` |
| Hover kartu interaktif | 160 ms | Naik `2px`, bayangan sedikit menguat |
| Dropdown / popover | 160 ms | Opasitas `0 → 1` dan bergeser `4px` dari pemicu |
| Tab, centang & progres | 180 ms | Penanda berpindah atau isian menyesuaikan nilai |
| Modal / drawer | 220 ms masuk, 160 ms keluar | Modal membesar dari `0.98`, drawer masuk `12px` dari tepi |
| Sidebar | 260 ms | Panel dan ruang konten berubah serempak |
| Halaman | 280 ms | Konten muncul sambil naik `8px` di desktop atau `4px` di HP |
| Widget Dashboard | 220 ms per widget | Muncul bergiliran dengan jeda `50 ms`, maksimal 3 widget awal |
| Ganti tema | 280 ms | Warna lama beralih lembut ke warna baru |
| Grafik | 600 ms | Garis atau bidang muncul bertahap |
| Nominal saldo | 700 ms | Angka bergerak dari nilai terakhir ke nilai baru |

### 7.3 Perpindahan Halaman
- Saat berpindah antara Dashboard, Keuangan, Kalender, Catatan & Tugas, Kesehatan, dan Quick Utilities, ganti penanda menu aktif seketika. Gerakkan hanya area konten utama. Saat widget Dashboard muncul bergiliran, tampilkan kerangka halaman langsung agar gerak tidak bertumpuk. Topbar dan navigasi tetap di tempat.
- Saat mengganti periode, filter, atau tab, cukup perbarui isi panel terkait. Pertahankan fokus pencarian, posisi gulir, dan isi formulir sesuai perilaku halaman.
- Jika pengguna memilih tujuan lain sebelum gerak selesai, langsung tampilkan tujuan terbaru tanpa menunggu antrean transisi.

### 7.4 Sidebar & Navigasi
- Saat sidebar diciutkan, pudarkan nama aplikasi dan label sebelum ruang teks menyempit. Saat dibuka, munculkan kembali label setelah ruangnya cukup. Ikon dan logo tetap proporsional.
- Pada HP, tandai menu aktif melalui warna ikon dan teks. Jangan menggeser bilah navigasi bawah. Pada tab internal, geser penanda aktif tanpa mengubah lebar label.

### 7.5 Kartu & Widget
- Saat Dashboard pertama kali dibuka, tampilkan sapaan dan kontrol periode segera. Beri jeda pendek hanya pada tiga widget pertama yang terlihat sesuai urutan pengguna. Widget lain langsung tersedia.
- Saat widget diseret, biarkan kartu mengikuti penunjuk. Setelah dilepas, kartu di sekitarnya merapat sekali. Saat pengguna menyembunyikan widget, pertahankan posisi gulir.
- Kartu informasi statis tetap diam saat disorot. Efek naik hanya berlaku untuk kartu yang seluruh permukaannya dapat diklik.

### 7.6 Modal, Drawer & Dropdown
- Buka modal dari tengah dengan perubahan skala dan opasitas. Pudarkan lapisan latar secara bersamaan. Pertahankan kekuatan blur yang ditentukan di bagian 6.2 selama transisi.
- Buka drawer dari sisi tempatnya menempel. Dropdown muncul dari arah tombol pemicu, termasuk saat menu terbuka ke atas. Saat ditutup, balikkan arah gerak.
- Saat formulir gagal disimpan, pertahankan input dan tampilkan pesan di dekat kolom yang perlu diperbaiki. Hindari mengguncang seluruh dialog.

### 7.7 Tombol & Umpan Balik
- Tombol memberi respons tekan singkat. Indikator fokus keyboard langsung terlihat. Saat menyimpan, pertahankan lebar tombol dan tampilkan status proses yang sudah tersedia.
- **Catatan & Tugas** — Perbarui tanda centang segera. Jika filter menyembunyikan tugas selesai, rapatkan baris setelah perubahan diterima. Timer fokus tetap jelas tanpa efek berdenyut setiap detik.
- **Kalender** — Sorot tanggal atau rentang aktif. Kegiatan yang sedang dipindah atau diubah durasinya harus mengikuti penunjuk tanpa jeda.
- **Kesehatan & Quick Utilities** — Saat porsi berubah, sesuaikan isian progres tanpa menggerakkan halaman. Saat memproses berkas, tunjukkan progres sesuai data proses yang tersedia.

### 7.8 Angka, Grafik & Privasi
- Tampilkan saldo pertama langsung dari data valid. Saat saldo berubah, gerakkan angka dari nilai sebelumnya. Jika pengguna memilih sembunyikan saldo, langsung tampilkan `Rp •••••••` dan hentikan gerak. Saat dibuka kembali, tampilkan nilai akhir secara langsung.
- Tampilkan sumbu, legenda, label, dan tooltip tanpa menunggu animasi grafik. Gerakkan seri data sekali ketika pertama terlihat. Saat periode berubah, perbarui grafik tanpa mengulang animasi masuk seluruh kartu.
- Bedakan data kosong dari angka nol. Pertahankan format rupiah, posisi digit, dan ukuran kartu saat nilai berubah.

### 7.9 Pengguliran
Pertahankan gulir bawaan untuk HP, editor catatan, kalender, daftar transaksi, area seret, dropdown, serta isi modal dan drawer. Penghalusan gulir dengan Lenis hanya dipertimbangkan untuk area baca panjang di desktop. Gulir harus segera berhenti saat pengguna membuka dialog atau berpindah halaman.

### 7.10 Memuat & Menampilkan Hasil
- Jika data awal belum tersedia setelah `180 ms`, tampilkan kerangka statis (*skeleton*) sesuai ukuran konten akhir. Tampilkan data segera setelah siap. Jangan menambah waktu tunggu agar efek selesai.
- Saat data disegarkan, pertahankan konten lama jika masih relevan. Tampilkan hasil baru, keadaan kosong, atau pesan galat pada area yang sama.

### 7.11 Pergantian Tema
Alihkan latar, kartu, teks, dan ikon secara serempak. Hindari kilatan putih saat memasuki mode gelap. Pertahankan posisi gulir, modal aktif, dan fokus. Saat aplikasi pertama kali dibuka, langsung gunakan tema yang tersimpan.

### 7.12 Aksesibilitas & Gerak Terbatas
Saat `prefers-reduced-motion: reduce` aktif, tampilkan kondisi akhir seketika, termasuk untuk perubahan warna, angka, grafik, dan navigasi. Gunakan gulir bawaan. Penanda aktif, pesan proses, status simpan, dan fokus keyboard tetap terlihat. Aturan teknis dan pengujian ada di [bagian 7 dokumen sistem](../docs/SYSTEM.md#7-arsitektur-css--komponen-ui).

---

## 8. Panduan Tata Letak per Halaman

### 8.1 Dashboard (`/`)
Mempertahankan seluruh 13 widget dan kontrol di `docs/SYSTEM.md` (filter periode + Kustom, Atur widget, seret urutan, sembunyikan saldo, interval arus kas, menu `...` donat, tautan `Lihat semua`, onboarding akun baru, dan penggabungan kartu kosong).

- **Baris Hero — Ringkasan Saldo (selebar halaman, 1 widget utuh tanpa card-in-card):**
  - **Kartu Saldo (hero):** Gunakan gradasi sesuai bagian 2.3 pada kartu saldo yang sudah ada. Pertahankan ikon saldo beraksen emas, tombol mata, dan chip dompet.
  - **Kartu Pemasukan & Pengeluaran:** Permukaan bersih, *tinted icon badge*, nominal tajam, badge delta, dan metadata transaksi nyata.
  - **Selisih:** Ditampilkan sebagai *pill* semantik.
- **Pembagian kolom Dashboard** mengikuti bagian 4.1. Ringkasan saldo tetap satu widget selebar grid dengan tiga bidang di dalamnya. Pada grid 12 kolom gunakan `6 + 3 + 3` untuk saldo, pemasukan, dan pengeluaran. Pada grid 8 kolom gunakan `8` untuk saldo, lalu `4 + 4` untuk pemasukan dan pengeluaran. Pada grid 4 kolom tumpuk ketiganya sesuai urutan.
- **Pasangan widget bawaan** mengikuti proporsi utama dan pendamping pada bagian 4.1. Sejajarkan batas kolom di semua baris.
  - `Arus kas` dan `Pengeluaran per kategori`.
  - `Tugas prioritas` dan `Anggaran`.
  - `Agenda hari ini` dan `Target tabungan`.
  - Saat pengguna mengubah urutan atau mengaktifkan salah satu dari 6 widget tersembunyi, susun ulang kartu sesuai preferensi tersimpan. Tempatkan widget lebar penuh pada baris tersendiri.
- **Grafik Donat:** Persentase/nominal sesuai pilihan, nama kategori lewat tooltip (ketuk di HP), total kompak di tengah, warna mengikuti data kategori.

### 8.2 Keuangan (`/keuangan/:part?`)
- Header: judul, total saldo, tombol `Tambah` mengikuti tab aktif (`Transaksi`, `Dompet`, `Kategori`, `Anggaran`, `Target Tabungan`, `Hutang & Piutang`).
- Tab `Transaksi`: sub-tab `Semua`, `Pengeluaran`, `Pemasukan`, `Transfer`, pencarian, filter, urutan, ringkasan angka, dan daftar virtual.
- Gunakan bento grid untuk ringkasan angka. Sejajarkan toolbar dan daftar transaksi selebar grid.
- Pop-up transaksi mengikuti bagian 6.2 dan mempertahankan seluruh field sistem tanpa menambah field baru. *(Catatan alur: tukar tunai dengan teman dicatat sebagai `Transfer` ke dompet tunai, bukan pemasukan/pengeluaran.)*

### 8.3 Kalender (`/kalender`)
- Tampilan `Bulan`, `Minggu`, `Hari`, `Agenda`, `Linimasa`. Format 24 jam (`00.00–23.59`), minggu dimulai **Senin**.
- Pertahankan interaksi drag, resize, buat kegiatan dari sel kosong, drop blok tugas, dan warna kategori.

### 8.4 Catatan & Tugas (`/catatan`)
- **Tugas:** Memakai folder dan prioritas (tanpa kolom kategori). Tampilan `Daftar`, `Kanban`, `Eisenhower`; status `Belum mulai`, `Dikerjakan`, `Selesai`; subtugas.
- **Catatan:** Gunakan 3, 2, atau 1 kartu per baris pada grid 12, 8, atau 4 kolom. Pertahankan tombol sematkan (aksen Golden), editor simpan otomatis, arsip & sampah.

### 8.5 Kesehatan (`/kesehatan`)
- Ikuti rancangan dan tahapan di `docs/SYSTEM.md` bagian 4.7 dan 9. Gunakan skala tipografi dan warna tema yang sama untuk ringkasan harian, tab, formulir, dan grafik. Pertahankan arti warna indikator asupan dan tidur. Bentangkan ringkasan harian selebar grid, lalu sejajarkan panel di bawahnya sesuai bagian 4.1.

### 8.6 Quick Utilities (`/utilities/:tool?`)
- Sejajarkan judul setiap kategori dengan pencarian. Gunakan kartu alat yang sama lebar dalam setiap kelompok, masing-masing 4 kolom pada ketiga ukuran grid.
- Pencarian alat di bagian atas, kartu dikelompokkan dalam 4 kategori (diproses 100% di browser):
  - **PDF:** Gabung, Pisah, Kompres, Gambar ke PDF, PDF ke Gambar.
  - **Gambar:** Kompres, Resize/Crop, Ubah format (PNG, JPG, WebP).
  - **Teks:** Snippet (salin satu klik), Penghitung kata, Ubah huruf.
  - **Lainnya:** QR Code, Color Picker, Password Generator.

### 8.7 Pengaturan & Halaman Lain
- **Pengaturan (`/pengaturan`):** Profil & tampilan, akun & keamanan, pengingat, kunci PIN, data & cadangan.
- **Halaman lain:** Masuk, daftar, pulihkan akun, kunci PIN, pencarian (`Ctrl K`), pengingat, timer fokus, dan impor/ekspor mempertahankan susunan fungsionalnya sambil mengikuti warna, font, dan komponen di dokumen ini.

---

## 9. Branding & Metadata

- Nama tampilan produk adalah **DailyHub** (daftar lokasi teks UI ada di `docs/SYSTEM.md` bagian 8.1).
- Warna tema di `apps/web/index.html` (`#f5f7fc`) dan `apps/web/public/manifest.webmanifest` (`background_color: #f5f7fc`, `theme_color: #3670ff`) harus selalu selaras dengan token mode terang.
- Nama teknis internal (header CSRF, nama IndexedDB, cache SW, nama paket `@dailyhub/*`) **tidak boleh diubah** saat melakukan perubahan tampilan.
