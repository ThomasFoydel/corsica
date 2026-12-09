import { Response } from 'express'

import {
  GOOGLE_STATE_COOKIE_NAME,
  OAUTH_STATE_DURATION_MS,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
} from '../../shared/constants/auth.constants'
import { isProduction } from '../../config/env'

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  maxAge: SESSION_DURATION_MS,
  path: '/',
}

const stateCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  maxAge: OAUTH_STATE_DURATION_MS,
  path: '/api/auth/google',
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions)
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
}

export function setGoogleStateCookie(res: Response, state: string): void {
  res.cookie(GOOGLE_STATE_COOKIE_NAME, state, stateCookieOptions)
}

export function clearGoogleStateCookie(res: Response): void {
  res.clearCookie(GOOGLE_STATE_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth/google',
  })
}
