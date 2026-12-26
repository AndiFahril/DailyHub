import { expect, it } from 'vitest'
import { fixture } from './fixture'
import { group, repeatDefaults, type Tx } from '@dailyhub/shared/domain/schema'
import { seed } from '@dailyhub/shared/seed'
import { decode, encode, sanitize } from '../src/domain/storage'
const data = group(seed(new Date('2026-03-01T10:00:00Z')))
const tx: Tx = {
  ...data.tx[0],
  ...repeatDefaults,
  name: 'Angkot pagi',
  amount: 1.25,
  start: '2024-01-31T13:00',
  freq: 'Bulanan',
  until: '2024-03-31',
}
it('menyimpan sen, waktu UTC, dan memeriksa berkas', () => {
  const payload = encode(tx, 'Asia/Makassar')
  expect(JSON.parse(payload).row).toMatchObject({ start: '2024-01-31T05:00:00.000Z', amount: 125 })
  expect(decode(payload)).toEqual(tx)
  expect(() => encode({ ...tx, start: '2024-03-10T02:15' }, 'America/New_York')).toThrow()
  for (const photo of ['png', 'jpeg', 'webp'])
    expect(() => sanitize({ ...tx, photo: 'data:image/' + photo + ';base64,QUJD' })).toThrow()
  for (const [mime, magic] of [
    ['png', '89504e470d0a1a0a'],
    ['jpeg', 'ffd8ff'],
    ['webp', '524946460000000057454250'],
  ]) {
    const photo = 'data:image/' + mime + ';base64,' + Buffer.from(magic, 'hex').toString('base64')
    expect(sanitize({ ...tx, photo })).toMatchObject({ photo })
  }
})
it('transaksi atomik, saldo antar akun, pencarian, cursor, cicilan, jatuh tempo dan pemulihan', async () => {
  const { register, request, close } = await fixture()
  try {
    const a = (await register()).cookie,
      b = (await register()).cookie
    const post = (body: object) => request('/api/changes', a, body)
    for (const amount of [-1, 0, 0.001])
      expect((await post({ revision: 0, rows: [{ ...tx, amount }] })).code).toBe(400)
    expect((await post({ revision: 0, rows: [tx] })).code).toBe(400)
    const rows = [...data.category, ...data.wallet, ...data.budget, ...data.goal, ...data.debt, tx]
    expect((await post({ revision: 0, rows })).code).toBe(200)
    expect((await post({ revision: 0, rows })).code).toBe(409)
    expect((await request('/api/finance/posting', a, {})).body.revision).toBe(2)
    expect((await request('/api/finance/posting', a, {})).body.revision).toBe(2)
    expect(
      (await request('/api/finance?month=2024-01', a)).body.totals.income +
        (await request('/api/finance?month=2024-01', a)).body.totals.expense,
    ).toBe(1.25)
    const page = '/api/entries?kind=tx&q=Angkot&limit=1'
    const first = (await request(page, a)).body
    expect(first.cursor).toBeTruthy()
    expect((await request(page + '&cursor=' + first.cursor, a)).body.rows[0].id).not.toBe(first.cursor)
    expect((await request(page, b)).body.rows).toHaveLength(0)
    expect((await post({ revision: 2, remove: [tx.id] })).code).toBe(200)
    const path = '/api/entries/' + tx.id + '/restore'
    expect((await request(path, b, { revision: 0 })).code).toBe(404)
    expect((await request(path, a, { revision: 3 })).code).toBe(200)
    expect((await request('/api/audit', a)).body).toHaveLength(4)
    expect((await request('/api/audit', b)).body).toHaveLength(0)
  } finally {
    await close()
  }
})
