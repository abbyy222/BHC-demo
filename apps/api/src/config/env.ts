import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') })

function requireEnv(key: string): string {
  const val = process.env[key]
  if (!val) throw new Error(`Missing required environment variable: ${key}`)
  return val
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback
}

export const env = {
  NODE_ENV: optional('NODE_ENV', 'development'),
  PORT: parseInt(optional('PORT', '4000'), 10),

  DATABASE_URL: requireEnv('DATABASE_URL'),

  PAYSTACK_SECRET_KEY: requireEnv('PAYSTACK_SECRET_KEY'),

  // Price in kobo: 100 NGN = 10000, 5000 NGN = 500000
  ASSESSMENT_PRICE_KOBO: parseInt(optional('ASSESSMENT_PRICE_KOBO', '10000'), 10),

  FRONTEND_URL: optional('FRONTEND_URL', 'http://localhost:5173'),
}
