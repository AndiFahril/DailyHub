// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { expect, it, vi } from 'vitest'
import { db, commit, historyStep, sanitize } from './store'
vi.mock('./client', () => ({ serial: (fn: () => Promise<void>) => fn(), send: vi.fn() }))
it('membatalkan dan mengulangi operasi atomik', async () => {
  await commit([{ id: 'a', kind: 'wallet', opening: 1, type: 'Bank', name: 'A' }])
  await commit([], ['a'])
  await historyStep()
  expect(await db.rows.count()).toBe(1)
  await historyStep(false)
  expect(await db.rows.count()).toBe(0)
})
it('membersihkan HTML', () =>
  expect(sanitize('<p onclick="hack()">A</p><script>evil()</script>')).toBe('<p>A</p>'))
it('membuka kembali salinan Dexie 2.0, menyimpan posisi dan melindungi data saat gagal', async () => {
  const { default: Dexie } = await import('dexie')
  const { moveRows, selectCache, useUI } = await import('./store')
  const { send } = await import('./client')
  const { defaults } = await import('@dailyhub/shared/domain/schema')
  const old = new Dexie('DailyHub-v2-compat')
  old.version(1).stores({ rows: 'id,kind', prefs: '' })
  const wallet = {
    id: 'kas',
    kind: 'wallet' as const,
    name: 'Kas tunggal',
    opening: 255000.25,
    type: 'Tunai' as const,
  }
  await old.table('rows').put(wallet)
  await old.table('prefs').put({ ...defaults, theme: 'gelap' }, 'app')
  localStorage.setItem('ll-pin', 'hash-lama')
  old.close()
  selectCache('compat')
  expect(await db.rows.get('kas')).toEqual(wallet)
  expect((await db.prefs.get('app'))?.theme).toBe('gelap')
  await moveRows([{ ...wallet, position: 1 }])
  db.close()
  selectCache('compat')
  expect(await db.rows.get('kas')).toEqual({ ...wallet, position: 1 })
  vi.mocked(send).mockRejectedValueOnce(new Error('Sambungan terputus'))
  await moveRows([{ ...wallet, position: 2 }])
  expect((await db.rows.get('kas'))?.position).toBe(1)
  expect(useUI.getState().preview).toBeUndefined()
  expect(localStorage.getItem('ll-pin')).toBe('hash-lama')
  await historyStep()
  expect(await db.rows.get('kas')).toEqual(wallet)
  await db.delete()
  selectCache('initial')
})
