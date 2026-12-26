import { it, expect } from 'vitest'
import { fixture, signup } from './fixture'
import { loadConfig } from '../src/config'
it('pemilik tunggal, rotasi, logout dan pencabutan kata sandi', async () => {
  const { request, config, close } = await fixture(true)
  try {
    expect(() => loadConfig({ ...config, NODE_ENV: 'production' })).toThrow()
    const input = signup(),
      url = '/api/auth/'
    expect((await request(url + 'resume', '', {})).body).toBeNull()
    expect((await request('/health')).code).toBe(200)
    expect((await request('/ready')).code).toBe(200)
    expect((await request('/docs/json')).code).toBe(200)
    expect((await request(url + 'register', '', input)).code).toBe(403)
    const r = await request(url + 'register', '', { ...input, code: config.BOOTSTRAP_CODE })
    expect(r.code).toBe(200)
    expect(r.cookies.every((c) => c.httpOnly && c.sameSite === 'Strict')).toBe(true)
    expect(
      (await request(url + 'register', '', { ...signup(), code: config.BOOTSTRAP_CODE })).code,
    ).toBe(403)
    expect((await request(url + 'resume', r.cookie, {})).body.email).toBe(input.email)
    const next = await request(url + 'refresh', r.cookie, {})
    expect(next.code).toBe(200)
    expect((await request(url + 'refresh', r.cookie, {})).code).toBe(401)
    expect((await request(url + 'me', r.cookie)).code).toBe(401)
    expect((await request(url + 'logout', next.cookie, {})).code).toBe(200)
    expect((await request(url + 'me', next.cookie)).code).toBe(401)
    const login = await request(url + 'login', '', input)
    expect(login.code).toBe(200)
    expect(
      (
        await request(url + 'password', login.cookie, {
          current: input.password,
          next: input.password + 'x',
        })
      ).code,
    ).toBe(200)
    expect((await request(url + 'me', login.cookie)).code).toBe(401)
  } finally {
    await close()
  }
})
it('menolak origin, CSRF, dan identitas berbeda', async () => {
  const { register, request, close } = await fixture()
  try {
    const a = await register(),
      b = await register()
    expect(a.code).toBe(200)
    expect(
      (await request('/api/snapshot', a.cookie, undefined, { origin: 'http://evil.invalid' })).code,
    ).toBe(403)
    expect((await request('/api/changes', a.cookie, { revision: 0 }, { 'x-dailyhub': '0' })).code).toBe(
      403,
    )
    expect(
      (await request('/api/changes', a.cookie, { revision: 0 }, { 'x-ledger-user': b.body.id })).code,
    ).toBe(401)
  } finally {
    await close()
  }
})
