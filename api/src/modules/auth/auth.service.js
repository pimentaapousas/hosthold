import bcrypt from 'bcryptjs'
import { Organization } from '../organizations/organization.model.js'
import { User, USER_LOCALES, USER_ROLES, USER_THEMES } from '../users/user.model.js'
import { AppError } from '../../shared/errors.js'
import { signAccessToken } from '../../shared/auth.js'
import { toPublicOrganization, toPublicUser } from '../../shared/serializers.js'

const BCRYPT_ROUNDS = 10

/**
 * @param {unknown} value
 * @param {number} [min=1]
 */
function requireNonEmptyString(value, min = 1) {
  return typeof value === 'string' && value.trim().length >= min
}

/**
 * Cadastro: cria organization + user owner e devolve JWT.
 * @param {{
 *   organizationName: string,
 *   name: string,
 *   email: string,
 *   password: string,
 *   locale?: string,
 *   theme?: string,
 * }} input
 */
export async function register(input) {
  const organizationName = String(input.organizationName || '').trim()
  const name = String(input.name || '').trim()
  const email = String(input.email || '').trim().toLowerCase()
  const password = String(input.password || '')

  if (!requireNonEmptyString(organizationName, 2)) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'organizationName' })
  }
  if (!requireNonEmptyString(name, 2)) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'name' })
  }
  if (!requireNonEmptyString(email, 3) || !email.includes('@')) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'email' })
  }
  if (!requireNonEmptyString(password, 6)) {
    throw new AppError('VALIDATION_ERROR', 400, { field: 'password' })
  }

  const existing = await User.findOne({ email })
  if (existing) {
    throw new AppError('EMAIL_TAKEN', 409)
  }

  const locale = input.locale && USER_LOCALES.includes(input.locale) ? input.locale : 'pt-BR'
  const theme = input.theme && USER_THEMES.includes(input.theme) ? input.theme : 'system'

  const org = await Organization.create({ name: organizationName })
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  const user = await User.create({
    organizationId: org._id,
    name,
    email,
    passwordHash,
    role: 'owner',
    locale,
    theme,
    active: true,
  })

  const token = signAccessToken({
    sub: user._id.toString(),
    organizationId: org._id.toString(),
    role: user.role,
  })

  return {
    token,
    user: toPublicUser(user),
    organization: toPublicOrganization(org),
  }
}

/**
 * @param {{ email: string, password: string }} input
 */
export async function login(input) {
  const email = String(input.email || '').trim().toLowerCase()
  const password = String(input.password || '')

  if (!email || !password) {
    throw new AppError('INVALID_CREDENTIALS', 401)
  }

  const user = await User.findOne({ email })
  if (!user || !user.active) {
    throw new AppError('INVALID_CREDENTIALS', 401)
  }

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    throw new AppError('INVALID_CREDENTIALS', 401)
  }

  const org = await Organization.findById(user.organizationId)
  if (!org) {
    throw new AppError('UNAUTHORIZED', 401)
  }

  const token = signAccessToken({
    sub: user._id.toString(),
    organizationId: user.organizationId.toString(),
    role: user.role,
  })

  return {
    token,
    user: toPublicUser(user),
    organization: toPublicOrganization(org),
  }
}

/**
 * @param {string} userId
 */
export async function getMe(userId) {
  const user = await User.findById(userId)
  if (!user || !user.active) {
    throw new AppError('UNAUTHORIZED', 401)
  }
  const org = await Organization.findById(user.organizationId)
  if (!org) {
    throw new AppError('UNAUTHORIZED', 401)
  }
  return {
    user: toPublicUser(user),
    organization: toPublicOrganization(org),
  }
}

/**
 * Atualiza preferências/perfil do próprio usuário.
 * @param {string} userId
 * @param {{ name?: string, phone?: string, locale?: string, theme?: string }} patch
 */
export async function updateMe(userId, patch) {
  const user = await User.findById(userId)
  if (!user || !user.active) {
    throw new AppError('UNAUTHORIZED', 401)
  }

  if (patch.name !== undefined) {
    const name = String(patch.name).trim()
    if (!requireNonEmptyString(name, 2)) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'name' })
    }
    user.name = name
  }

  if (patch.phone !== undefined) {
    user.phone = String(patch.phone).trim()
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
  return { user: toPublicUser(user) }
}

export { USER_ROLES }
