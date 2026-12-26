import type { FastifyInstance } from 'fastify'
import {
  preview,
  fileQuery,
  document,
  facets,
  focusInput,
  focusResult,
  agenda,
  calendarRange,
  financeReport,
  financeQuery,
  auditList,
  errors,
  snapshot,
  version,
  changes,
  pages,
  collection,
  target,
} from '@dailyhub/shared/contracts'
import type { ledgerController } from '../controllers/ledger'
export function ledgerRoutes(app: FastifyInstance, c: ReturnType<typeof ledgerController>) {
  app.get(
    '/api/export',
    { schema: { querystring: fileQuery, response: { 200: document, ...errors } } },
    c.export,
  )
  app.post(
    '/api/import/preview',
    { bodyLimit: 100000000, schema: { body: document, response: { 200: preview, ...errors } } },
    c.preview,
  )
  app.get('/api/organize', { schema: { response: { 200: facets, ...errors } } }, c.facets)
  app.post(
    '/api/focus',
    { schema: { body: focusInput, response: { 200: focusResult, ...errors } } },
    c.focus,
  )
  app.get(
    '/api/calendar',
    { schema: { querystring: calendarRange, response: { 200: agenda, ...errors } } },
    c.calendar,
  )
  app.post('/api/finance/posting', { schema: { response: { 200: version, ...errors } } }, c.postDue)
  app.get(
    '/api/finance',
    { schema: { querystring: financeQuery, response: { 200: financeReport, ...errors } } },
    c.finance,
  )
  app.get('/api/snapshot', { schema: { response: { 200: snapshot, ...errors } } }, c.snapshot)
  app.post(
    '/api/changes',
    { bodyLimit: 100000000, schema: { body: changes, response: { 200: version, ...errors } } },
    c.change,
  )
  app.get(
    '/api/entries',
    { schema: { querystring: pages, response: { 200: collection, ...errors } } },
    c.entries,
  )
  app.post(
    '/api/entries/:id/restore',
    { schema: { params: target, body: version, response: { 200: version, ...errors } } },
    c.restore,
  )
  app.get('/api/audit', { schema: { response: { 200: auditList, ...errors } } }, c.audit)
}
