import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { startServer } from '../../src/server.js'
import { disconnectDb } from '../../src/shared/db.js'
import { Organization, User } from '../../src/shared/models.js'

async function jsonFetch(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { res, data }
}

async function registerOrg(baseUrl, { organizationName, name, email }) {
  const { res, data } = await jsonFetch(baseUrl, '/auth/register', {
    method: 'POST',
    body: {
      organizationName,
      name,
      email,
      password: 'senha123',
    },
  })
  expect(res.status).toBe(201)
  return data
}

describe('Multi-tenant isolation (#3)', () => {
  /** @type {MongoMemoryServer} */
  let mongoServer
  /** @type {import('node:http').Server} */
  let server
  /** @type {string} */
  let baseUrl

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret'
    mongoServer = await MongoMemoryServer.create()
    server = await startServer({
      port: 0,
      mongoUri: mongoServer.getUri(),
    })
    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : 0
    baseUrl = `http://127.0.0.1:${port}`
  })

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Organization.deleteMany({})])
  })

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve))
    await disconnectDb()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  it('org A não lista nem lê usuários da org B', async () => {
    const orgA = await registerOrg(baseUrl, {
      organizationName: 'Org A',
      name: 'Owner A',
      email: 'owner-a@test.local',
    })
    const orgB = await registerOrg(baseUrl, {
      organizationName: 'Org B',
      name: 'Owner B',
      email: 'owner-b@test.local',
    })

    const userB = await jsonFetch(baseUrl, '/users', {
      method: 'POST',
      token: orgB.token,
      body: {
        name: 'Inspector B',
        email: 'inspector-b@test.local',
        password: 'senha123',
        role: 'inspector',
      },
    })
    expect(userB.res.status).toBe(201)

    const listA = await jsonFetch(baseUrl, '/users', { token: orgA.token })
    expect(listA.res.status).toBe(200)
    expect(listA.data.users).toHaveLength(1)
    expect(listA.data.users[0].email).toBe('owner-a@test.local')
    expect(listA.data.users.every((u) => u.organizationId === orgA.organization.id)).toBe(true)

    const crossRead = await jsonFetch(baseUrl, `/users/${userB.data.user.id}`, {
      token: orgA.token,
    })
    expect(crossRead.res.status).toBe(404)
    expect(crossRead.data.error).toBe('USER_NOT_FOUND')
  })

  it('cada token só vê a própria organization em /organizations/me', async () => {
    const orgA = await registerOrg(baseUrl, {
      organizationName: 'Org A',
      name: 'Owner A',
      email: 'owner-a@test.local',
    })
    const orgB = await registerOrg(baseUrl, {
      organizationName: 'Org B',
      name: 'Owner B',
      email: 'owner-b@test.local',
    })

    const meA = await jsonFetch(baseUrl, '/organizations/me', { token: orgA.token })
    expect(meA.res.status).toBe(200)
    expect(meA.data.organization.id).toBe(orgA.organization.id)
    expect(meA.data.organization.name).toBe('Org A')

    const meB = await jsonFetch(baseUrl, '/organizations/me', { token: orgB.token })
    expect(meB.res.status).toBe(200)
    expect(meB.data.organization.id).toBe(orgB.organization.id)
    expect(meB.data.organization.name).toBe('Org B')
  })

  it('rejeita organizationId no body de rotas autenticadas', async () => {
    const orgA = await registerOrg(baseUrl, {
      organizationName: 'Org A',
      name: 'Owner A',
      email: 'owner-a@test.local',
    })
    const orgB = await registerOrg(baseUrl, {
      organizationName: 'Org B',
      name: 'Owner B',
      email: 'owner-b@test.local',
    })

    const create = await jsonFetch(baseUrl, '/users', {
      method: 'POST',
      token: orgA.token,
      body: {
        name: 'Hacker',
        email: 'hacker@test.local',
        password: 'senha123',
        role: 'inspector',
        organizationId: orgB.organization.id,
      },
    })
    expect(create.res.status).toBe(403)
    expect(create.data.error).toBe('ORGANIZATION_ID_NOT_ALLOWED')

    const patchOrg = await jsonFetch(baseUrl, '/organizations/me', {
      method: 'PATCH',
      token: orgA.token,
      body: { name: 'Org A Hack', organizationId: orgB.organization.id },
    })
    expect(patchOrg.res.status).toBe(403)
    expect(patchOrg.data.error).toBe('ORGANIZATION_ID_NOT_ALLOWED')
  })
})
