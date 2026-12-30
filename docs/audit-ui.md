# Audit UI DailyHub (Langkah 0)

> Catatan: Audit ini disusun dari penelusuran langsung kode sumber `apps/web/src`, `apps/api/src`, `packages/shared/src`, dan `package.json`. Koneksi Chrome DevTools (`chrome://inspect/#remote-debugging`) belum aktif saat audit ini dibuat, sehingga verifikasi visual langsung di browser akan dijalankan pada tahap eksekusi per halaman.

---

## Ringkasan Lintas Halaman

- **Komponen `Empty` (`apps/web/src/components/ui/kit.tsx`, `apps/web/src/styles/fields.css`)**:
  - Memakai `min-height: 140px`, ikon `<Inbox size={28} />` di atas teks, dan layout kolom berpusat (`flex-direction: column`). Ini membuat setiap widget/panel kosong memakan ruang vertikal besar.
- **Data demo (`package.json`, `apps/api/src/demo.ts`, `packages/shared/src/seed.ts`)**:
  - Perintah yang ada bernama `pnpm demo:seed` / `pnpm demo:clear` (bukan `pnpm seed:demo`), wajib menyertakan argumen email, dan memuat data 12 bulan (~500+ transaksi) dengan angka yang terlalu seragam/terbagi rata. Belum ada script `pnpm seed:demo` yang memuat 2–3 dompet dan 40–60 transaksi realistis selama 2–3 bulan dengan pengaman non-production.
- **Ketidakkonsistenan token & gaya**:
  - `tokens.css` mendefinisikan `--radius: 6px`, tetapi di beberapa tempat dipakai radius terpisah (`mobile.css` mengubah `--radius: 14px`, `dialog` memakai `18px`, `.nav-item` memakai `10px`, `.pill` memakai `7px`, `.grip` memakai `6px`).
  - `dashboard.css` menimpa `.panel` dengan `background: transparent; border-top: 2px solid var(--line); border-radius: 0;` sementara `content.css` mendefinisikan `.panel` sebagai kartu berborder penuh.
  - `tokens.css` mendefinisikan `--shadow: none` tetapi `controls.css` dan `sort.css` memakai `--overlay`, dan `fields.css` memakai `--shadow-dialog`.

---

## 1. Ringkasan (`/`)

**File terkait:** `apps/web/src/features/dashboard/index.tsx`, `Metrics.tsx`, `Charts.tsx`, `Heatmap.tsx`, `Preview.tsx`, `dashboard.css`, `figures.css`

### a. Area kosong berlebihan
- Pada akun baru/kosong, 7 widget awal (`summary`, `flow`, `categories`, `today`, `tasks`, `budget`, `saving`) tampil semua sekaligus:
  - `Metrics.tsx` menampilkan empat angka `Rp 0` (`Saldo seluruh dompet`, `Pemasukan`, `Pengeluaran`, `Selisih`) beserta tanda `—` berulang ("Tanpa pembanding"), tanpa kartu onboarding checklist (tambah dompet, catat transaksi pertama, buat anggaran, atur kategori).
  - `Flow` (`Arus Kas`) dan `Donut` (`Pengeluaran per Kategori`) masing-masing tetap merender `<Panel>` penuh dengan `.empty` (`min-height: 140px`), padahal saat kosong keduanya bisa diringkas atau digabung menjadi satu baris ringkas.
  - `Agenda Hari Ini`, `Tugas Prioritas`, `Status Anggaran`, dan `Target Tabungan` masing-masing memakan tinggi penuh dengan `<Empty>` + ikon `<Inbox size={28} />`.
  - Karena `Flow` (7 kolom) dan `Donut` (5 kolom) berada di atas `Agenda Hari Ini` dan `Tugas Prioritas`, pada layar laptop/mobile pengguna harus scroll melewati area grafik kosong sebelum melihat agenda dan tugas.
  - `.donut-layout` menetapkan `min-height: 254px` di desktop.

### b. AI slop
- Teks empty state bertele-tele / instruksional generik:
  - `"Hari ini masih kosong. Pilih Tambah untuk membuat kegiatan."`
  - `"Tambahkan transaksi untuk melihat arus kas."`
  - `"Mulai dengan menambahkan target."`
  - `"Catat pengeluaran untuk melihat wawasan."`
  - `"Pilih kotak untuk melihat nominal harian."`
