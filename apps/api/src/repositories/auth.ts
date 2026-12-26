import type { Database } from '../db/client'
import { conflict, unauthorized } from '../errors'
import { randomUUID } from 'node:crypto'
export type Tokens = { access: string; refresh: string; expires: string; deadline: string }
export class AuthRepo {
  constructor(private db: Database) {}
  async ownerExists() {
    return !!(await this.db.user.findFirst({ where: { slot: 'owner' }, select: { id: true } }))
  }
  identity(email: string) {
    return this.db.user.findUnique({ where: { email } })
  }
  account(id: string) {
    return this.db.user.findUnique({ where: { id } })
  }
  async create(record: {
    id: string
    email: string
    hash: string
    zone: string
    slot: string | null
    prefs: string
  }) {
    try {
      return await this.db.user.create({ data: { ...record, created: new Date().toISOString() } })
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && e.code === 'P2002') throw conflict()
      throw e
    }
  }
  start(owner: string, tokens: Tokens, previous: string) {
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, owner, previous)
      return tx.session.create({ data: { id: randomUUID(), owner, ...tokens } })
    })
  }
  private async lock(tx: import('../db/client').Tx, owner: string, previous: string) {
    const result = await tx.user.updateMany({
      where: { id: owner, hash: previous },
      data: { hash: previous },
    })
    if (!result.count) throw unauthorized()
  }
  async replace(owner: string, previous: string, kind: 'code' | 'email', digests: string[]) {
    const expires = kind === 'email' ? new Date(Date.now() + 900000).toISOString() : null
    await this.db.$transaction(async (tx) => {
      await this.lock(tx, owner, previous)
      await tx.recovery.deleteMany({ where: { owner, kind } })
      await tx.recovery.createMany({ data: digests.map((digest) => ({ owner, kind, digest, expires })) })
      await tx.audit.create({
        data: {
          owner,
          id: randomUUID(),
          at: new Date().toISOString(),
          action: kind === 'code' ? 'Terbitkan kode pemulihan' : 'Kirim token pemulihan',
          count: digests.length,
        },
      })
    })
  }
  valid(owner: string, digest: string, kind: string) {
    return this.db.recovery.findFirst({
      where: {
        owner,
        digest,
        kind,
        OR: [{ expires: null }, { expires: { gt: new Date().toISOString() } }],
      },
    })
  }
  async resolve(access: string) {
    const session = await this.db.session.findFirst({
      where: { access, revoked: null, expires: { gt: new Date().toISOString() } },
      select: { user: { select: { id: true, email: true, zone: true, slot: true } } },
    })
    if (!session) throw unauthorized()
    return session.user
  }
  async rotate(refresh: string, tokens: Tokens) {
    return this.db.$transaction(async (tx) => {
      const found = await tx.session.findFirst({
        where: { refresh, revoked: null, deadline: { gt: new Date().toISOString() } },
        include: { user: { select: { id: true, email: true, zone: true, slot: true } } },
      })
      if (!found) throw unauthorized()
      const changed = await tx.session.updateMany({
        where: { id: found.id, owner: found.owner, refresh, revoked: null },
        data: tokens,
      })
      if (!changed.count) throw unauthorized()
      return found.user
    })
  }
  revoke(refresh: string) {
    return this.db.session.updateMany({
      where: { refresh, revoked: null },
      data: { revoked: new Date().toISOString() },
    })
  }
  async password(
    owner: string,
    previous: string,
    hash: string,
    action = 'Ganti kata sandi',
    digest?: string,
  ) {
    await this.db.$transaction(async (tx) => {
      const update = await tx.user.updateMany({ where: { id: owner, hash: previous }, data: { hash } })
      if (update.count !== 1) throw conflict()
      const at = new Date().toISOString()
      if (digest) {
        const consumed = await tx.recovery.deleteMany({
          where: { owner, digest, OR: [{ expires: null }, { expires: { gt: at } }] },
        })
        if (!consumed.count) throw unauthorized()
      }
      await tx.recovery.deleteMany({
        where: { owner, ...(action === 'Reset lokal' ? {} : { kind: 'email' }) },
      })
      await tx.session.updateMany({ where: { owner, revoked: null }, data: { revoked: at } })
      await tx.audit.create({
        data: { owner, id: randomUUID(), at, action, count: 1 },
      })
    })
  }
}
