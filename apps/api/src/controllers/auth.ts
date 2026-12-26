import type { FastifyReply, FastifyRequest } from 'fastify'
import {
  confirmPassword,
  emailRequest,
  resetRequest,
  registration,
  credentials,
  changePassword,
} from '@dailyhub/shared/contracts'
import { AppError, unauthorized } from '../errors'
import { Auth, ttl } from '../services/auth'
export function authController(service: Auth, secure: boolean) {
  const options = { httpOnly: true, secure, sameSite: 'strict' as const, path: '/api' }
  const clear = (reply: FastifyReply) =>
    reply.clearCookie('ll_at', options).clearCookie('ll_rt', options)
  async function session(reply: FastifyReply, pending: ReturnType<Auth['login']>) {
    const result = await pending
    reply
      .setCookie('ll_at', result.access, { ...options, maxAge: ttl.access })
      .setCookie('ll_rt', result.refresh, { ...options, maxAge: ttl.refresh })
    return result.user
  }
  return {
    mode: () => service.mode(),
    codes: async (r: FastifyRequest) => {
      const viewer = await service.me(r.cookies.ll_at)
      if (r.headers['x-ledger-user'] && r.headers['x-ledger-user'] !== viewer.id) throw unauthorized()
      return service.codes(viewer.id, confirmPassword.parse(r.body).current)
    },
    email: async (r: FastifyRequest) => {
      service.requestEmail(emailRequest.parse(r.body).email)
      return { ok: true }
    },
    reset: async (r: FastifyRequest, res: FastifyReply) => {
      const { email, code, next } = resetRequest.parse(r.body)
      await service.reset(email, code, next)
      clear(res)
      return { ok: true }
    },
    resume: async (r: FastifyRequest, res: FastifyReply) => {
      try {
        if (r.cookies.ll_at) return await service.me(r.cookies.ll_at)
      } catch (e) {
        if (!(e instanceof AppError) || e.statusCode !== 401) throw e
      }
      if (!r.cookies.ll_rt) return null
      try {
        return await session(res, service.refresh(r.cookies.ll_rt))
      } catch (e) {
        if (!(e instanceof AppError) || e.statusCode !== 401) throw e
        clear(res)
        return null
      }
    },
    me: (r: FastifyRequest) => service.me(r.cookies.ll_at),
    login: (r: FastifyRequest, res: FastifyReply) =>
      session(res, service.login(credentials.parse(r.body))),
    register: (r: FastifyRequest, res: FastifyReply) =>
      session(res, service.register(registration.parse(r.body))),
    refresh: (r: FastifyRequest, res: FastifyReply) => session(res, service.refresh(r.cookies.ll_rt)),
    logout: async (r: FastifyRequest, res: FastifyReply) => {
      await service.logout(r.cookies.ll_rt)
      clear(res)
      return { ok: true as const }
    },
    password: async (r: FastifyRequest, res: FastifyReply) => {
      const viewer = await service.me(r.cookies.ll_at)
      if (r.headers['x-ledger-user'] && r.headers['x-ledger-user'] !== viewer.id) throw unauthorized()
      await service.password(viewer.id, changePassword.parse(r.body))
      clear(res)
      return { ok: true as const }
    },
  }
}
