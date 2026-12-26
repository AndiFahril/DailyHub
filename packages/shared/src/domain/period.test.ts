import { it, expect } from 'vitest'
import { rangeFor, series, change, within, periods } from './period'
import { seed } from '../seed'
import { schema, group } from './schema'
import { totals } from './finance'
it('rentang dan agregasi', () => {
  const now = '2024-03-31',
    data = group(seed(new Date(now + 'T09:00')).map((r) => schema.parse(r)))
  for (const period of periods) {
    const { from, to } = rangeFor(period, now, ['2024-01-01', now])
    const rows = within(data.tx, from, to)
    for (const unit of ['Harian', 'Mingguan', 'Bulanan'])
      expect(series(rows, from, to, unit).reduce((a, b) => a + b.expense, 0)).toBe(totals(rows).expense)
  }
  expect(rangeFor('Bulan ini', now, []).until).toBe('2024-02-29')
  expect(change(5, 0)).toBeNull()
  expect(change(120, 100)).toBe(20)
})
it('penanggalan lokal dan perbandingan tanpa luapan bulan sebelumnya', () => {
  const data = group(seed(new Date('2026-03-31T08:00')))
  expect(totals(within(data.tx, '2026-03-01', '2026-03-31'))).toEqual({
    income: 18750000,
    expense: 7480000,
    net: 11270000,
  })
  expect(rangeFor('Tahun ini', '2024-02-29', []).until).toBe('2023-02-28')
  expect(rangeFor('Minggu ini', '2026-12-14', []).from).toBe('2026-12-14')
})
