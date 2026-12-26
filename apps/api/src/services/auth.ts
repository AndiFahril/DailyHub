import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import type { z } from 'zod'
import { type registration, type credentials, type changePassword } from '@dailyhub/shared/contracts'
import { defaults } from '@dailyhub/shared/domain/schema'
import type { Config } from '../config'
import type { AuthRepo } from '../repositories/auth'
import { AppError, unauthorized, bad } from '../errors'
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const secret = () => randomBytes(32).toString('base64url')
export const ttl = { access: 600, refresh: 604800 }
function issue() {
  const access = secret(),
    refresh = secret()
  const end = (k: keyof typeof ttl) => new Date(Date.now() + ttl[k] * 1000).toISOString()
  return {
    access,
    refresh,
    tokens: {
      access: digest(access),
      refresh: digest(refresh),
      expires: end('access'),
      deadline: end('refresh'),
    },
  }
}
export const protect = (s: string) =>
  hash(s, { algorithm: 2, memoryCost: 19456, timeCost: 3, parallelism: 1 })
export class Auth {
  constructor(
    private repo: AuthRepo,
    private config: Config,
  ) {}
  private attempts = new Map<string, { count: number; until: number }>()
  private attempt(key: string) {
    const now = Date.now()
    const entry = this.attempts.get(key)
    if (entry && entry.until > now) {
      if (entry.count >= 5)
        throw new AppError(429, 'LIMIT', 'Terlalu banyak percobaan. Coba lagi nanti.')
      entry.count++
    } else {
      if (this.attempts.size >= 10000) {
        for (const [k, v] of this.attempts) if (v.until <= now) this.attempts.delete(k)
        if (this.attempts.size >= 10000) throw new AppError(429, 'LIMIT', 'Coba lagi nanti.')
      }
      this.attempts.set(key, { count: 1, until: now + 900000 })
    }
  }
  private get emailEnabled() {
    return this.config.MODE === 'multi-user' && !!this.config.SMTP_URL && !!this.config.SMTP_FROM
  }
  async codes(owner: string, current: string) {
    const key = 'confirm:' + owner
    this.attempt(key)
    const found = await this.repo.account(owner)
    if (!found || !(await verify(found.hash, current))) throw bad('Konfirmasi gagal.')
    this.attempts.delete(key)
    const codes = Array.from({ length: 10 }, () => randomBytes(16).toString('hex'))
    await this.repo.replace(owner, found.hash, 'code', codes.map(digest))
    return { codes }
  }
  requestEmail(email: string) {
    if (!this.emailEnabled) return
    try {
      this.attempt('email:' + email)
    } catch {
      return
    }
    void this.sendEmail(email).catch(() =>
      console.error('Pengiriman pemulihan gagal. Periksa SMTP dan database.'),
    )
  }
  private async sendEmail(email: string) {
    const found = await this.repo.identity(email)
    if (!found) return
    const token = secret()
    await this.repo.replace(found.id, found.hash, 'email', [digest(token)])
    const { default: mailer } = await import('nodemailer')
    await mailer.createTransport(this.config.SMTP_URL).sendMail({
      from: this.config.SMTP_FROM,
      to: email,
      subject: 'Pemulihan akun DailyHub',
      text:
        'Masukkan kode ini di menu Lupa password? dalam 15 menit. Jangan bagikan kode ini. Abaikan bila Anda tidak meminta pemulihan.\n' +
        token,
    })
  }
  async reset(email: string, code: string, next: string) {
    const key = 'reset:' + email
    this.attempt(key)
    const found = await this.repo.identity(email)
    const kind = code.length === 43 ? 'email' : 'code'
    const invalid = bad('Kode tidak valid atau kedaluwarsa.')
    if (
      !found ||
      (this.config.MODE === 'personal' && found.slot !== 'owner') ||
      (kind === 'email' && !this.emailEnabled) ||
      !(await this.repo.valid(found.id, digest(code), kind))
    )
      throw invalid
    if (await verify(found.hash, next)) throw bad('Gunakan kata sandi baru yang berbeda.')
    try {
      await this.repo.password(found.id, found.hash, await protect(next), 'Pemulihan akun', digest(code))
    } catch (e) {
      if (e instanceof AppError) throw invalid
      throw e
    }
    this.attempts.delete(key)
    this.attempts.delete('login:' + email)
  }
  async mode() {
    const personal = this.config.MODE === 'personal'
    return {
      mode: this.config.MODE,
      emailReset: this.emailEnabled,
      registration: !personal || !(await this.repo.ownerExists()),
      requiresCode: personal || !!this.config.INVITE_CODE,
    }
  }
  private async begin(account: { id: string; email: string; zone: string; hash: string }) {
    const pair = issue()
    const { id, email, zone } = account
    await this.repo.start(id, pair.tokens, account.hash)
    return { user: { id, email, zone }, access: pair.access, refresh: pair.refresh }
  }
  async register(input: z.infer<typeof registration>) {
    const personal = this.config.MODE === 'personal',
      code = personal ? this.config.BOOTSTRAP_CODE : this.config.INVITE_CODE
    if (
      (personal && (await this.repo.ownerExists())) ||
      (code && !timingSafeEqual(Buffer.from(digest(input.code ?? '')), Buffer.from(digest(code))))
    )
      throw new AppError(403, 'REGISTRATION', 'Pendaftaran ditutup atau kode salah.')
    const saved = await this.repo.create({
      id: randomUUID(),
      email: input.email,
      zone: input.zone,
      slot: personal ? 'owner' : null,
      hash: await protect(input.password),
      prefs: JSON.stringify({ ...defaults, name: input.name }),
    })
    return this.begin(saved)
  }
  async login(input: z.infer<typeof credentials>) {
    this.attempt('login:' + input.email)
    const found = await this.repo.identity(input.email)
    const matches = found
      ? await verify(found.hash, input.password)
      : await protect(input.password).then(() => false)
    if (!found || !matches || (this.config.MODE === 'personal' && found.slot !== 'owner'))
      throw new AppError(401, 'LOGIN', 'Surel atau kata sandi tidak sesuai.')
    this.attempts.delete('login:' + input.email)
    return this.begin(found)
  }
  async me(access?: string) {
    if (!access) throw unauthorized()
    const account = await this.repo.resolve(digest(access))
    if (this.config.MODE === 'personal' && account.slot !== 'owner') throw unauthorized()
    return account
  }
  async refresh(token?: string) {
    if (!token) throw unauthorized()
    const pair = issue()
    const user = await this.repo.rotate(digest(token), pair.tokens)
    if (this.config.MODE === 'personal' && user.slot !== 'owner') throw unauthorized()
    return { user, access: pair.access, refresh: pair.refresh }
  }
  async logout(token?: string) {
    if (token) await this.repo.revoke(digest(token))
  }
  async password(owner: string, input: z.infer<typeof changePassword>) {
    const key = 'confirm:' + owner
    this.attempt(key)
    const found = await this.repo.account(owner)
    if (!found || !(await verify(found.hash, input.current))) throw bad('Kata sandi lama salah.')
    this.attempts.delete(key)
    if (input.current === input.next) throw bad('Gunakan kata sandi baru yang berbeda.')
    await this.repo.password(owner, found.hash, await protect(input.next))
  }
}
