import { randomUUID } from 'node:crypto'
import { prefsSchema, type Row } from '@dailyhub/shared/domain/schema'
import type { Change, Viewer, pages } from '@dailyhub/shared/contracts'
import { type z } from 'zod'
import { conflict, bad } from '../errors'
import { decode, encode, searchable } from '../domain/storage'
import type { Database, Tx } from '../db/client'
const expiry = () => new Date(Date.now() - 30 * 86400000).toISOString()

export class LedgerRepo {
  constructor(
    private db: Database,
    readonly pg: boolean,
  ) {}
  async snapshot(owner: string) {
    return this.db.$transaction(
      async (tx) => {
        const person = await tx.user.findUniqueOrThrow({
          where: { id: owner },
          select: { revision: true, prefs: true },
        })
        const entries = await tx.entry.findMany({
          where: {
            owner,
            OR: [{ deleted: null }, { kind: { in: ['task', 'note'] }, deleted: { gt: expiry() } }],
          },
          select: { payload: true, deleted: true },
          orderBy: { id: 'asc' },
        })
        return {
          rows: entries
            .map((e) => {
              const row = decode(e.payload)
              if (e.deleted && (row.kind === 'note' || row.kind === 'task'))
                row.deleted = Date.parse(e.deleted)
              return row
            })
            .filter((r) => !(r.demo && 'deleted' in r && r.deleted)),
          prefs: prefsSchema.parse(JSON.parse(person.prefs)),
          revision: person.revision,
        }
      },
      { timeout: 30000, ...(this.pg ? { isolationLevel: 'RepeatableRead' as const } : {}) },
    )
  }
  async recurring(owner: string) {
    const [user, entries] = await this.db.$transaction([
      this.db.user.findUniqueOrThrow({ where: { id: owner }, select: { revision: true } }),
      this.db.entry.findMany({
        where: { owner, kind: 'tx', deleted: null, NOT: { payload: { contains: '"freq":"Tidak"' } } },
        select: { payload: true },
      }),
    ])
    return { revision: user.revision, rows: entries.map((r) => decode(r.payload)) }
  }
  async page(owner: string, q: z.output<typeof pages>) {
    const where = {
      owner,
      kind: q.kind,
      deleted: q.trash === '1' ? { gt: expiry() } : null,
      id: q.cursor ? { gt: q.cursor } : undefined,
    }
    let result: { id: string; payload: string }[]
    if (q.q && this.pg) {
      const id = q.cursor ?? '',
        kind = q.kind ?? '',
        trash = q.trash === '1',
        since = expiry()
      result = await this.db
        .$queryRaw`SELECT id,payload FROM "Entry" WHERE owner=${owner} AND id>${id} AND (kind=${kind} OR ${kind}='') AND ((${trash} AND deleted>${since}) OR (NOT ${trash} AND deleted IS NULL)) AND to_tsvector('simple',search) @@ plainto_tsquery('simple',${q.q}) ORDER BY id LIMIT ${q.limit + 1}`
    } else {
      result = await this.db.entry.findMany({
        where: {
          ...where,
          AND: (q.q?.toLowerCase().split(/\s+/) ?? []).map((token) => ({ search: { contains: token } })),
        },
        select: { id: true, payload: true },
        orderBy: { id: 'asc' },
        take: q.limit + 1,
      })
    }
    return {
      rows: result.slice(0, q.limit).map((x) => decode(x.payload)),
      cursor: result.length > q.limit ? result[q.limit - 1].id : null,
    }
  }
  lookup(owner: string, id: string) {
    return this.db.entry.findFirst({
      where: { owner, id, OR: [{ deleted: null }, { deleted: { gt: expiry() } }] },
    })
  }
  audit(owner: string) {
    return this.db.audit.findMany({
      where: { owner },
      orderBy: { at: 'desc' },
      take: 100,
      select: { id: true, at: true, action: true, count: true },
    })
  }
  private async put(tx: Tx, viewer: Viewer, rows: Row[], at: string) {
    const owner = viewer.id
    for (let i = 0; i < rows.length; i += 250) {
      const batch = rows.slice(i, i + 250)
      await tx.entry.deleteMany({ where: { owner, id: { in: batch.map((x) => x.id) } } })
      await tx.entry.createMany({
        data: batch.map((r) => ({
          owner,
          id: r.id,
          kind: r.kind,
          payload: encode(r, viewer.zone),
          search: searchable(r),
          updated: at,
          deleted: 'deleted' in r && r.deleted ? new Date(r.deleted).toISOString() : null,
        })),
      })
    }
  }
  async commit(viewer: Viewer, patch: Change, action: string, check: (rows: Row[]) => void) {
    const owner = viewer.id,
      at = new Date().toISOString()
    await this.db.$transaction(
      async (tx) => {
        const changed = await tx.user.updateMany({
          where: { id: owner, revision: patch.revision },
          data: {
            revision: { increment: 1 },
            prefs: patch.prefs ? JSON.stringify(patch.prefs) : undefined,
          },
        })
        if (!changed.count) throw conflict()
        if (patch.replace) await tx.entry.deleteMany({ where: { owner } })
        else if (patch.rows.length || patch.remove.length) {
          const checkAll =
            patch.remove.length > 0 ||
            patch.rows.length > 250 ||
            patch.rows.some((r) => r.kind === 'category' || r.kind === 'wallet' || r.kind === 'foods')
          const related = [
            ...(patch.rows.some((r) => r.kind === 'tx' || r.kind === 'budget')
              ? ['wallet', 'category', 'budget']
              : []),
            ...(patch.rows.some(
              (r) =>
                r.kind === 'foods' ||
                r.kind === 'food_logs' ||
                r.kind === 'daily_habits' ||
                r.kind === 'user_health_profile',
            )
              ? ['foods', 'daily_habits', 'user_health_profile']
              : []),
          ]
          const OR = checkAll
            ? undefined
            : [{ id: { in: patch.rows.map((r) => r.id) } }, { kind: { in: related } }]
          const existing = await tx.entry.findMany({
            where: { owner, deleted: null, OR },
            select: { id: true, kind: true, payload: true },
          })
          const merged = new Map(existing.map((r) => [r.id, r]))
          if (
            action === 'Transaksi berkala' &&
            patch.rows.some((r) => r.kind === 'tx' && r.freq === 'Tidak' && merged.has(r.id))
          )
            throw bad('ID transaksi berkala sudah digunakan.')
          const kinds = new Map(existing.map((r) => [r.id, r.kind]))
          for (const id of patch.remove) merged.delete(id)
          const used = new Set<string>()
          for (const r of patch.rows) {
            if (used.has(r.id) || (kinds.has(r.id) && kinds.get(r.id) !== r.kind))
              throw bad('Jenis atau ID data bertentangan.')
            used.add(r.id)
            merged.delete(r.id)
          }
          check([
            ...Array.from(merged.values())
              .filter((r) =>
                [
                  'wallet',
                  'category',
                  'tx',
                  'budget',
                  'foods',
                  'food_logs',
                  'daily_habits',
                  'user_health_profile',
                ].includes(r.kind),
              )
              .map((r) => decode(r.payload)),
            ...patch.rows,
          ])
        }
        if (patch.replace) check(patch.rows)
        for (let i = 0; i < patch.remove.length; i += 300) {
          const ids = patch.remove.slice(i, i + 300)
          await tx.entry.updateMany({
            where: { owner, id: { in: ids }, deleted: null },
            data: { deleted: at },
          })
        }
        await this.put(tx, viewer, patch.rows, at)
        await tx.audit.create({
          data: { id: randomUUID(), at, action, owner, count: patch.rows.length + patch.remove.length },
        })
      },
      { maxWait: 15000, timeout: 90000 },
    )
    return { revision: patch.revision + 1 }
  }
  async clean() {
    const now = new Date().toISOString()
    await this.db.entry.deleteMany({ where: { deleted: { lte: expiry() } } })
    await this.db.session.deleteMany({
      where: { OR: [{ deadline: { lt: now } }, { revoked: { not: null } }] },
    })
  }
}
