import mongoose from 'mongoose'
import { authenticateRequest, requireRoles } from './shared/auth.js'
import { AppError } from './shared/errors.js'
import { matchPath, parseUrl, readJsonBody, sendError, sendJson } from './shared/http.js'
import { attachTenant, rejectBodyTenant } from './shared/tenant.js'
import * as authService from './modules/auth/auth.service.js'
import * as organizationService from './modules/organizations/organization.service.js'
import * as userService from './modules/users/user.service.js'

/**
 * @typedef {{
 *   method: string,
 *   path: string,
 *   auth?: boolean,
 *   roles?: string[],
 *   handler: (ctx: {
 *     req: import('node:http').IncomingMessage,
 *     res: import('node:http').ServerResponse,
 *     params: Record<string, string>,
 *     body: any,
 *   }) => Promise<void>,
 * }} Route
 */

/** @type {Route[]} */
const routes = [
  {
    method: 'GET',
    path: '/health',
    handler: async ({ res }) => {
      const mongoOk = mongoose.connection.readyState === 1
      sendJson(res, mongoOk ? 200 : 503, {
        status: mongoOk ? 'ok' : 'degraded',
        mongo: mongoOk,
      })
    },
  },
  {
    method: 'POST',
    path: '/auth/register',
    handler: async ({ res, body }) => {
      const result = await authService.register(body || {})
      sendJson(res, 201, result)
    },
  },
  {
    method: 'POST',
    path: '/auth/login',
    handler: async ({ res, body }) => {
      const result = await authService.login(body || {})
      sendJson(res, 200, result)
    },
  },
  {
    method: 'GET',
    path: '/auth/me',
    auth: true,
    handler: async ({ req, res }) => {
      const result = await authService.getMe(req.auth.userId)
      sendJson(res, 200, result)
    },
  },
  {
    method: 'PATCH',
    path: '/auth/me',
    auth: true,
    handler: async ({ req, res, body }) => {
      const result = await authService.updateMe(req.auth.userId, body || {})
      sendJson(res, 200, result)
    },
  },
  {
    method: 'GET',
    path: '/organizations/me',
    auth: true,
    handler: async ({ req, res }) => {
      const organization = await organizationService.getOrganization(req)
      sendJson(res, 200, { organization })
    },
  },
  {
    method: 'PATCH',
    path: '/organizations/me',
    auth: true,
    roles: ['owner'],
    handler: async ({ req, res, body }) => {
      const organization = await organizationService.updateOrganization(req, body || {})
      sendJson(res, 200, { organization })
    },
  },
  {
    method: 'GET',
    path: '/users',
    auth: true,
    roles: ['owner'],
    handler: async ({ req, res }) => {
      const users = await userService.listUsers(req)
      sendJson(res, 200, { users })
    },
  },
  {
    method: 'POST',
    path: '/users',
    auth: true,
    roles: ['owner'],
    handler: async ({ req, res, body }) => {
      const user = await userService.createUser(req, body || {})
      sendJson(res, 201, { user })
    },
  },
  {
    method: 'GET',
    path: '/users/:id',
    auth: true,
    roles: ['owner'],
    handler: async ({ req, res, params }) => {
      const user = await userService.getUser(req, params.id)
      sendJson(res, 200, { user })
    },
  },
  {
    method: 'PATCH',
    path: '/users/:id',
    auth: true,
    roles: ['owner'],
    handler: async ({ req, res, params, body }) => {
      const user = await userService.updateUser(req, req.auth.userId, params.id, body || {})
      sendJson(res, 200, { user })
    },
  },
]

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export async function handleRequest(req, res) {
  try {
    const { pathname } = parseUrl(req.url)
    const method = (req.method || 'GET').toUpperCase()

    for (const route of routes) {
      if (route.method !== method) {
        continue
      }
      const params = matchPath(route.path, pathname)
      if (!params) {
        continue
      }

      if (route.auth) {
        await authenticateRequest(req)
        attachTenant(req)
      }
      if (route.roles?.length) {
        requireRoles(req, route.roles)
      }

      const needsBody = method === 'POST' || method === 'PATCH' || method === 'PUT'
      const body = needsBody ? await readJsonBody(req) : undefined
      // Rotas autenticadas: organizationId só vem do JWT, nunca do body.
      if (route.auth && body) {
        rejectBodyTenant(body)
      }
      await route.handler({ req, res, params, body })
      return
    }

    throw new AppError('NOT_FOUND', 404)
  } catch (err) {
    sendError(res, err)
  }
}
