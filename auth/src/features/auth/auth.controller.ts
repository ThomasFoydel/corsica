import { Response } from 'express'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import createError from 'http-errors'

import { authService } from './auth.service'
import {
  clearGoogleStateCookie,
  clearSessionCookie,
  setGoogleStateCookie,
  setSessionCookie,
} from './auth.cookies'
import { validateCredentials } from './auth.validation'
import { asyncHandler } from '../../shared/middleware/async-handler'
import { config } from '../../config/env'
import { SESSION_COOKIE_NAME } from '../../shared/constants/auth.constants'

function isValidOAuthState(state: unknown, storedState: unknown): boolean {
  if (
    typeof state !== 'string' ||
    typeof storedState !== 'string' ||
    state.length !== storedState.length
  ) {
    return false
  }

  return timingSafeEqual(Buffer.from(state), Buffer.from(storedState))
}

function redirectToLogin(res: Response): void {
  res.redirect(`${config.frontendUrl}/login?error=oauth_failed`)
}

export const authController = {
  register: asyncHandler(async (req, res) => {
    const { email, password } = validateCredentials(req.body)
    const result = await authService.register(email, password)

    setSessionCookie(res, result.sessionToken)

    return res.status(201).json({ user: result.user })
  }),

  login: asyncHandler(async (req, res) => {
    const { email, password } = validateCredentials(req.body)
    const result = await authService.login(email, password)

    setSessionCookie(res, result.sessionToken)

    return res.json({ user: result.user })
  }),

  logout: asyncHandler(async (req, res) => {
    const sessionToken = req.cookies?.[SESSION_COOKIE_NAME]

    if (typeof sessionToken === 'string') {
      await authService.logout(sessionToken)
    }

    clearSessionCookie(res)

    return res.sendStatus(204)
  }),

  getCurrentUser: asyncHandler(async (req, res) => {
    const sessionToken = req.cookies?.[SESSION_COOKIE_NAME]

    if (typeof sessionToken !== 'string') {
      throw createError(401, 'Not authenticated')
    }

    const user = await authService.getCurrentUser(sessionToken)

    if (!user) {
      clearSessionCookie(res)
      throw createError(401, 'Not authenticated')
    }

    return res.json({ user })
  }),

  googleLogin: (req: Express.Request, res: Response) => {
    const state = randomBytes(32).toString('hex')

    setGoogleStateCookie(res, state)

    const authorizationUrl = authService.getGoogleAuthorizationUrl(state)

    return res.redirect(authorizationUrl)
  },

  googleCallback: asyncHandler(async (req, res) => {
    const { state, code } = req.query
    const storedState = req.cookies?.[
      'corsica_google_state'
    ]

    clearGoogleStateCookie(res)

    if (!isValidOAuthState(state, storedState) || typeof code !== 'string') {
      redirectToLogin(res)
      return
    }

    try {
      const result = await authService.loginWithGoogle(code)

      setSessionCookie(res, result.sessionToken)

      return res.redirect(`${config.frontendUrl}/`)
    } catch (error) {
      console.error('Google authentication failed:', error)
      redirectToLogin(res)
    }
  }),
}
