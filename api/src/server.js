import http from 'node:http'
import { handleRequest } from './app.js'
import config from './shared/config.js'
import { connectDb } from './shared/db.js'
import './shared/models.js'

/**
 * HTTP da API HostHold (auth + health; demais módulos nas issues seguintes).
 */
export function createServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res)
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