- Ikon `<Inbox size={28} />` muncul di setiap empty state tanpa fungsi, dan `<Lightbulb>` muncul di setiap baris `Wawasan Keuangan`.
- Inkonsistensi penamaan: `widgets.ts` menulis `"Ringkasan saldo"`, `"Arus kas"`, `"Agenda 7 hari"`, `"Tagihan"`, `"Wawasan"`, sedangkan judul `<Panel>` di `dashboard/index.tsx` dan `Charts.tsx` menulis `"Arus Kas"`, `"7 Hari ke Depan"`, `"Jatuh Tempo"`, `"Wawasan Keuangan"`, `"Status Anggaran"`.
- Tanda `—` (em dash) di `Metrics.tsx` (`aria-label="Tanpa pembanding"> —`) muncul berulang kali pada setiap metrik tanpa pembanding.

### c. Fitur rusak/mati
- `AgendaPreview` dan `TrackPreview` serta baris `Tugas Prioritas` dan `5 Pengeluaran Terbesar` dan `Jatuh Tempo` di `dashboard/index.tsx` bersifat statis (`<div className="line">`), tidak bisa diklik untuk membuka/mengedit item terkait (hanya ada tautan `Lihat semua` di header panel).
- Pada `Flow` (`Charts.tsx`), dropdown interval (`Harian`, `Mingguan`, `Bulanan`) disembunyikan jika `from === to` atau diganti teks `<small>Bulanan</small>` jika rentang > 100 hari; state `unit` tetap di-reset saat komponen unmount, dan ketika `rows` kosong dropdown interval tetap muncul meski tidak ada grafik.
- Pada `Donut` (`Charts.tsx`), tombol `<Ellipsis />` (`Ganti persentase atau nominal`) tetap tampil di header panel meskipun `total === 0` (data kosong), sehingga klik tombol tidak menghasilkan perubahan apa pun yang terlihat.

---

## 2. Keuangan (`/keuangan`)

**File terkait:** `apps/web/src/features/finance/index.tsx`, `shared.tsx`, `Form.tsx`, `TxDetails.tsx`, `Exchange.tsx`

### a. Area kosong berlebihan
- Saat belum ada transaksi, `.tx-stats` tetap menampilkan blok `Total keluar Rp 0`, `Total masuk Rp 0`, `Total transfer Rp 0` di atas `<Empty>` besar (`min-height: 140px`) + ikon `<Inbox>`.
- Tab lain (`Dompet`, `Kategori`, `Anggaran`, `Target`, `Tagihan`) saat kosong juga merender `<Panel>` besar dengan `<Empty>Belum ada data. Gunakan tombol Tambah untuk memulai.</Empty>`.
- Di `Transactions`, area daftar memakai `.scroll-list` dengan virtualizer (`estimateSize: () => 74`), sementara filter lanjutan tersembunyi di balik tombol `Filter`.

### b. AI slop
- Empty state generik: `"Belum ada transaksi yang cocok."`, `"Belum ada data. Gunakan tombol Tambah untuk memulai."`
- Tanda `–` pada sel kosong tabel pratinjau impor di `Exchange.tsx`.

### c. Fitur rusak/mati
- Di `Transactions` (`finance/index.tsx`), `PageTitle` tidak menampilkan tombol `+ Tambah transaksi` saat berada di tab `tx` (`{k !== 'tx' && <Button onClick={() => open({ kind: k })}>...}`), memaksa pengguna ke header global.
- Input `Minimum` dan `Maksimum` di filter `Transactions` (`finance/index.tsx` baris 103–109): label array memiliki 5 elemen `['Mulai', 'Sampai', 'Minimum', 'Maksimum', 'Tag']` untuk 4 field (`from`, `to`, `min`, `max`), meski elemen ke-5 tidak terpakai, dan `Tag` di-render terpisah di baris 111.
- Di `Track` (`shared.tsx` baris 109), `<Progress value={a.percent} label={r.name} />`: untuk `budget`, `r.name` bisa kosong/berbeda dari nama kategori yang ditampilkan di `<b>{title}</b>`.

---

## 3. Kalender (`/kalender`)

**File terkait:** `apps/web/src/features/calendar/index.tsx`, `Grid.tsx`, `Timeline.tsx`, `Agenda.tsx`, `Form.tsx`, `calendar.css`

### a. Area kosong berlebihan
- Tampilan `Agenda` saat kosong menampilkan `<Empty>Tidak ada agenda untuk 30 hari ini.</Empty>` dengan tinggi minimum besar dan ikon `Inbox`.
- Tampilan `Linimasa` (`Timeline.tsx`) selalu merender 24 baris jam (00:00–23:00) penuh dan scroll ke jam 07:00 meskipun hanya ada 1–2 agenda.
- Panel `Blok tugas` saat kosong menampilkan teks kecil saja; di tampilan `Bulan` (`.month`), pada layar sempit (390px) 7 kolom tanggal berpotensi padat/terpotong.

