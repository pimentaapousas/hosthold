import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { startServer } from '../../src/server.js'
import { disconnectDb } from '../../src/shared/db.js'

describe('HTTP server bootstrap', () => {
  /** @type {MongoMemoryServer} */
  let mongoServer
  /** @type {import('node:http').Server} */
  let server
  /** @type {number} */
  let port

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
    server = await startServer({
      port: 0,
      mongoUri: mongoServer.getUri(),
    })
    const address = server.address()
    port = typeof address === 'object' && address ? address.port : 0
  })

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve))
    await disconnectDb()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  it('escuta de fato e responde /health com mongo ok', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/health`)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body).toEqual({ status: 'ok', mongo: true })
  })

  it('retorna 404 para rota desconhecida', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/nao-existe`)
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body).toEqual({ error: 'NOT_FOUND' })
  })
})
