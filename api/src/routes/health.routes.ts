import { Router } from 'express'
import { pool } from '../config/database'

const router = Router()

router.get('/', (_req, res) => {
  res.json({
    status: 'healthy',
    service: 'corsica-api',
  })
})

router.get('/db', async (_req, res) => {
  try {
    await pool.query('SELECT 1')

    res.json({
      status: 'healthy',
      service: 'postgres',
    })
  } catch (error) {
    console.error(`Database health check failed: ${error}`)

    res.status(503).json({
      status: 'unhealthy',
      service: 'postgres',
    })
  }
})

export default router
