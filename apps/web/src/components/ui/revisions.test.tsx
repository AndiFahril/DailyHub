// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { moneyText, parseAmount } from './Money'
import { shift } from './Sortable'
import { group, prefsSchema, schema, defaults } from '@dailyhub/shared/domain/schema'
import { seed } from '@dailyhub/shared/seed'
it.each([
  ['1250000', '1.250.000', 1250000],
  ['1.250.000,75', '1.250.000,75', 1250000.75],
  ['12500.90', '12.500,90', 12500.9],
  ['0,05', '0,05', 0.05],
] as const)('menampilkan %s dan mempertahankan sen', (input, expected, amount) => {
  expect(moneyText(input)).toBe(expected)
  expect(parseAmount(expected)).toBe(amount)
})
it('menolak format nominal negatif, karakter bebas dan tiga desimal', () => {
  for (const text of ['-5', 'Rp5a', '0,125', '', ',', '10,00,10'])
    expect(parseAmount(moneyText(text))).toBeNaN()
})
it('membaca data sebelum kolom posisi, menjaga isi dan menyimpan urutan', () => {
  const rows = seed(new Date('2026-12-14T08:30:00Z')).map((x) => schema.parse(x))
  const old = group(rows),
    which = old.wallet.map((w) => w.name)
  expect(old.wallet.every((x) => x.position === undefined)).toBe(true)
  const changed = shift(old.wallet, { from: 'bank', to: 'cash', end: false, group: '' }).map(
    (w, position) => schema.parse({ ...w, position }),
  )
  expect(group([...changed].reverse()).wallet.map((w) => w.name)).toEqual([
    which[1],
    which[0],
    ...which.slice(2),
  ])
  expect(old.wallet.map((x) => x.name)).toEqual(which)
  expect(prefsSchema.parse(defaults)).toEqual(defaults)
  expect(rows.length).toEqual(Object.values(old).flat().length)
})
it('mengabaikan posisi di luar rentang dan menjaga kuadran pilihan', () => {
  const task = seed(new Date()).find((x) => x.kind === 'task')!
  expect(schema.safeParse({ ...task, position: -1 }).success).toBe(false)
  expect(schema.parse({ ...task, quadrant: 2 })).toMatchObject({
    quadrant: 2,
    due: task.due,
    priority: task.priority,
  })
})
