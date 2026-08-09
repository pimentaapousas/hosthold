import http from 'node:http'
import mongoose from 'mongoose'
import config from './shared/config.js'
import { connectDb } from './shared/db.js'
import './shared/models.js'

/**
 * HTTP mínimo até as rotas de Auth/Houses/Inspections.
 * Mantém o processo vivo e expõe healthcheck.
 */
export function createServer() {
  return http.createServer((req, res) => {
    if (req.method === 'GET' && (req.url === '/health' || req.url === '/health/')) {
      const mongoOk = mongoose.connection.readyState === 1
      const body = JSON.stringify({
        status: mongoOk ? 'ok' : 'degraded',
        mongo: mongoOk,
      })
      res.writeHead(mongoOk ? 200 : 503, { 'Content-Type': 'application/json' })
      res.end(body)
      return
    }

    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'NOT_FOUND' }))
  })
}

export async function startServer({ port = config.port, mongoUri } = {}) {
  await connectDb(mongoUri)
  console.log(`hosthold-api: Mongo conectado (${mongoUri || config.mongoUri})`)

  const server = createServer()

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, () => resolve())
  })

  const address = server.address()
  const boundPort = typeof address === 'object' && address ? address.port : port
  console.log(`hosthold-api: listening on http://127.0.0.1:${boundPort}`)

  return server
}

async function main() {
  try {
    await startServer()
  } catch (err) {
    console.error('hosthold-api: falha ao iniciar:', err.message)
    process.exit(1)
  }
}

if (process.argv[1]?.endsWith('server.js')) {
  main()
}
