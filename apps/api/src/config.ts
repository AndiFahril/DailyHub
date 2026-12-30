import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { config } from 'dotenv'
import { z } from 'zod'
const root = existsSync('pnpm-workspace.yaml') ? process.cwd() : resolve('../..')
config({ path: resolve(root, '.env'), quiet: true })
const environment = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']),
    MODE: z.enum(['personal', 'multi-user']),
    DATABASE_URL: z.string().regex(/^(file:.+|postgres(ql)?:\/\/.+)/),
    ORIGIN: z
      .string()
      .url()
      .refine(
        (s) =>
          URL.canParse(s) &&
          ['http:', 'https:'].includes(new URL(s).protocol) &&
          new URL(s).origin === s,
        'Gunakan origin tanpa path atau garis miring akhir.',
      ),
    HOST: z.enum(['127.0.0.1', '0.0.0.0', '::']),
    API_PORT: z.coerce.number().int().min(1).max(65535),
    WEB_PORT: z.coerce.number().int().min(1).max(65535),
    SMTP_URL: z.union([z.literal(''), z.url({ protocol: /^smtps$/ })]).default(''),
    SMTP_FROM: z.union([z.literal(''), z.email()]).default(''),
    BOOTSTRAP_CODE: z.string().default(''),
    INVITE_CODE: z.string().default(''),
    TRUST_PROXY: z.enum(['true', 'false']).transform((v) => v === 'true'),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']),
  })
  .superRefine((v, c) => {
    const reject = (key: string, message: string) => c.addIssue({ code: 'custom', path: [key], message })
    if (Boolean(v.SMTP_URL) !== Boolean(v.SMTP_FROM))
      reject('SMTP_URL', 'Isi SMTPS dan SMTP_FROM bersama.')
    if (v.NODE_ENV === 'development') {
      if (v.API_PORT === v.WEB_PORT) reject('API_PORT', 'Harus berbeda dari WEB_PORT.')
    }
    if (v.MODE === 'personal' && v.BOOTSTRAP_CODE.length < 16)
      reject('BOOTSTRAP_CODE', 'Mode personal perlu kode minimal 16 karakter.')
    if (v.INVITE_CODE && v.INVITE_CODE.length < 16) reject('INVITE_CODE', 'Minimal 16 karakter.')
    if (
      v.NODE_ENV === 'production' &&
      (!v.ORIGIN.startsWith('https://') || v.DATABASE_URL.startsWith('file:'))
    )
      reject('ORIGIN', 'Produksi memerlukan HTTPS dan PostgreSQL.')
    if (v.NODE_ENV === 'test' && !v.DATABASE_URL.includes('_test'))
      reject('DATABASE_URL', 'Nama basis data uji wajib memuat _test.')
    if (!v.DATABASE_URL.startsWith('file:')) {
      try {
        const url = new URL(v.DATABASE_URL)
        if (!url.hostname || url.pathname.length < 2) throw Error()
      } catch {
        reject('DATABASE_URL', 'Alamat PostgreSQL tidak valid.')
      }
    }
  })
export type Config = z.infer<typeof environment>
export function loadConfig(input: unknown = process.env) {
  const raw = input as NodeJS.ProcessEnv
  const local = raw?.NODE_ENV === 'development'
  const result = environment.safeParse({
    ...raw,
    HOST: raw?.HOST ?? (raw?.VERCEL ? '0.0.0.0' : undefined),
    API_PORT: raw?.API_PORT ?? raw?.PORT ?? (raw?.VERCEL ? 3100 : undefined),
    WEB_PORT: raw?.WEB_PORT ?? (local ? undefined : 5173),
    TRUST_PROXY: raw?.TRUST_PROXY ?? (raw?.VERCEL ? 'true' : undefined),
    LOG_LEVEL: raw?.LOG_LEVEL ?? (raw?.VERCEL ? 'info' : undefined),
  })
  if (!result.success)
    throw Error(
      'Konfigurasi salah — ' +
        result.error.issues
          .map((x) => x.path.join('.') + ' tidak valid atau belum diisi di .env — ' + x.message)
          .join(', '),
    )
  const env = result.data
  if (local && /^http:\/\/localhost(:\d+)?$/.test(env.ORIGIN))
    env.ORIGIN = 'http://localhost:' + env.WEB_PORT
  if (env.DATABASE_URL.startsWith('file:'))
    env.DATABASE_URL = 'file:' + resolve(root, env.DATABASE_URL.slice(5))
  return env
}
