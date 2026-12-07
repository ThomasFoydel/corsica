import { Router } from 'express'

const router = Router()

router.get('/', (_req, res) => {
  res.json({
    status: 'healthy',
    service: 'corsica-api',
  })
})

export default router
