import 'dotenv/config'
import express from 'express'
import authRoutes from './features/auth/auth.routes'
import healthRoutes from './features/health/health.routes'

const app = express()

app.use(express.json())

app.use('/api/health', healthRoutes)

app.use('/api/auth', authRoutes)

export default app
