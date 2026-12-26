import { z } from 'zod'
import { schema, prefsSchema, zone, kinds, title } from './domain/schema'
const password = z.string().min(12, 'Minimal 12 karakter.').max(160, 'Maksimal 160 karakter.')
export const credentials = z.object({
  email: z.string().trim().email('Alamat surel tidak valid.').max(254).toLowerCase(),
  password,
})
export const newPassword = password.refine((value) => {
  const normalized = value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return (
    value.trim().length >= 12 &&
    !/^(.)\1+$/.test(value) &&
    !/^(?:password|passw0rd|qwerty(?:uiop|asdfgh)?|admin|administrator|letmein|iloveyou|katasandi|indonesia|dailyhub|welcome|abc(?:defghijklmnopqrstuvwxyz)?|changeme|rahasia|monkey|dragon|football|bismillah)\d*$/.test(
      normalized,
    ) &&
    ![
      '1234567890',
      '0123456789',
      '123456',
      '1234',
      '123',
      '9876543210',
      'abc123',
      'password',
      'qwerty',
    ].some((pattern) => pattern.repeat(54).startsWith(normalized) && normalized.length >= 10)
  )
}, 'Gunakan frasa yang lebih unik, minimal 12 karakter.')
export const emailRequest = credentials.pick({ email: true })
export const resetRequest = emailRequest.extend({
  code: z.string().trim().min(1).max(128),
  next: newPassword,
})
export const confirmPassword = z.object({ current: password })
export const recoveryCodes = z.object({ codes: z.array(z.string()).length(10) })
export const registration = credentials.extend({
  password: newPassword,
  name: title.max(60),
  zone,
  code: z.string().max(256).optional(),
})
export const changePassword = z.object({ current: password, next: newPassword })
export const user = z.object({ id: z.string(), email: z.string(), zone })
export const mode = z.object({
  mode: z.enum(['personal', 'multi-user']),
  registration: z.boolean(),
  requiresCode: z.boolean(),
  emailReset: z.boolean(),
})
export const failure = z.object({ error: z.object({ code: z.string(), message: z.string() }) })
export const ok = z.object({ ok: z.literal(true) })
export const version = z.object({ revision: z.int().min(0) })
export const changes = version
  .extend({
    rows: z.array(schema).max(50000).default([]),
    remove: z.array(title.max(160)).max(50000).default([]),
    prefs: prefsSchema.optional(),
    replace: z.boolean().default(false),
  })
  .refine((x) => !x.replace || !!x.prefs, 'Pemulihan penuh memerlukan preferensi.')
export const snapshot = version.extend({ rows: z.array(schema), prefs: prefsSchema })
export const pages = z.object({
  kind: z.enum(kinds).optional(),
  q: z.string().trim().max(120).optional(),
  cursor: title.optional(),
  limit: z.coerce.number().int().min(1).max(250).default(50),
  trash: z.enum(['0', '1']).default('0'),
})
export const collection = z.object({ rows: z.array(schema), cursor: z.string().nullable() })
export const target = z.object({ id: title })
export const auditList = z.array(z.object({ id: title, action: title, at: z.string(), count: z.int() }))
export const exchangeFormat = z.enum(['json', 'csv', 'ics'])
export const fileQuery = z.object({ format: exchangeFormat })
export const document = fileQuery.extend({ content: z.string().max(100000000) })
export type Change = z.output<typeof changes>
export type Viewer = z.output<typeof user>
export type Snapshot = z.output<typeof snapshot>
export const errors = {
  400: failure,
  401: failure,
  403: failure,
  404: failure,
  409: failure,
  413: failure,
  429: failure,
  500: failure,
}

export const financeQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[012])$/) })
export const financeReport = z.object({
  totals: z.object({ income: z.number(), expense: z.number(), net: z.number() }),
  wallets: z.array(z.object({ id: title, name: title, amount: z.number() })),
  budgets: z.array(z.object({ id: title, used: z.number(), percent: z.number(), warning: z.string() })),
  progress: z.array(
    z.object({
      id: title,
      paid: z.number(),
      remaining: z.number(),
      percent: z.number(),
      eta: z.string(),
    }),
  ),
})

export const calendarRange = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((r) => r.from <= r.to && Date.parse(r.to) - Date.parse(r.from) <= 366 * 86400000)
export const agenda = z.array(
  z.object({
    id: title,
    kind: z.enum(['tx', 'debt', 'event']),
    name: title,
    occ: z.iso.date(),
    start: z.iso.datetime(),
    end: z.iso.datetime(),
    all: z.boolean(),
    offsets: z.array(z.int()),
    column: z.int(),
    columns: z.int(),
  }),
)

export const facets = z.object({ folders: z.array(z.string()), tags: z.array(title) })
export const focusInput = version.extend({ id: title, seconds: z.int().min(1).max(10800) })
export const focusResult = version.extend({ task: schema.refine((x) => x.kind === 'task') })

export const bundle = z.object({
  version: z.literal(1),
  rows: z.array(schema).max(50000),
  prefs: prefsSchema,
})
export const preview = bundle.partial({ version: true, prefs: true })
