import { Response, Router } from 'express'
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
} from '../../shared/constants/auth.constants'
import { authService } from './auth.service'

const router = Router()

function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DURATION_MS,
    path: '/',
  })
}

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body
    const { user, sessionToken } = await authService.register(email, password)

    setSessionCookie(res, sessionToken)

    res.status(201).json({ user })
  } catch (err) {
    res.status(400).json({ error: 'Registration failed' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const { user, sessionToken } = await authService.login(email, password)

    setSessionCookie(res, sessionToken)

    res.status(200).json({ user })
  } catch (err) {
    res.status(401).json({ error: 'Invalid email or password' })
  }
})

export default router
