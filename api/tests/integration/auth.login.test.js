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

describe('Auth JWT + organizations + users (#2)', () => {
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

  it('registra org+owner, faz login e retorna /auth/me', async () => {
    const register = await jsonFetch(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        organizationName: 'Org Demo',
        name: 'Diego Owner',
        email: 'owner@test.local',
        password: 'senha123',
      },
    })

    expect(register.res.status).toBe(201)
    expect(register.data.token).toBeTruthy()
    expect(register.data.user.role).toBe('owner')
    expect(register.data.user.locale).toBe('pt-BR')
    expect(register.data.user.theme).toBe('system')
    expect(register.data.organization.name).toBe('Org Demo')
    expect(register.data.user.passwordHash).toBeUndefined()

    const login = await jsonFetch(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'owner@test.local', password: 'senha123' },
    })
    expect(login.res.status).toBe(200)
    expect(login.data.token).toBeTruthy()

    const me = await jsonFetch(baseUrl, '/auth/me', { token: login.data.token })
    expect(me.res.status).toBe(200)
    expect(me.data.user.email).toBe('owner@test.local')
    expect(me.data.organization.id).toBe(register.data.organization.id)
  })

  it('rejeita credencial inválida e token ausente', async () => {
    await jsonFetch(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        organizationName: 'Org',
        name: 'Owner',
        email: 'a@test.local',
        password: 'senha123',
      },
    })

    const bad = await jsonFetch(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'a@test.local', password: 'errada' },
    })
    expect(bad.res.status).toBe(401)
    expect(bad.data.error).toBe('INVALID_CREDENTIALS')

    const me = await jsonFetch(baseUrl, '/auth/me')
    expect(me.res.status).toBe(401)
    expect(me.data.error).toBe('UNAUTHORIZED')
  })

  it('owner cria inspector, lista users e atualiza locale/theme no me', async () => {
    const { data: ownerAuth } = await jsonFetch(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        organizationName: 'Org',
        name: 'Owner',
        email: 'owner@test.local',
        password: 'senha123',
      },
    })

    const created = await jsonFetch(baseUrl, '/users', {
      method: 'POST',
      token: ownerAuth.token,
      body: {
        name: 'Ana Inspector',
        email: 'inspector@test.local',
        password: 'senha123',
        role: 'inspector',
        locale: 'en',
      },
    })
    expect(created.res.status).toBe(201)
    expect(created.data.user.role).toBe('inspector')
    expect(created.data.user.locale).toBe('en')
    expect(created.data.user.organizationId).toBe(ownerAuth.organization.id)

    const list = await jsonFetch(baseUrl, '/users', { token: ownerAuth.token })
    expect(list.res.status).toBe(200)
    expect(list.data.users).toHaveLength(2)

    const patchMe = await jsonFetch(baseUrl, '/auth/me', {
      method: 'PATCH',
      token: ownerAuth.token,
      body: { locale: 'es', theme: 'dark' },
    })
    expect(patchMe.res.status).toBe(200)
    expect(patchMe.data.user.locale).toBe('es')
    expect(patchMe.data.user.theme).toBe('dark')

    const orgPatch = await jsonFetch(baseUrl, '/organizations/me', {
      method: 'PATCH',
      token: ownerAuth.token,
      body: { name: 'Org Renomeada' },
    })
    expect(orgPatch.res.status).toBe(200)
    expect(orgPatch.data.organization.name).toBe('Org Renomeada')
  })

  it('inspector não acessa CRUD de users', async () => {
    const { data: ownerAuth } = await jsonFetch(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        organizationName: 'Org',
        name: 'Owner',
        email: 'owner@test.local',
        password: 'senha123',
      },
    })

    await jsonFetch(baseUrl, '/users', {
      method: 'POST',
      token: ownerAuth.token,
      body: {
        name: 'Ana',
        email: 'inspector@test.local',
        password: 'senha123',
        role: 'inspector',
      },
    })

    const { data: inspectorAuth } = await jsonFetch(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'inspector@test.local', password: 'senha123' },
    })

    const list = await jsonFetch(baseUrl, '/users', { token: inspectorAuth.token })
    expect(list.res.status).toBe(403)
    expect(list.data.error).toBe('FORBIDDEN')
  })

  it('usuário desativado não faz login', async () => {
    const { data: ownerAuth } = await jsonFetch(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        organizationName: 'Org',
        name: 'Owner',
        email: 'owner@test.local',
        password: 'senha123',
      },
    })

    const created = await jsonFetch(baseUrl, '/users', {
      method: 'POST',
      token: ownerAuth.token,
      body: {
        name: 'Ana',
        email: 'inspector@test.local',
        password: 'senha123',
        role: 'inspector',
      },
    })

    const deactivated = await jsonFetch(baseUrl, `/users/${created.data.user.id}`, {
      method: 'PATCH',
      token: ownerAuth.token,
      body: { active: false },
    })
    expect(deactivated.res.status).toBe(200)
    expect(deactivated.data.user.active).toBe(false)

    const login = await jsonFetch(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'inspector@test.local', password: 'senha123' },
    })
    expect(login.res.status).toBe(401)
    expect(login.data.error).toBe('INVALID_CREDENTIALS')
  })
})