### b. AI slop
- Teks bantuan generik di `Blok tugas`: `"Belum ada tugas aktif. Pilih Tambah lalu Tugas."`
- Pemisah rentang tanggal di header memakai ` – ` (`fmt(start, 'd MMM') + ' – ' + fmt(end, 'd MMM yyyy')`).

### c. Fitur rusak/mati
- Perlu verifikasi interaksi drag/drop tugas ke grid dan klik sel tanggal pada layar sentuh/mobile (390px), serta tombol `+N lagi` di tampilan `Bulan` yang berpindah ke tampilan `Hari`.
- Dropdown presisi (`5 menit` / `15 menit`) berada di bagian bawah kalender (`Grid` footer), bukan dekat kontrol grid, dan hanya relevan untuk tampilan `Minggu`/`Hari`.

---

## 4. Catatan & Tugas (`/catatan`)

**File terkait:** `apps/web/src/features/notes/index.tsx`, `task.tsx`, `Editor.tsx`, `Focus.tsx`, `CheckOrder.tsx`, `notes.css`

### a. Area kosong berlebihan
- Pada halaman kosong, dua bagian (`Tugas` dan `Catatan`) masing-masing menampilkan `<Empty>` besar (`min-height: 140px`) bertumpuk, sehingga separuh layar berisi dua kotak kosong besar.
- Pada mode `Kanban` (3 kolom) dan `Eisenhower` (4 kuadran), setiap kolom kosong tetap memakan ruang kolom penuh tanpa ringkasan atau aksi tambah cepat per kolom.

### b. AI slop
- Copy empty state bertele-tele:
  - `"Tidak ada tugas di sini. Tambahkan tugas atau ubah filter."`
  - `"Pilih Tambah lalu Catatan untuk menulis atau memakai templat."`
- Label kuadran Eisenhower `"Pertimbangkan kembali"` kurang lugas dibanding konteks harian.

### c. Fitur rusak/mati
- Di `notes/index.tsx` baris 270, `<button key={r.id} className="panel left stack" onClick={() => edit(r)}>`: di dalam `<SortList>`, tombol pin (`note-pin`) dan tombol kartu catatan berada dalam fragment tanpa pembungkus kartu tunggal yang rapi (spasi literal `{' '}` di baris 261), dan pada layar mobile tombol pin bisa bertumpuk dengan judul catatan.
- Di `Focus.tsx`, jika belum ada tugas aktif (`!tasks.length`), `Combo` menampilkan daftar kosong dan tombol mulai fokus perlu dipastikan menonaktifkan aksi atau memberi arahan jelas.

---

## 5. Pengaturan (`/pengaturan`)

**File terkait:** `apps/web/src/features/settings/index.tsx`, `Account.tsx`

### a. Area kosong berlebihan
- Lima panel besar (`Profil & tampilan`, `Akun & keamanan`, `Pengingat`, `Kunci aplikasi`, `Data & cadangan`) disusun dalam grid dengan banyak paragraf penjelasan panjang.

### b. AI slop
- Paragraf penjelas yang terlalu panjang dan bernada instruksi generik di panel `Pengingat`, `Kunci aplikasi`, dan `Data & cadangan`:
  - `"Pengingat bekerja saat aplikasi aktif. Saat dibuka kembali, aplikasi memeriksa 24 jam terakhir."`
  - `"Salinan akun tersedia untuk dibaca saat luring. Keluar dari akun untuk menghapus salinan lokal. Simpan aplikasi dari menu instalasi browser agar mudah dibuka kembali."`
  - `"Penghapusan data demo bisa diurungkan lewat tombol Urungkan selama sesi ini. Entri demo yang diubah tetap berstatus demo."`
- Tombol `"Muat data demo 12 bulan"` merujuk ke data 12 bulan yang terlalu masif, bukan data demo ringkas 2–3 bulan.

### c. Fitur rusak/mati
- Tombol `Panduan singkat` membuka modal `Intro` (`tour`), yang hanya menampilkan tombol `Coba data demo 12 bulan` jika semua data kosong, dan tombol `Lewati` — padahal dari Pengaturan pengguna mungkin sudah punya data dan ingin melihat checklist onboarding atau ringkasan fitur.
- Di `Pengaturan`, form `Nama` (`defaultValue={prefs.name}`) tidak otomatis menyinkronkan nilai jika `prefs.name` berubah dari sumber lain (misal reset/impor).

---

## 6. Modal "Tambah" (`Quick` di `Dialogs.tsx`)

