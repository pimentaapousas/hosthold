import bcrypt from 'bcryptjs'
import { User, USER_LOCALES, USER_ROLES, USER_THEMES } from './user.model.js'
import { AppError } from '../../shared/errors.js'
import { toPublicUser } from '../../shared/serializers.js'
import { withTenant } from '../../shared/tenant.js'

const BCRYPT_ROUNDS = 10

/**
 * Lista usuários só da organização do JWT (`req.tenant`).
 * @param {import('node:http').IncomingMessage} req
 */
export async function listUsers(req) {
  const users = await User.find(withTenant(req)).sort({ createdAt: 1 })
  return users.map(toPublicUser)
}

/**
 * Owner cria usuário na própria org (convite MVP com senha temporária).
 * organizationId vem do tenant — nunca do body.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {{
 *   name: string,
 *   email: string,
 *   password: string,
 *   role: string,
 *   phone?: string,
 *   locale?: string,
 *   theme?: string,
 * }} input
 */
export async function createUser(req, input) {
  const name = String(input.name || '').trim()
  const email = String(input.email || '').trim().toLowerCase()
  const password = String(input.password || '')
  const role = input.role

  if (name.length < 2) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'name' })
  }
  if (!email.includes('@')) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'email' })
  }
  if (password.length < 6) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'password' })
  }
  if (!USER_ROLES.includes(role)) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'role' })
  }

  const existing = await User.findOne({ email })
  if (existing) {
    throw new AppError('EMAIL_TAKEN', 409)
  }

  const locale = input.locale && USER_LOCALES.includes(input.locale) ? input.locale : 'pt-BR'
  const theme = input.theme && USER_THEMES.includes(input.theme) ? input.theme : 'system'

  const { organizationId } = withTenant(req)
  const user = await User.create({
    organizationId,
    name,
    email,
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    role,
    phone: input.phone ? String(input.phone).trim() : '',
    locale,
    theme,
    active: true,
  })

  return toPublicUser(user)
}

/**
 * Busca usuário por id **dentro** do tenant. Outra org → 404 (não vaza existência).
 * @param {import('node:http').IncomingMessage} req
 * @param {string} userId
 */
export async function getUser(req, userId) {
  const user = await User.findOne(withTenant(req, { _id: userId }))
  if (!user) {
    throw new AppError('USER_NOT_FOUND', 404)
  }
  return toPublicUser(user)
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {string} actorUserId
 * @param {string} userId
 * @param {{
 *   name?: string,
 *   phone?: string,
 *   role?: string,
 *   active?: boolean,
 *   password?: string,
 *   locale?: string,
 *   theme?: string,
 * }} patch
 */
export async function updateUser(req, actorUserId, userId, patch) {
  const user = await User.findOne(withTenant(req, { _id: userId }))
  if (!user) {
    throw new AppError('USER_NOT_FOUND', 404)
  }

  if (patch.name !== undefined) {
    const name = String(patch.name).trim()
    if (name.length < 2) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'name' })
    }
    user.name = name
  }

  if (patch.phone !== undefined) {
    user.phone = String(patch.phone).trim()
  }

  if (patch.role !== undefined) {
    if (!USER_ROLES.includes(patch.role)) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'role' })
    }
    // Impede o último owner de se rebaixar (MVP: não pode tirar próprio role owner)
    if (user._id.toString() === actorUserId && user.role === 'owner' && patch.role !== 'owner') {
      throw new AppError('FORBIDDEN', 403, { reason: 'CANNOT_DEMOTE_SELF' })
    }
    user.role = patch.role
  }

  if (patch.active !== undefined) {
    if (typeof patch.active !== 'boolean') {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'active' })
    }
    if (user._id.toString() === actorUserId && patch.active === false) {
      throw new AppError('FORBIDDEN', 403, { reason: 'CANNOT_DEACTIVATE_SELF' })
    }
    user.active = patch.active
  }

  if (patch.password !== undefined) {
    const password = String(patch.password)
    if (password.length < 6) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'password' })
    }
    user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  }

  if (patch.locale !== undefined) {
    if (!USER_LOCALES.includes(patch.locale)) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'locale' })
    }
    user.locale = patch.locale
  }

  if (patch.theme !== undefined) {
    if (!USER_THEMES.includes(patch.theme)) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'theme' })
    }
    user.theme = patch.theme
  }

  await user.save()
  return toPublicUser(user)
}
