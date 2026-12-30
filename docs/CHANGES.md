# Perubahan DailyHub 2.1.0

Perbandingan isi berkas dengan DailyHub 2.0.0. Terdapat 17 berkas baru dan 46 berkas yang berubah dari total 191 berkas dalam distribusi ini. Tidak ada berkas sumber lama yang dihapus. Akar proyek tetap dailyhub. Tinjau panduan pembaruan di README sebelum menyalin berkas.

- Keuangan memiliki riwayat per jenis, filter bersama, total per periode dan tampilan transfer netral.
- Pengurutan mendukung mouse, sentuhan dan papan ketik. Data posisi bersifat opsional untuk kompatibilitas. Kalender menyediakan pratinjau dan pembulatan waktu.
- Formulir menampilkan detail tambahan sesuai kebutuhan. Pemilih data dan lampiran menggunakan kontrol yang ringkas.
- Pilihan terang, gelap dan mengikuti sistem menggunakan token warna bersama. Font disajikan dari paket lokal.
- Uji regresi meliputi penyimpanan lama, pembatalan, gerakan, formulir, tampilan responsif dan aksesibilitas. Lihat [hasil pengujian](QA.md), [keputusan](DECISIONS.md) dan [interaksi](DESIGN.md).

## Berkas baru

- `apps/web/e2e/responsive.spec.ts`
- `apps/web/e2e/revisions.spec.ts`
- `apps/web/public/mark-dark.svg`
- `apps/web/public/theme.js`
- `apps/web/src/components/ui/Combo.tsx`
- `apps/web/src/components/ui/Extras.tsx`
- `apps/web/src/components/ui/Money.tsx`
- `apps/web/src/components/ui/Sortable.tsx`
- `apps/web/src/components/ui/Theme.tsx`
- `apps/web/src/components/ui/revisions.test.tsx`
- `apps/web/src/features/notes/CheckOrder.tsx`
- `apps/web/src/styles/controls.css`
- `apps/web/src/styles/interaction.css`
- `apps/web/src/styles/motion.css`
- `apps/web/src/styles/palette.ts`
- `apps/web/src/styles/sort.css`
- `docs/CHANGES.md`

## Berkas diubah

- `PROGRESS.md`
- `README.md`
- `apps/api/package.json`
- `apps/api/src/server.ts`
- `apps/web/e2e/audit.spec.ts`
- `apps/web/e2e/integrations.spec.ts`
- `apps/web/e2e/ledger.spec.ts`
- `apps/web/e2e/main.spec.ts`
- `apps/web/index.html`
- `apps/web/package.json`
- `apps/web/src/App.tsx`
- `apps/web/src/components/ui/Dialogs.tsx`
- `apps/web/src/components/ui/kit.tsx`
- `apps/web/src/components/ui/submit.ts`
- `apps/web/src/data/store.test.ts`
- `apps/web/src/data/store.ts`
- `apps/web/src/features/calendar/Form.tsx`
- `apps/web/src/features/calendar/Grid.tsx`
- `apps/web/src/features/calendar/calendar.css`
- `apps/web/src/features/dashboard/Charts.tsx`
- `apps/web/src/features/dashboard/Heatmap.tsx`
- `apps/web/src/features/dashboard/Metrics.tsx`
- `apps/web/src/features/dashboard/dashboard.css`
- `apps/web/src/features/dashboard/index.tsx`
- `apps/web/src/features/finance/Exchange.tsx`
- `apps/web/src/features/finance/Form.tsx`
- `apps/web/src/features/finance/TxDetails.tsx`
- `apps/web/src/features/finance/defaultAccounts.ts`
- `apps/web/src/features/finance/index.tsx`
- `apps/web/src/features/finance/shared.tsx`
- `apps/web/src/features/notes/Editor.tsx`
- `apps/web/src/features/notes/Focus.tsx`
- `apps/web/src/features/notes/index.tsx`
- `apps/web/src/features/notes/task.tsx`
- `apps/web/src/features/settings/index.tsx`
- `apps/web/src/style.css`
- `apps/web/src/styles/base.css`
- `apps/web/src/styles/fields.css`
- `apps/web/src/styles/tokens.css`
- `docs/DECISIONS.md`
- `docs/DEPLOYMENT.md`
- `docs/DESIGN.md`
- `docs/QA.md`
- `package.json`
- `packages/shared/package.json`
- `packages/shared/src/domain/schema.ts`