**File terkait:** `apps/web/src/components/ui/Dialogs.tsx`

### a. Area kosong berlebihan
- Modal `Tambah baru` hanya berisi 4 tombol daftar vertikal (`Tambah Transaksi`, `Tambah Kegiatan`, `Tambah Tugas`, `Tambah Catatan`), dengan padding modal `24px` dan lebar hingga `490px`.

### b. AI slop
- Judul `"Tambah baru"` dan pola daftar sederhana tanpa pintasan atau konteks cepat.

### c. Fitur rusak/mati
- Tidak ada fokus otomatis ke tombol perintah pertama saat modal `Tambah baru` dibuka (fokus di `Modal` mencari `input[autofocus],input#cash,input[name=name]`, yang tidak ada di modal `Quick` tanpa `search`).

---

## 7. Pencarian (`Ctrl K` / `Quick search` di `Dialogs.tsx`)

**File terkait:** `apps/web/src/components/ui/Dialogs.tsx`, `App.tsx`

### a. Area kosong berlebihan
- Saat baru dibuka (`q === ''`), daftar hanya menampilkan 6 perintah statis (`Tambah Transaksi`, `Tambah Kegiatan`, `Tambah Tugas`, `Tambah Catatan`, `Pengaturan`, `Impor / Ekspor`). Tidak ada entri terbaru/sering diakses.

### b. AI slop
- Placeholder `"Cari transaksi, catatan, atau kegiatan…"` tidak menyebut `tugas`, `dompet`, atau `anggaran` padahal pencarian mencakup seluruh `Object.values(data)`.
- Judul `"Cari & jalankan perintah"` agak kaku.

### c. Fitur rusak/mati
- Di `Quick` (`Dialogs.tsx` baris 68–77), `<input>` pencarian tidak memiliki `autoFocus`, sehingga saat `Ctrl+K` ditekan fokus tidak langsung masuk ke kolom pencarian!
- Pencarian tidak mendukung navigasi panah atas/bawah (`ArrowUp`/`ArrowDown`) untuk memilih hasil, hanya `Enter` yang mengklik `.command` pertama.
- Hasil pencarian untuk `tx` hanya menampilkan `t[r.kind]` dan `r.name` tanpa nominal atau tanggal, dan untuk `budget` `r.name` bisa kosong jika anggaran memakai nama kategori.

---

## 8. Notifikasi (`Alerts` di `Dialogs.tsx`)

**File terkait:** `apps/web/src/components/ui/Dialogs.tsx`, `App.tsx`

### a. Area kosong berlebihan
- Drawer kanan penuh (`min-height: 100dvh`) menampilkan `<Empty>Tidak ada pengingat 7 hari ke depan.</Empty>` ketika tidak ada pengingat, menyisakan hampir seluruh tinggi layar kosong.

### b. AI slop
- Pesan kosong generik + ikon `<Inbox size={28} />` di tengah drawer kosong.

### c. Fitur rusak/mati
- Indikator titik merah pada ikon lonceng di header (`App.tsx` baris 107): `{data.event.length + data.debt.length > 0 && <i />}` — ini **salah logika**: titik notifikasi menyala setiap kali ada event atau debt apa pun (bahkan event tahun lalu atau tagihan yang sudah lunas), bukan ketika ada pengingat aktif 7 hari ke depan atau peringatan anggaran! Akibatnya lonceng terus bertanda merah padahal isi drawer `"Tidak ada pengingat 7 hari ke depan."`

---

## 9. "Atur widget" (`Customize` di `Dialogs.tsx`)

**File terkait:** `apps/web/src/components/ui/Dialogs.tsx`, `apps/web/src/features/dashboard/widgets.ts`

### a. Area kosong berlebihan
- Drawer menampilkan 13 item daftar panjang dengan deskripsi kalimat penuh di atasnya.

### b. AI slop
- Kalimat pembuka generik: `"Geser widget di dashboard atau gunakan kontrol urutan di bawah."`
- Nama widget di `widgets.ts` tidak konsisten dengan judul panel aktual di `Dashboard` (misal `"Tagihan"` vs `"Jatuh Tempo"`, `"Wawasan"` vs `"Wawasan Keuangan"`, `"Agenda 7 hari"` vs `"7 Hari ke Depan"`).

### c. Fitur rusak/mati
- State lokal `[hidden, setHidden] = useState(prefs.hidden)` tidak disinkronkan jika `prefs.hidden` berubah dari luar selama drawer terbuka.
- Tidak ada pratinjau atau pengelompokan mana widget yang sedang aktif vs tersembunyi, dan seluruh 13 widget bercampur dalam satu daftar datar.
