/**
 * Serialização pública de usuário (nunca expõe passwordHash).
 * @param {import('mongoose').Document | Record<string, unknown>} user
 */
export function toPublicUser(user) {
  const doc = typeof user.toObject === 'function' ? user.toObject() : user
  return {
    id: String(doc._id),
    organizationId: String(doc.organizationId),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    phone: doc.phone ?? '',
    locale: doc.locale ?? 'pt-BR',
    theme: doc.theme ?? 'system',
    active: doc.active !== false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

/**
 * @param {import('mongoose').Document | Record<string, unknown>} org
 */
export function toPublicOrganization(org) {
  const doc = typeof org.toObject === 'function' ? org.toObject() : org
  return {
    id: String(doc._id),
    name: doc.name,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}
