import { addDays, addMonths, getDaysInMonth, getDate, startOfMonth } from './domain/civil'
import { day, month } from './i18n'
import { type Row, type Tx, type Task, organization, repeatDefaults, todayZone } from './domain/schema'
export function seed(now: Date): Row[] {
  const rows: Row[] = [
    { kind: 'wallet', id: 'bank', name: 'BCA Utama', opening: 7200000, type: 'Bank' },
    { kind: 'wallet', id: 'cash', name: 'Tunai', opening: 650000, type: 'Tunai' },
    { kind: 'wallet', id: 'digital', name: 'GoPay', opening: 470000, type: 'E-wallet' },
    { kind: 'wallet', id: 'save', name: 'Tabungan', opening: 6500000, type: 'Tabungan' },
  ]
  const categories: [string, string, string, 'Pengeluaran' | 'Pemasukan'][] = [
    ['Makanan', 'Utensils', '#236951', 'Pengeluaran'],
    ['Belanja', 'ShoppingBag', '#c98042', 'Pengeluaran'],
    ['Transportasi', 'Car', '#91a88a', 'Pengeluaran'],
    ['Hiburan', 'Film', '#995241', 'Pengeluaran'],
    ['Lainnya', 'Receipt', '#b6aca1', 'Pengeluaran'],
    ['Gaji / Honor', 'Briefcase', '#138d75', 'Pemasukan'],
    ['Kopi', 'Coffee', '#bc6746', 'Pengeluaran'],
    ['Kiriman Orang Tua', 'Gift', '#2563eb', 'Pemasukan'],
    ['Lainnya', 'Wallet', '#64748b', 'Pemasukan'],
  ]
  categories.forEach(([name, icon, color, flow], i) =>
    rows.push({
      kind: 'category',
      id: 'cat' + i,
      name,
      color,
      icon,
      archived: false,
      parent: i === 6 ? 'cat0' : '',
      flow,
    }),
  )
  const names = [
    ['Makan siang', 'Belanja dapur', 'Makan malam', 'Kopi pagi'],
    ['Belanja bulanan', 'Sepatu lari', 'Perlengkapan kerja'],
    ['Isi bensin', 'Gojek', 'Tiket kereta'],
    ['Bioskop', 'Buku baru', 'Konser musik'],
    ['Laundry', 'Pulsa', 'Iuran lingkungan'],
    [
      'Gaji bulanan',
      'Desain identitas visual',
      'Proyek lepas',
      'Bonus proyek',
      'Honor konsultasi',
      'Royalti desain',
      'Penjualan ilustrasi',
    ],
  ]
  function add(d: string, amount: number, cat: number, i: number) {
    if (!amount) return
    const incoming = cat === 5
    const name = names[cat][i % names[cat].length]
    const r: Tx = {
      kind: 'tx',
      id: 'tx' + rows.length,
      name,
      start: d + 'T' + String(8 + (i % 12)).padStart(2, '0') + ':15',
      amount,
      category: 'cat' + cat,
      sub: name === 'Kopi pagi' ? 'cat6' : '',
      type: incoming ? 'Pemasukan' : 'Pengeluaran',
      wallet: incoming || amount > 350000 ? 'bank' : i % 2 ? 'digital' : 'cash',
      to: '',
      tags: [incoming ? 'kerja' : 'pribadi'],
      memo: '',
      photo: '',
      posted: [],
      ...repeatDefaults,
    }
    rows.push(r)
  }
  for (let back = 11; back >= 0; back--) {
    const first = startOfMonth(addMonths(now, -back))
    const n = back > 1 ? 25 : Math.min(getDate(now), getDaysInMonth(first))
    const income = back === 0 ? 18750000 : back === 1 ? 16500000 : 7400000 + ((back * 732753) % 3000000)
    const expense = back === 0 ? 7480000 : back === 1 ? 8110000 : 6700000 + ((back * 378343) % 3600000)
    const curve = [
      3, 7, 5, 9, 12, 8, 6, 9, 7, 12, 16, 12, 11, 15, 10, 8, 12, 9, 11, 14, 12, 7, 6, 9, 12, 14, 9, 11,
      12, 10, 12,
    ]
    const spend = [
      2, 4, 2, 3, 6, 5, 3, 4, 5, 3, 7, 5, 3, 6, 5, 3, 7, 4, 5, 7, 3, 4, 2, 4, 6, 5, 4, 3, 5, 6, 4,
    ]
    function split(total: number, weights: number[]) {
      let rest = total
      const w = weights.reduce((a, b) => a + b, 0)
      return weights.map((v, i) => {
        const value = i === weights.length - 1 ? rest : Math.floor((total * v) / w / 1000) * 1000
        rest -= value
        return value
      })
    }
    const costs = split(expense, back === 1 ? [25, 28, 20, 16, 11] : [35, 25, 18, 12, 10])
    const inc = split(income, curve.slice(0, n)),
      out = split(expense, spend.slice(0, n))
    let c = 0
    for (let i = 0; i < n; i++) {
      const d = day(addDays(first, i))
      add(d, inc[i], 5, i)
      let left = out[i]
      while (left > 0 && c < 5) {
        const value = Math.min(costs[c], left)
        add(d, value, c, i)
        costs[c] -= value
        left -= value
        if (!costs[c]) c++
      }
    }
  }
  const amounts = [3200000, 2500000, 1500000, 1100000]
  amounts.forEach((amount, i) =>
    rows.push({
      kind: 'budget',
      id: 'b' + i,
      name: categories[i][0],
      month: month(now),
      amount,
      category: 'cat' + i,
    }),
  )
  rows.push(
    {
      kind: 'goal',
      id: 'g1',
      name: 'Liburan ke Jepang',
      amount: 25000000,
      payments: [
        { date: day(addDays(now, -92)), amount: 10000000, note: 'Awal' },
        { date: day(addDays(now, -8)), amount: 5500000, note: 'Bonus' },
      ],
    },
    {
      kind: 'goal',
      id: 'g2',
      name: 'Dana darurat',
      amount: 30000000,
      payments: [{ date: day(addDays(now, -195)), amount: 21600000, note: 'Tabungan' }],
    },
    {
      kind: 'debt',
      id: 'd1',
      name: 'Cicilan laptop',
      amount: 8500000,
      due: day(addDays(now, 3)),
      type: 'Hutang',
      payments: [{ amount: 6500000, date: day(addDays(now, -15)), note: 'Cicilan sebelumnya' }],
    },
    {
      kind: 'debt',
      id: 'd2',
      name: 'Tagihan kartu kredit',
      amount: 1280000,
      due: day(addDays(now, 6)),
      type: 'Hutang',
      payments: [],
    },
  )
  const events = [
    ['Rapat tim mingguan', '09:00', '10:00', 'Google Meet', 'Kerja', '#237159'],
    ['Makan siang dengan Dinda', '12:30', '13:30', 'Kopi Tuku', 'Pribadi', '#bd703b'],
    ['Review desain aplikasi', '15:00', '16:00', 'Studio', 'Kerja', '#7d875b'],
    ['Latihan lari', '17:30', '18:30', 'Lapangan', 'Olahraga', '#f09735'],
    ['Presentasi klien', '10:00', '11:00', 'Zoom', 'Kerja', '#5283ec'],
    ['Kelas fotografi', '13:00', '15:00', 'Studio', 'Pribadi', '#df8c39'],
  ]
  events.forEach(([name, start, end, location, category, color], i) => {
    const d = day(addDays(now, Math.max(0, i - 3)))
    rows.push({
      kind: 'event',
      id: 'e' + i,
      name,
      start: d + 'T' + start,
      end: d + 'T' + end,
      location,
      category,
      color,
      zone: todayZone,
      days: [],
      alerts: [10],
      allDay: false,
      people: '',
      details: '',
      link: '',
      list: [],
      ...repeatDefaults,
      freq: i === 0 ? 'Mingguan' : 'Tidak',
    })
  })
  ;[
    'Kirim proposal ke klien',
    'Bayar tagihan internet',
    'Review laporan bulanan',
    'Beli kebutuhan dapur',
    'Susun rencana konten',
    'Pesan tiket kereta',
  ].forEach((name, i) => {
    const r: Task = {
      kind: 'task',
      id: 'task' + i,
      ...organization(),
      folder: i % 2 ? 'Pribadi' : 'Pekerjaan',
      name,
      status: i === 2 ? 'Doing' : i === 5 ? 'Done' : 'Todo',
      due: day(addDays(now, Math.floor(i / 2))),
      estimate: i % 2 ? 15 : 45,
      priority: i < 2 ? 'Tinggi' : i < 4 ? 'Sedang' : 'Rendah',
      list: [],
      related: '',
      details: '',
      seconds: 0,
    }
    rows.push(r)
  })
  rows.push(
    {
      kind: 'note',
      id: 'n1',
      ...organization(),
      name: 'Ide perjalanan akhir tahun',
      html: '<h2>Kyoto</h2><p>Bandingkan harga tiket, cari penginapan dekat stasiun dan susun rute ke Arashiyama.</p>',
      tags: ['liburan'],
      pin: true,
    },
    {
      kind: 'note',
      id: 'n2',
      ...organization(),
      name: 'Rangkuman rapat produk',
      folder: 'Pekerjaan',
      html: '<p>Minggu ini fokus pada pengujian prototipe dan wawancara pengguna.</p>',
    },
  )
  const targets: Record<string, number> = {
    bank: 24840000,
    save: 21000000,
    cash: 1280000,
    digital: 1500000,
  }
  for (const w of rows) {
    if (w.kind !== 'wallet') continue
    const net = rows.reduce(
      (s, r) =>
        s + (r.kind === 'tx' && r.wallet === w.id ? r.amount * (r.type === 'Pemasukan' ? 1 : -1) : 0),
      0,
    )
    w.opening = targets[w.id] - net
  }
  return rows.map((r) => ({ ...r, demo: true }))
}
