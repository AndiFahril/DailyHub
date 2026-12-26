import { expect, it } from 'vitest'
import { group, schema } from './schema'
import { seed } from '../seed'
it('menolak cap waktu sampah masa depan, ID terlalu panjang dan rentang tidak masuk akal', () => {
  const data = group(seed(new Date('2026-07-15T12:00:00Z')))
  for (const row of [
    { ...data.tx[0], id: 'a'.repeat(150), freq: 'Bulanan' },
    { ...data.tx[0], freq: 'Harian', start: '1899-12-31T09:30' },
    { ...data.tx[0], until: '2000-01-01' },
    { ...data.event[0], allDay: true },
    { ...data.event[0], end: '2042-07-15T10:00' },
    { ...data.event[0], end: data.event[0].start },
    { ...data.note[0], deleted: Date.now() + 86400000 },
    { ...data.event[0], zone: 'Tidak/Ada' },
  ])
    expect(schema.safeParse(row).success).toBe(false)
})
