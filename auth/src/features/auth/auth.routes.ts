import { Router } from 'express'

import { authController } from './auth.controller'

const router = Router()

router.post('/register', authController.register)
router.post('/login', authController.login)
router.post('/logout', authController.logout)
router.get('/me', authController.getCurrentUser)
router.get('/google', authController.googleLogin)
router.get('/google/callback', authController.googleCallback)

export default router
