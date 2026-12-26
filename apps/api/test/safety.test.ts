import { it, expect } from 'vitest'
import { fixture, signup } from './fixture'
import { organization } from '@dailyhub/shared/domain/schema'
import { loadConfig } from '../src/config'
it('memblokir basis data uji yang salah, registrasi berulang dan brute force', async () => {
  const { request, config, db, close } = await fixture()
  try {
    expect(() =>
      loadConfig({ ...config, TRUST_PROXY: 'false', DATABASE_URL: 'file:pribadi.db' }),
    ).toThrow('DATABASE_URL')
    const identity = signup()
    const created = await request('/api/auth/register', '', identity)
    expect(created.code).toBe(200)
    const saved = await db.user.findUniqueOrThrow({ where: { email: identity.email } })
    expect(saved.hash.startsWith('$argon2id$')).toBe(true)
    expect((await request('/api/auth/register', '', identity)).code).toBe(409)
    for (let attempt = 0; attempt < 9; attempt++) {
      const reply = await request('/api/auth/login', '', { email: 'tanpa-surel', password: 'pendek' })
      expect(reply.code).toBe(attempt < 8 ? 400 : 429)
    }
  } finally {
    await close()
  }
})
it('sampah lewat 30 hari tidak tersedia, perubahan tanpa preferensi tidak boleh mengganti akun', async () => {
  const { register, request, close } = await fixture()
  try {
    const { cookie } = await register()
    const item = {
      ...organization(),
      kind: 'note',
      id: 'lama',
      name: 'Agenda',
      html: '<p>Januari</p>',
      deleted: Date.now() - 31 * 86400000,
    }
    expect((await request('/api/changes', cookie, { revision: 0, rows: [item] })).code).toBe(200)
    expect((await request('/api/snapshot', cookie)).body.rows).toHaveLength(0)
    expect((await request('/api/entries/lama/restore', cookie, { revision: 1 })).code).toBe(404)
    expect((await request('/api/changes', cookie, { revision: 1, replace: true })).code).toBe(400)
  } finally {
    await close()
  }
})
