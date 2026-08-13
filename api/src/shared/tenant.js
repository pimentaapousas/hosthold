import { AppError } from './errors.js'

/**
 * Contexto de tenant da request autenticada.
 * Sempre vem do JWT/usuário — nunca do body.
 *
 * @param {import('node:http').IncomingMessage} req
 */
export function attachTenant(req) {
  if (!req.auth?.organizationId) {
    throw new AppError('TENANT_CONTEXT_MISSING', 401)
  }

  req.tenant = {
    organizationId: req.auth.organizationId,
  }
}

/**
 * Garante que um organizationId (ex.: de um documento) é o mesmo do JWT.
 * @param {import('node:http').IncomingMessage} req
 * @param {string | { toString(): string } | null | undefined} organizationId
 */
export function assertTenant(req, organizationId) {
  const tenantId = req.tenant?.organizationId || req.auth?.organizationId
  if (!tenantId) {
    throw new AppError('TENANT_CONTEXT_MISSING', 401)
  }
  if (!organizationId || String(organizationId) !== tenantId) {
    throw new AppError('TENANT_MISMATCH', 403)
  }
}

/**
 * Monta filtro Mongo sempre com o tenant da request.
 * Impede query “solta” sem organizationId.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {Record<string, unknown>} [filter={}]
 */
export function withTenant(req, filter = {}) {
  const tenantId = req.tenant?.organizationId || req.auth?.organizationId
  if (!tenantId) {
    throw new AppError('TENANT_CONTEXT_MISSING', 401)
  }
  return {
    ...filter,
    organizationId: tenantId,
  }
}

/**
 * Rejeita tentativa de enviar organizationId no body para mudar o escopo.
 * (Cadastro/login públicos não usam isso.)
 *
 * @param {Record<string, unknown> | null | undefined} body
 */
export function rejectBodyTenant(body) {
  if (body && Object.prototype.hasOwnProperty.call(body, 'organizationId')) {
    throw new AppError('ORGANIZATION_ID_NOT_ALLOWED', 403)
  }
}
