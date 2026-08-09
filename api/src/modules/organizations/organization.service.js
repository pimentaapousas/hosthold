import { Organization } from './organization.model.js'
import { AppError } from '../../shared/errors.js'
import { toPublicOrganization } from '../../shared/serializers.js'

/**
 * @param {string} organizationId
 */
export async function getOrganization(organizationId) {
  const org = await Organization.findById(organizationId)
  if (!org) {
    throw new AppError('ORGANIZATION_NOT_FOUND', 404)
  }
  return toPublicOrganization(org)
}

/**
 * @param {string} organizationId
 * @param {{ name?: string }} patch
 */
export async function updateOrganization(organizationId, patch) {
  const org = await Organization.findById(organizationId)
  if (!org) {
    throw new AppError('ORGANIZATION_NOT_FOUND', 404)
  }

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
