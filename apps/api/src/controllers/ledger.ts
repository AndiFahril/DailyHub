import { unauthorized } from '../errors'
import { Exchange } from '../services/exchange'
import type { FastifyRequest } from 'fastify'
import {
  fileQuery,
  document,
  focusInput,
  calendarRange,
  financeQuery,
  changes,
  pages,
  version,
  target,
} from '@dailyhub/shared/contracts'
import type { Auth } from '../services/auth'
import type { Ledger } from '../services/ledger'
export function ledgerController(service: Ledger, auth: Auth) {
  const exchange = new Exchange(service.repo)
  const viewer = async (r: FastifyRequest) => {
    const account = await auth.me(r.cookies.ll_at)
    if (r.headers['x-ledger-user'] && r.headers['x-ledger-user'] !== account.id) throw unauthorized()
    return account
  }
  return {
    export: async (r: FastifyRequest) => exchange.export(await viewer(r), fileQuery.parse(r.query)),
    preview: async (r: FastifyRequest) => exchange.preview(await viewer(r), document.parse(r.body)),
    facets: async (r: FastifyRequest) => service.facets(await viewer(r)),
    focus: async (r: FastifyRequest) => service.focus(await viewer(r), focusInput.parse(r.body)),
    calendar: async (r: FastifyRequest) =>
      service.calendar(await viewer(r), calendarRange.parse(r.query)),
    finance: async (r: FastifyRequest) =>
      service.finance(await viewer(r), financeQuery.parse(r.query).month),
    postDue: async (r: FastifyRequest) => service.postDue(await viewer(r)),
    snapshot: async (r: FastifyRequest) => service.repo.snapshot((await viewer(r)).id),
    change: async (r: FastifyRequest) => service.change(await viewer(r), changes.parse(r.body)),
    entries: async (r: FastifyRequest) => service.repo.page((await viewer(r)).id, pages.parse(r.query)),
    restore: async (r: FastifyRequest) =>
      service.restore(await viewer(r), target.parse(r.params).id, version.parse(r.body).revision),
    audit: async (r: FastifyRequest) => service.repo.audit((await viewer(r)).id),
  }
}
