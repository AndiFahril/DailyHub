// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { encrypt, decrypt, pinHash } from './security'
import { group } from '@dailyhub/shared/domain/schema'
import { fromCSV, toCSV, checkLinks } from './exchange'
it('CSV dapat dibaca kembali', () => {
  const initial = fromCSV(
    'judul,jenis,nominal,waktu,dompet,kategori\nEs,Pengeluaran,2.51,2026-02-28T12:00,Kas,Jajan',
    group([]),
  )
  checkLinks(initial)
  expect(fromCSV(toCSV(group(initial)), group(initial))).toHaveLength(1)
  expect(() => checkLinks(initial.slice(-1))).toThrow()
  expect(() => fromCSV('judul,nominal\nTes,-1', group([]))).toThrow()
})
it('enkripsi dan hash PIN', async () => {
  const box = JSON.parse(await encrypt('data', 'panjangsekali'))
  expect(await decrypt(box, 'panjangsekali')).toBe('data')
  await expect(decrypt(box, 'bad')).rejects.toThrow()
  expect(await pinHash('1234')).not.toEqual(await pinHash('1234'))
})
