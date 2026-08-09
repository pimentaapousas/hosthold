import mongoose from 'mongoose'
import config from './config.js'

/**
 * Conecta ao MongoDB e sincroniza índices dos models registrados.
 * @param {string} [uri]
 */
export async function connectDb(uri = config.mongoUri) {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri)
  await mongoose.syncIndexes()
  return mongoose.connection
}

export async function disconnectDb() {
  await mongoose.disconnect()
}

export default mongoose
