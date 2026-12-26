import { seed } from './seed'
import { addDays, addMonths, getDate, getDaysInMonth, startOfMonth } from './domain/civil'
import { day, month } from './i18n'
import { uid, type Row, type Task, organization, repeatDefaults } from './domain/schema'
function prefixRows(list: Row[], existing: Row[]) {
  if (existing.some((r) => r.demo)) throw Error('Demo sudah dimuat.')
  const prefix = uid() + '-'
  const key = (s: string) => (s ? prefix + s : '')
  return list.map((r): Row => {
    const id = key(r.id)
    switch (r.kind) {
      case 'category':
        return { ...r, id, parent: key(r.parent) }
      case 'budget':
        return { ...r, id, category: key(r.category) }
      case 'tx':
        return {
          ...r,
          id,
          category: key(r.category),
          sub: key(r.sub),
          wallet: key(r.wallet),
          to: key(r.to),
        }
      default:
        return { ...r, id }
    }
  })
}
export function demoRows(existing: Row[], now: Date, zone: string) {
  return prefixRows(seed(now), existing).map((r) => (r.kind === 'event' ? { ...r, zone } : r))
}
export function realisticDemoRows(existing: Row[], now: Date, zone: string) {
  const rows: Row[] = [
    { kind: 'wallet', id: 'bank', name: 'BCA Utama', opening: 3850000, type: 'Bank' },
    { kind: 'wallet', id: 'cash', name: 'Tunai', opening: 415000, type: 'Tunai' },
    { kind: 'wallet', id: 'digital', name: 'GoPay', opening: 285000, type: 'E-wallet' },
  ]
  const categories = [
    ['Makanan', 'Utensils', '#236951', ''],
    ['Transportasi', 'Car', '#415973', ''],
    ['Listrik & Air', 'House', '#c98042', ''],
    ['Belanja', 'ShoppingBag', '#995241', ''],
    ['Kesehatan', 'HeartPulse', '#147660', ''],
    ['Gaji & Honor', 'Briefcase', '#138d75', ''],
    ['Kopi', 'Coffee', '#bc6746', 'cat0'],
  ] as const
  categories.forEach(([name, icon, color, parent], i) =>
    rows.push({
      kind: 'category',
      id: 'cat' + i,
      name,
      color,
      icon,
      archived: false,
      parent,
    }),
  )
  const samples: Array<[string, number, number, string, 'Bank' | 'Tunai' | 'E-wallet', string?]> = [
    ['Makan siang warteg', 24500, 0, '12:20', 'Tunai'],
    ['Kopi susu gula aren', 22000, 0, '09:15', 'E-wallet', 'cat6'],
    ['Isi bensin Pertamax', 78500, 1, '18:05', 'E-wallet'],
    ['GoRide ke stasiun', 19200, 1, '08:10', 'E-wallet'],
    ['Token listrik PLN', 202500, 2, '19:40', 'Bank'],
    ['Tagihan air PDAM', 94300, 2, '10:15', 'Bank'],
    ['Belanja kebutuhan dapur', 148500, 3, '17:25', 'Bank'],
    ['Makan malam soto', 36000, 0, '20:10', 'Tunai'],
    ['Vitamin dan obat flu', 67400, 4, '16:30', 'E-wallet'],
    ['Parkir & tol dalam kota', 31500, 1, '14:20', 'E-wallet'],
    ['Sabun, tisu, deterjen', 112800, 3, '11:45', 'Bank'],
    ['Ayam bakar & es teh', 43500, 0, '13:05', 'Tunai'],
    ['Kopi pagi', 18500, 0, '08:45', 'E-wallet', 'cat6'],
    ['Commuter Line & TransJakarta', 14000, 1, '07:50', 'E-wallet'],
    ['Belanja sayur & buah', 86200, 0, '07:30', 'Tunai'],
    ['Paket internet rumah', 349000, 2, '09:00', 'Bank'],
    ['Potong rambut', 55000, 3, '15:10', 'Tunai'],
    ['Periksa gigi rutin', 275000, 4, '10:30', 'Bank'],
  ]
  const walletId = { Bank: 'bank', Tunai: 'cash', 'E-wallet': 'digital' } as const
  let seq = 0
  for (let back = 2; back >= 0; back--) {
    const first = startOfMonth(addMonths(now, -back))
    const maxDay = back === 0 ? Math.max(5, getDate(now)) : getDaysInMonth(first)
    const salaryDay = day(addDays(first, Math.min(24, maxDay - 1)))
    rows.push({
      kind: 'tx',
      id: 'tx' + ++seq,
      name: 'Gaji bulanan',
      start: salaryDay + 'T09:00',
      amount: back === 1 ? 8450000 : 8275000,
      category: 'cat5',
      sub: '',
      type: 'Pemasukan',
      wallet: 'bank',
      to: '',
      tags: ['gaji'],
      memo: '',
      photo: '',
      posted: [],
      ...repeatDefaults,
    })
    if (back > 0) {
      rows.push({
        kind: 'tx',
        id: 'tx' + ++seq,
        name: 'Honor proyek lepas',
        start: day(addDays(first, 11)) + 'T14:20',
        amount: back === 2 ? 1350000 : 1725000,
        category: 'cat5',
        sub: '',
        type: 'Pemasukan',
        wallet: 'bank',
        to: '',
        tags: ['proyek'],
        memo: '',
        photo: '',
        posted: [],
        ...repeatDefaults,
      })
    }
    const count = back === 0 ? 14 : 17
    for (let i = 0; i < count; i++) {
      const [name, baseAmount, cat, time, wType, sub] = samples[(i + back * 5) % samples.length]
      const offset = Math.min(maxDay - 1, Math.floor((i * maxDay) / count))
      const d = day(addDays(first, offset))
      const jitter = ((i + back) % 3) * 1500
      rows.push({
        kind: 'tx',
        id: 'tx' + ++seq,
        name,
        start: d + 'T' + time,
        amount: baseAmount + jitter,
        category: 'cat' + cat,
        sub: sub ?? '',
        type: 'Pengeluaran',
        wallet: walletId[wType],
        to: '',
        tags: [cat <= 1 ? 'harian' : 'rutin'],
        memo: '',
        photo: '',
        posted: [],
        ...repeatDefaults,
      })
    }
  }
  const budgetItems = [
    ['Makanan', 2200000, 'cat0'],
    ['Transportasi', 750000, 'cat1'],
    ['Listrik & Air', 700000, 'cat2'],
  ] as const
  budgetItems.forEach(([name, amount, category], i) =>
    rows.push({
      kind: 'budget',
      id: 'b' + i,
      name,
      month: month(now),
      amount,
      category,
    }),
  )
  rows.push(
    {
      kind: 'goal',
      id: 'g1',
      name: 'Dana darurat',
      amount: 15000000,
      payments: [{ date: day(addDays(now, -25)), amount: 6400000, note: 'Setoran awal' }],
    },
    {
      kind: 'debt',
      id: 'd1',
      name: 'Tagihan internet rumah',
      amount: 349000,
      due: day(addDays(now, 4)),
      type: 'Hutang',
      payments: [],
    },
  )
  const events = [
    ['Sinkronisasi tim pagi', '09:30', '10:15', 'Google Meet', 'Kerja', '#237159', 0],
    ['Bayar tagihan listrik', '19:00', '19:30', '', 'Pribadi', '#c98042', 0],
    ['Review mingguan', '14:00', '15:00', 'Ruang rapat', 'Kerja', '#415973', 2],
    ['Olahraga sore', '17:30', '18:30', 'Taman kota', 'Olahraga', '#147660', 4],
  ] as const
  events.forEach(([name, start, end, location, category, color, shiftDays], i) => {
    const d = day(addDays(now, shiftDays))
    rows.push({
      kind: 'event',
      id: 'e' + i,
      name,
      start: d + 'T' + start,
      end: d + 'T' + end,
      location,
      category,
      color,
      zone,
      days: [],
      alerts: [10],
      allDay: false,
      people: '',
      details: '',
      link: '',
      list: [],
      ...repeatDefaults,
    })
  })
  const taskItems: Array<[string, 'Todo' | 'Doing' | 'Done', 'Tinggi' | 'Sedang' | 'Rendah', number]> = [
    ['Bayar tagihan internet bulan ini', 'Todo', 'Tinggi', 2],
    ['Rekap pengeluaran makan minggu ini', 'Doing', 'Sedang', 1],
    ['Kirim invoice proyek desain', 'Todo', 'Tinggi', 0],
    ['Beli galon dan kebutuhan dapur', 'Todo', 'Rendah', 3],
    ['Arsipkan struk belanja bulan lalu', 'Done', 'Rendah', -2],
  ]
  taskItems.forEach(([name, status, priority, offset], i) => {
    const tRow: Task = {
      kind: 'task',
      id: 'task' + i,
      ...organization(),
      folder: i % 2 ? 'Pribadi' : 'Pekerjaan',
      name,
      status,
      due: day(addDays(now, offset)),
      estimate: 25,
      priority,
      list: [],
      related: '',
      details: '',
      seconds: 0,
    }
    rows.push(tRow)
  })
  rows.push(
    {
      kind: 'note',
      id: 'n1',
      ...organization(),
      name: 'Daftar belanja mingguan',
      folder: 'Pribadi',
      html: '<p>Beras 5 kg, minyak goreng, telur, kopi bubuk, dan sabun cuci.</p>',
      tags: ['belanja'],
      pin: true,
    },
    {
      kind: 'note',
      id: 'n2',
      ...organization(),
      name: 'Catatan evaluasi pengeluaran',
      folder: 'Keuangan',
      html: '<p>Pengeluaran kopi pagi cukup tinggi minggu lalu, coba batasi 3 kali seminggu.</p>',
      tags: ['keuangan'],
    },
  )
  return prefixRows(
    rows.map((r) => ({ ...r, demo: true })),
    existing,
  )
}
export function clearDemo(all: Row[]) {
  const keep = all.filter((x) => !x.demo)
  const refs = new Set(
    keep.flatMap((r) =>
      r.kind === 'tx'
        ? [r.wallet, r.to, r.category, r.sub]
        : r.kind === 'budget'
          ? [r.category]
          : r.kind === 'category'
            ? [r.parent]
            : [],
    ),
  )
  for (const c of all) if (c.kind === 'category' && refs.has(c.id)) refs.add(c.parent)
  return {
    rows: all
      .filter((x) => x.demo && refs.has(x.id))
      .map((r) => (r.kind === 'wallet' ? { ...r, demo: false, opening: 0 } : { ...r, demo: false })),
    remove: all.filter((x) => x.demo).map((x) => x.id),
  }
}
