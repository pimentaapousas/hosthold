import jwt from 'jsonwebtoken'
import config from './config.js'
import { AppError } from './errors.js'
import { User } from '../modules/users/user.model.js'

/**
 * @param {{ sub: string, organizationId: string, role: string }} claims
 * @returns {string}
 */
export function signAccessToken(claims) {
  return jwt.sign(
    {
      organizationId: claims.organizationId,
      role: claims.role,
    },
    config.jwtSecret,
    {
      subject: claims.sub,
      expiresIn: config.jwtExpiresIn,
    },
  )
}

/**
 * @param {string} token
 * @returns {{ sub: string, organizationId: string, role: string }}
 */
export function verifyAccessToken(token) {
  try {
    const payload = jwt.verify(token, config.jwtSecret)
    if (
      typeof payload !== 'object' ||
      payload === null ||
      typeof payload.sub !== 'string' ||
      typeof payload.organizationId !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      throw new AppError('UNAUTHORIZED', 401)
    }
    return {
      sub: payload.sub,
      organizationId: payload.organizationId,
      role: payload.role,
    }
  } catch (err) {
    if (err instanceof AppError) {
      throw err
    }
    throw new AppError('UNAUTHORIZED', 401)
  }
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @returns {string | null}
 */
export function extractBearerToken(req) {
  const header = req.headers.authorization
  if (!header || typeof header !== 'string') {
    return null
  }
  const [scheme, token] = header.split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null
  }
  return token
}

/**
 * Carrega o usuário autenticado a partir do JWT.
 * @param {import('node:http').IncomingMessage} req
 */
export async function authenticateRequest(req) {
  const token = extractBearerToken(req)
  if (!token) {
    throw new AppError('UNAUTHORIZED', 401)
  }

  const claims = verifyAccessToken(token)
  const user = await User.findById(claims.sub)
  if (!user || !user.active) {
    throw new AppError('UNAUTHORIZED', 401)
  }

  if (user.organizationId.toString() !== claims.organizationId) {
    throw new AppError('UNAUTHORIZED', 401)
  }

  req.auth = {
    userId: user._id.toString(),
    organizationId: user.organizationId.toString(),
    role: user.role,
    user,
  }
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {string[]} roles
 */
export function requireRoles(req, roles) {
  if (!req.auth || !roles.includes(req.auth.role)) {
    throw new AppError('FORBIDDEN', 403)
  }
}
