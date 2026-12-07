import { Router } from 'express'
import { healthService } from './health.service'

const router = Router()

router.get('/', async (_req, res) => {
  const health = healthService.checkApi()
  res.json(health)
})

router.get('/db', async (_req, res) => {
  const health = await healthService.checkDatabase()
  res.status(health.status === 'healthy' ? 200 : 503).json(health)
})

export default router
