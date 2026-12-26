import type { FastifyInstance } from 'fastify'
import {
  confirmPassword,
  emailRequest,
  resetRequest,
  recoveryCodes,
  credentials,
  registration,
  mode,
  user,
  ok,
  changePassword,
  errors,
} from '@dailyhub/shared/contracts'
import type { authController } from '../controllers/auth'
export function authRoutes(app: FastifyInstance, c: ReturnType<typeof authController>) {
  const config = { rateLimit: { max: 8, timeWindow: '1 minute' } }
  app.post(
    '/api/auth/codes',
    { config, schema: { body: confirmPassword, response: { 200: recoveryCodes, ...errors } } },
    c.codes,
  )
  app.post(
    '/api/auth/email',
    { config, schema: { body: emailRequest, response: { 200: ok, ...errors } } },
    c.email,
  )
  app.post(
    '/api/auth/reset',
    { config, schema: { body: resetRequest, response: { 200: ok, ...errors } } },
    c.reset,
  )
  const logged = { 200: user, ...errors }
  app.get('/api/auth/mode', { schema: { response: { 200: mode, ...errors } } }, c.mode)
  app.post('/api/auth/resume', { schema: { response: { 200: user.nullable(), ...errors } } }, c.resume)
  app.get('/api/auth/me', { schema: { response: logged } }, c.me)
  app.post(
    '/api/auth/register',
    { config, schema: { body: registration, response: logged } },
    c.register,
  )
  app.post('/api/auth/login', { config, schema: { body: credentials, response: logged } }, c.login)
  app.post('/api/auth/refresh', { schema: { response: logged } }, c.refresh)
  app.post('/api/auth/logout', { schema: { response: { 200: ok, ...errors } } }, c.logout)
  app.post(
    '/api/auth/password',
    { config, schema: { body: changePassword, response: { 200: ok, ...errors } } },
    c.password,
  )
}
