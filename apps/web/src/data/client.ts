import {
  focusResult,
  failure,
  user,
  version,
  type Viewer,
  type Change,
} from '@dailyhub/shared/contracts'
import type { ZodType } from 'zod'
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}
let viewer: Viewer | undefined,
  revision = 0,
  refresh: Promise<Viewer> | undefined
export function bind(account: Viewer, rev: number) {
  viewer = account
  revision = rev
}
export const current = () => viewer
export async function api<T>(
  path: string,
  schema: ZodType<T>,
  body?: unknown,
  retry = true,
): Promise<T> {
  if (!navigator.onLine)
    throw Error('Mode luring hanya untuk membaca. Sambungkan kembali untuk menyimpan.')
  const res = await fetch('/api/' + path, {
    credentials: 'same-origin',
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'X-DailyHub': '1',
      ...(viewer ? { 'X-Ledger-User': viewer.id } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (res.status === 401 && retry) {
    try {
      refresh ??= api('auth/refresh', user, {}, false).finally(() => {
        refresh = undefined
      })
      const refreshed = await refresh
      if (viewer && refreshed.id !== viewer.id) throw Error('Sesi berubah.')
    } catch {
      if (viewer) location.reload()
      throw new HttpError('Masuk untuk melanjutkan.', 401)
    }
    return api(path, schema, body, false)
  }
  const parsed: unknown = await res.json()
  if (!res.ok) {
    const problem = failure.safeParse(parsed)
    throw new HttpError(problem.data?.error.message ?? 'Server tidak tersedia.', res.status)
  }
  return schema.parse(parsed)
}
export async function logTime(id: string, seconds: number) {
  const result = await api('focus', focusResult, { id, seconds, revision })
  revision = result.revision
  return result.task
}
export async function send(patch: Partial<Omit<Change, 'revision'>>) {
  const saved = await api('changes', version, { ...patch, revision })
  revision = saved.revision
}
let pending = Promise.resolve()
export function serial(fn: () => Promise<void>) {
  const job = pending.then(fn)
  pending = job.catch(() => undefined)
  return job
}
export const flush = () => pending
