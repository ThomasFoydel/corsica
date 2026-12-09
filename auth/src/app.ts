import cookieParser from 'cookie-parser'
import 'dotenv/config'
import express from 'express'
import authRoutes from './features/auth/auth.routes'
import healthRoutes from './features/health/health.routes'
import { csrfProtection } from './shared/middleware/csrf'
import { errorHandler } from './shared/middleware/error-handler'

const app = express()

app.use(express.json())

app.use(cookieParser())

app.use(csrfProtection)

app.use('/api/health', healthRoutes)

app.use('/api/auth', authRoutes)

app.use(errorHandler)

export default app
