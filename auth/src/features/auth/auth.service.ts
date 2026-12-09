import argon2 from 'argon2'
import { createHash, randomBytes, randomUUID } from 'node:crypto'

import { googleOAuthClient } from '../../config/google'
import { authRepository } from './auth.repository'

import { SESSION_DURATION_MS } from '../../shared/constants/auth.constants'

import { publishAuthEvent } from '../../shared/events/auth.event-publisher'
import { AUTH_EVENTS } from '../../shared/events/auth.events'

import { config } from '../../config/env'
import type { AuthResponseDto, UserRecord, UserResponseDto } from './auth.types'

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function createSessionToken(): string {
  return randomBytes(32).toString('hex')
}

function createSessionDetails() {
  const sessionToken = createSessionToken()

  return {
    sessionToken,
    tokenHash: hashSessionToken(sessionToken),
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
  }
}

function toUserResponse(user: UserRecord): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    emailVerifiedAt: user.email_verified_at,
    createdAt: user.created_at,
  }
}

function publishUserRegistered(userId: string): void {
  void publishAuthEvent({
    eventId: randomUUID(),
    eventType: AUTH_EVENTS.USER_REGISTERED,
    occurredAt: new Date().toISOString(),
    userId,
  })
}

function publishUserLoggedIn(userId: string): void {
  void publishAuthEvent({
    eventId: randomUUID(),
    eventType: AUTH_EVENTS.USER_LOGGED_IN,
    occurredAt: new Date().toISOString(),
    userId,
  })
}

export const authService = {
  async register(email: string, password: string): Promise<AuthResponseDto> {
    const normalizedEmail = email.trim().toLowerCase()

    const existingUser = await authRepository.findUserByEmail(normalizedEmail)

    if (existingUser) {
      throw new Error('Email already registered')
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    })

    const session = createSessionDetails()

    const user = await authRepository.createUserAndSession(
      normalizedEmail,
      passwordHash,
      session.tokenHash,
      session.expiresAt,
    )

    publishUserRegistered(user.id)

    return {
      user: toUserResponse(user),
      sessionToken: session.sessionToken,
    }
  },

  async login(email: string, password: string): Promise<AuthResponseDto> {
    const normalizedEmail = email.trim().toLowerCase()

    const user = await authRepository.findUserByEmail(normalizedEmail)

    if (!user || user.disabled_at || !user.password_hash) {
      throw new Error('Invalid email or password')
    }

    const passwordMatches = await argon2.verify(user.password_hash, password)

    if (!passwordMatches) {
      throw new Error('Invalid email or password')
    }

    const session = createSessionDetails()

    await authRepository.createSession(
      user.id,
      session.tokenHash,
      session.expiresAt,
    )

    publishUserLoggedIn(user.id)

    return {
      user: toUserResponse(user),
      sessionToken: session.sessionToken,
    }
  },

  getGoogleAuthorizationUrl(state: string): string {
    return googleOAuthClient.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      state,
      prompt: 'select_account',
    })
  },

  async loginWithGoogle(code: string): Promise<AuthResponseDto> {
    const { tokens } = await googleOAuthClient.getToken(code)

    if (!tokens.id_token) {
      throw new Error('Google did not return an ID token')
    }

    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: config.googleClientId,
    })

    const payload = ticket.getPayload()

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      throw new Error('Invalid Google account')
    }

    const email = payload.email.trim().toLowerCase()
    const provider = 'google'
    const providerUserId = payload.sub

    const oauthAccount = await authRepository.findOAuthAccount(
      provider,
      providerUserId,
    )

    if (oauthAccount) {
      const user = await authRepository.findUserById(oauthAccount.user_id)

      if (!user || user.disabled_at) {
        throw new Error('Invalid Google account')
      }

      const session = createSessionDetails()

      await authRepository.createSession(
        user.id,
        session.tokenHash,
        session.expiresAt,
      )

      publishUserLoggedIn(user.id)

      return {
        user: toUserResponse(user),
        sessionToken: session.sessionToken,
      }
    }

    const existingUser = await authRepository.findUserByEmail(email)

    const session = createSessionDetails()

    if (existingUser) {
      if (existingUser.disabled_at) {
        throw new Error('Invalid Google account')
      }

      await authRepository.linkOAuthAccountAndCreateSession(
        existingUser.id,
        provider,
        providerUserId,
        email,
        session.tokenHash,
        session.expiresAt,
      )

      publishUserLoggedIn(existingUser.id)

      return {
        user: toUserResponse({
          ...existingUser,
          email_verified_at: existingUser.email_verified_at ?? new Date(),
        }),
        sessionToken: session.sessionToken,
      }
    }

    const user = await authRepository.createOAuthUserAndSession(
      email,
      provider,
      providerUserId,
      email,
      session.tokenHash,
      session.expiresAt,
    )

    return {
      user: toUserResponse(user),
      sessionToken: session.sessionToken,
    }
  },

  async getCurrentUser(sessionToken: string): Promise<UserResponseDto | null> {
    const tokenHash = hashSessionToken(sessionToken)

    const session = await authRepository.findSessionByTokenHash(tokenHash)

    if (!session) {
      return null
    }

    const user = await authRepository.findUserById(session.user_id)

    if (!user || user.disabled_at) {
      return null
    }

    return toUserResponse(user)
  },

  async logout(sessionToken: string): Promise<void> {
    const tokenHash = hashSessionToken(sessionToken)

    await authRepository.deleteSessionByTokenHash(tokenHash)
  },
}
