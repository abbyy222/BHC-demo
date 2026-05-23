import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env'
import routes from './routes'
import { errorHandler } from './middleware/errorHandler'

const app = express()

app.use(helmet())
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_req, res) => res.json({ status: 'ok', env: env.NODE_ENV }))

app.use('/api/v1', routes)

app.use(errorHandler)

export default app
