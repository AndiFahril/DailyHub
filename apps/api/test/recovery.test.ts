import { it, expect, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { newPassword } from '@dailyhub/shared/contracts'
import { loadConfig } from '../src/config'
import { fixture, signup } from './fixture'
const send = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: send }) } }))
const path = '/api/auth/'
it('menolak konflik port dan konfigurasi SMTP parsial', () => {
  const local = {
    NODE_ENV: 'development',
    DATABASE_URL: 'file:dev.db',
    MODE: 'multi-user',
    HOST: '127.0.0.1',
    ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    TRUST_PROXY: 'false',
    API_PORT: '3100',
    WEB_PORT: '5190',
  }
  expect(loadConfig(local).ORIGIN).toBe('http://localhost:5190')
  expect(() => loadConfig({ ...local, WEB_PORT: '3100' })).toThrow('API_PORT')
  expect(() => loadConfig({ ...local, API_PORT: undefined })).toThrow('API_PORT')
  expect(() => loadConfig({ ...local, SMTP_URL: 'smtps://example.org' })).toThrow('SMTP_URL')
  expect(
    loadConfig({ ...local, SMTP_URL: 'smtps://mail.example.org:465', SMTP_FROM: 'test@example.org' })
      .SMTP_FROM,
  ).toBe('test@example.org')
})
it('menolak sandi umum saat membuat sandi baru', () => {
  for (const example of [
    'password1234',
    '123456789012',
    'Qwerty123456!',
    'aaaaaaaaaaaa',
    '            ',
  ])
    expect(newPassword.safeParse(example).success).toBe(false)
})
it('konfirmasi, regenerasi, sekali pakai dan pencabutan sesi', async () => {
  const { request, close, db } = await fixture()
  try {
    const input = signup(),
      account = await request(path + 'register', '', input)
    const other = await request(path + 'login', '', input)
    const issue = (current: string) => request(path + 'codes', account.cookie, { current })
    expect((await issue('Sandi yang salah')).code).toBe(400)
    const old = await issue(input.password)
    const codes: string[] = (await issue(input.password)).body.codes
    expect(new Set(codes).size).toBe(10)
    const records = await db.recovery.findMany({ where: { owner: account.body.id } })
    expect(records.map((r) => r.digest).sort()).toEqual(
      codes.map((c) => createHash('sha256').update(c).digest('hex')).sort(),
    )
    const next = 'Buku baru di ruang baca'
    const reset = (code: string) => request(path + 'reset', '', { email: input.email, code, next })
    expect((await reset(old.body.codes[0])).code).toBe(400)
    expect((await reset(codes[0])).code).toBe(200)
    expect((await reset(codes[0])).code).toBe(400)
    for (const s of [account, other]) {
      expect((await request(path + 'me', s.cookie)).code).toBe(401)
      expect((await request(path + 'refresh', s.cookie, {})).code).toBe(401)
    }
    expect((await request(path + 'login', '', { ...input, password: next })).code).toBe(200)
    expect(await db.audit.count({ where: { owner: account.body.id, action: 'Pemulihan akun' } })).toBe(1)
  } finally {
    await close()
  }
})
it('token surel netral, kedaluwarsa dan sekali pakai', async () => {
  const { request, close, db, config } = await fixture()
  try {
    const input = signup(),
      account = await request(path + 'register', '', input)
    const email = (address: string) => request(path + 'email', '', { email: address })
    await email(input.email)
    expect(send).not.toHaveBeenCalled()
    config.SMTP_URL = 'smtps://example.org'
    config.SMTP_FROM = 'no-reply@example.org'
    config.MODE = 'personal'
    await email(input.email)
    config.MODE = 'multi-user'
    expect((await email(signup().email)).body).toEqual((await email(input.email)).body)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    const token = () => String(send.mock.lastCall?.[0].text).split('\n').at(-1)
    const reset = () =>
      request(path + 'reset', '', { email: input.email, code: token(), next: 'Lemari lantai tujuh' })
    expect(token()).toHaveLength(43)
    const where = { owner: account.body.id, kind: 'email' }
    const row = await db.recovery.findFirstOrThrow({ where })
    expect(Date.parse(row.expires!) - Date.now()).toBeGreaterThan(890000)
    expect(row.digest).not.toBe(token())
    await db.recovery.updateMany({ where, data: { expires: new Date(0).toISOString() } })
    expect((await reset()).code).toBe(400)
    await email(input.email)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    expect((await reset()).code).toBe(200)
    expect((await reset()).code).toBe(400)
  } finally {
    await close()
  }
})
it('membatasi percobaan per alamat', async () => {
  const { request, close } = await fixture()
  try {
    const data = { email: signup().email, code: 'tidak-valid', next: 'Kebun hijau bulan Mei' }
    for (let i = 0; i < 6; i++)
      expect((await request(path + 'reset', '', data)).code).toBe(i === 5 ? 429 : 400)
  } finally {
    await close()
  }
})
