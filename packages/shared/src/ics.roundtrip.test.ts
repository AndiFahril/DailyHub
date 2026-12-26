import { it, expect } from 'vitest'
import { group } from './domain/schema'
import { seed } from './seed'
import { toICS, fromICS } from './ics'
it('membungkus baris UTF-8 pada 75 oktet dan mengembalikan teks', () => {
  const item = {
    ...group(seed(new Date('2026-01-03T00:00:00Z'))).event[0],
    details: 'Rapat tahunan — Bali, Yogyakarta dan Bandung. '.repeat(10).trim(),
  }
  const file = toICS([item])
  for (const line of file.split('\r\n'))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(fromICS(file)[0].details).toBe(item.details)
})
