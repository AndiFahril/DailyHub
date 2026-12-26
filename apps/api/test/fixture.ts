import { inject } from 'vitest'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createApp } from '../src/server'
import { loadConfig } from '../src/config'
import { connect } from '../src/db/client'
import { migrate } from '../src/db/migrations'
export const signup = () => ({
  email: randomUUID() + '@example.org',
  password: 'uji panjang 42',
  zone: 'Asia/Makassar',
  name: 'Dewi',
})
export async function fixture(personal = false) {
  const path = join(inject('ledgerTestDir'), randomUUID() + '_test.db')
  const config = loadConfig({
    ...process.env,
    NODE_ENV: 'test',
    MODE: personal ? 'personal' : 'multi-user',
    HOST: '127.0.0.1',
    API_PORT: '3180',
    SMTP_URL: '',
    SMTP_FROM: '',
    ORIGIN: 'http://localhost:5173',
    BOOTSTRAP_CODE: 'kode-tes-pribadi-2026',
    INVITE_CODE: '',
    TRUST_PROXY: 'false',
    LOG_LEVEL: 'silent',
    DATABASE_URL: process.env.PG_TEST_URL ?? 'file:' + path,
  })
  const db = connect(config.DATABASE_URL)
  for (let i = 0; i < 2; i++) await migrate(db, !!process.env.PG_TEST_URL)
  const app = await createApp(config, db)
  async function request(url: string, cookie = '', body?: object, extra: Record<string, string> = {}) {
    const r = await app.inject({
      url,
      method: body ? 'POST' : 'GET',
      headers: { 'x-dailyhub': '1', cookie, ...extra },
      payload: body,
    })
    return {
      code: r.statusCode,
      body: r.json(),
      cookie: r.cookies.map((x) => x.name + '=' + x.value).join('; '),
      cookies: r.cookies,
    }
  }
  const register = async () => request('/api/auth/register', '', signup())
  return {
    config,
    db,
    request,
    register,
    close: async () => {
      await app.close()
    },
  }
}
