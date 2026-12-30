import type { Prefs } from '@dailyhub/shared/domain/schema'
export const widgets: Record<string, string> = {
  summary: 'Ringkasan saldo',
  flow: 'Arus kas',
  categories: 'Pengeluaran per kategori',
  tasks: 'Tugas prioritas',
  budget: 'Anggaran',
  today: 'Agenda hari ini',
  saving: 'Target tabungan',
  health: 'Kesehatan hari ini',
  trend: 'Tren 12 bulan',
  heat: 'Aktivitas pengeluaran',
  largest: '5 pengeluaran terbesar',
  next: 'Agenda 7 hari',
  bills: 'Tagihan',
  insight: 'Wawasan',
}
export const ordered = (prefs: Prefs) =>
  Array.from(new Set([...prefs.order, ...Object.keys(widgets)])).filter((x) => Object.hasOwn(widgets, x))
