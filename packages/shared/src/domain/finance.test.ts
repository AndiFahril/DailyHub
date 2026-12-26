import { it, expect } from 'vitest'
import { schema, type Tx, repeatDefaults } from './schema'
import { balances, totals, goal, budget, dueRows, filterTx } from './finance'
export const sample: Tx = {
  id: 't',
  kind: 'tx',
  name: 'Susu',
  type: 'Pengeluaran',
  amount: 0.1,
  start: '2024-01-31T09:00',
  category: 'c',
  sub: 's',
  wallet: 'a',
  to: '',
  tags: ['Satu'],
  memo: '',
  photo: '',
  posted: [],
  ...repeatDefaults,
}
const rows: Tx[] = [
  sample,
  { ...sample, amount: 0.2 },
  { ...sample, type: 'Pemasukan', amount: 1 },
  { ...sample, type: 'Transfer', to: 'b', amount: 1 },
]
it('transfer netral dan presisi dua desimal', () => {
  const b = balances(
    ['a', 'b'].map((id) => ({ id, type: 'Tunai', kind: 'wallet', name: id, opening: 2 })),
    rows,
  )
  expect(b.map((x) => x.amount)).toEqual([1.7, 3])
  expect(totals(rows)).toEqual({ income: 1, expense: 0.3, net: 0.7 })
  for (const amount of [-1, 0, 0.111, Infinity])
    expect(schema.safeParse({ ...sample, amount }).success).toBe(false)
  expect(schema.safeParse({ ...rows[3], to: 'a' }).success).toBe(false)
})
it.each([
  [0.3, 'Batas tercapai'],
  [0.36, 'Hampir habis'],
  [1, ''],
])('peringatan anggaran %s', (amount, warning) =>
  expect(
    budget({ id: '1', name: 'a', category: 'c', kind: 'budget', month: '2024-01', amount }, rows)
      .warning,
  ).toBe(warning),
)
it('estimasi target', () => {
  const g = {
    id: '1',
    kind: 'goal' as const,
    name: 'Liburan',
    amount: 400,
    payments: [{ date: '2024-02-28', note: '', amount: 200 }],
  }
  expect(goal(g, '2024-02-29').eta).toBe('2024-03-02')
  expect(goal({ ...g, payments: [] }, '2024-02-29').eta).toBe('')
})
it('melewati Februari dan tidak membukukan dua kali', () => {
  const changed = dueRows([...rows, { ...sample, freq: 'Bulanan' }], '2024-03-31T09:00')
  expect(changed[1].start).toBe('2024-03-31T09:00')
  expect(dueRows(changed, '2024-03-31T10:00')).toEqual([])
})
it('menyaring dan mengurutkan nominal', () => {
  const f = {
    from: '2024-01-01',
    to: '2024-02-01',
    query: 'susu',
    tag: 'sat',
    wallet: 'a',
    category: 's',
    min: '0.1',
    max: '0.2',
    sort: 'Terbesar',
    type: 'Pengeluaran',
  }
  expect(filterTx(rows, f)[0].amount).toBe(0.2)
  for (const sort of ['Terkecil', 'Terbaru', 'Terlama'])
    expect(filterTx(rows, { ...f, sort })).toHaveLength(2)
})

it('cicilan tidak boleh melewati pokok dan waktu tidak valid ditolak', () => {
  const debt = {
    kind: 'debt',
    type: 'Hutang',
    amount: 25,
    payments: [{ date: '2026-02-28', amount: 25.01, note: '' }],
    id: 'a',
    name: 'Contoh',
    due: '2026-03-01',
  }
  expect(schema.safeParse(debt).success).toBe(false)
  for (const start of ['2025-02-29T12:00', '2024-02-29T24:00', '2024-02-29T08:61'])
    expect(schema.safeParse({ ...sample, start }).success).toBe(false)
})
it('mengisi hari yang terlewat di tengah pengulangan dengan idempotensi', () => {
  const changes = dueRows(
    [{ ...sample, start: '2024-02-27T10:30', freq: 'Harian', except: ['2024-02-28'] }],
    '2024-03-02T09:00',
  )
  expect(changes[0].posted).toEqual(['2024-02-29', '2024-03-01'])
  expect(
    dueRows(changes, '2024-03-02T10:30')
      .slice(1)
      .map((x) => x.start),
  ).toEqual(['2024-03-02T10:30'])
})
