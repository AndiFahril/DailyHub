import { format, parseISO } from 'date-fns'
import { id } from 'date-fns/locale/id'
export const messages = {
  id: {
    Todo: 'Belum mulai',
    Doing: 'Dikerjakan',
    Done: 'Selesai',
    home: 'Dashboard',
    finance: 'Keuangan',
    calendar: 'Kalender',
    notes: 'Catatan & Tugas',
    health: 'Kesehatan',
    settings: 'Pengaturan',
    add: 'Tambah',
    save: 'Simpan',
    cancel: 'Batal',
    remove: 'Hapus',
    search: 'Cari apa saja... Ctrl K',
    empty: 'Belum ada data',
    tx: 'Transaksi',
    wallet: 'Dompet',
    category: 'Kategori',
    budget: 'Anggaran',
    goal: 'Target Tabungan',
    debt: 'Hutang & Piutang',
    event: 'Kegiatan',
    task: 'Tugas',
    note: 'Catatan',
    user_health_profile: 'Profil Kesehatan',
    foods: 'Katalog Makanan',
    food_logs: 'Catatan Makan',
    daily_habits: 'Kebiasaan Harian',
    weight_logs: 'Berat Badan',
  },
}
export const t = messages.id
const formatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const compactFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
export const rp = (value: number) => (value < 0 ? '-' : '') + 'Rp ' + formatter.format(Math.abs(value))
export const rpCompact = (value: number) =>
  Math.abs(value) >= 1e6
    ? (value < 0 ? '-' : '') + 'Rp ' + compactFormatter.format(Math.abs(value) / 1e6) + ' jt'
    : rp(value)
export const fmt = (d: Date | string | number, pattern = 'd MMM yyyy') =>
  format(typeof d === 'string' ? parseISO(d) : new Date(d), pattern, { locale: id })
export const day = (d: Date | string | number = new Date()) => fmt(d, 'yyyy-MM-dd')
export const stamp = (d: Date | string | number = new Date()) => fmt(d, "yyyy-MM-dd'T'HH:mm")
export const month = (d: Date | string | number = new Date()) => day(d).slice(0, 7)
export const csvList = (value: string) =>
  value
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
