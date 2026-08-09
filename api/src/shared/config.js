import dotenv from 'dotenv'

dotenv.config()

const config = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hosthold',
  nodeEnv: process.env.NODE_ENV || 'development',
  get jwtSecret() {
    return process.env.JWT_SECRET || 'dev-only-change-me'
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '7d'
  },
}

export default config
