import 'dotenv/config'
import express from 'express'
import healthRoutes from './features/health/health.routes'

const app = express()

app.use(express.json())

app.use('/api/health', healthRoutes)

export default app
