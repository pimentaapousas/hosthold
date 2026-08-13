import { Organization } from './organization.model.js'
import { AppError } from '../../shared/errors.js'
import { toPublicOrganization } from '../../shared/serializers.js'
import { assertTenant, withTenant } from '../../shared/tenant.js'

/**
 * Retorna a organização do JWT — nunca outra org por id no path/body.
 * @param {import('node:http').IncomingMessage} req
 */
export async function getOrganization(req) {
  const { organizationId } = withTenant(req)
  const org = await Organization.findById(organizationId)
  if (!org) {
    throw new AppError('ORGANIZATION_NOT_FOUND', 404)
  }
  // Na Organization o _id é o próprio tenant; garante o contrato assertTenant.
  assertTenant(req, org._id)
  return toPublicOrganization(org)
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {{ name?: string }} patch
 */
export async function updateOrganization(req, patch) {
  const { organizationId } = withTenant(req)
  const org = await Organization.findById(organizationId)
  if (!org) {
    throw new AppError('ORGANIZATION_NOT_FOUND', 404)
  }
  assertTenant(req, org._id)

  if (patch.name !== undefined) {
    const name = String(patch.name).trim()
    if (name.length < 2) {
      throw new AppError('VALIDATION_ERROR', 400, { field: 'name' })
    }
    org.name = name
  }

  await org.save()
  return toPublicOrganization(org)
}
