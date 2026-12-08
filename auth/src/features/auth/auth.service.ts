import argon2 from 'argon2'
import { createHash, randomBytes } from 'node:crypto'

import { SESSION_DURATION_MS } from '../../shared/constants/auth.constants'
import { authRepository } from './auth.repository'

import type { AuthResponseDto, UserRecord, UserResponseDto } from './auth.types'

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function createSessionToken(): string {
  return randomBytes(32).toString('hex')
}

function toUserResponse(user: UserRecord): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    emailVerifiedAt: user.email_verified_at,
    createdAt: user.created_at,
  }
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

    const sessionToken = createSessionToken()
    const tokenHash = hashSessionToken(sessionToken)

    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)

    const user = await authRepository.createUserAndSession(
      normalizedEmail,
      passwordHash,
      tokenHash,
      expiresAt,
    )

    return {
      user: toUserResponse(user),
      sessionToken,
    }
  },

  async login(email: string, password: string): Promise<AuthResponseDto> {
    const normalizedEmail = email.trim().toLowerCase()

    const user = await authRepository.findUserByEmail(normalizedEmail)

    if (!user || user.disabled_at) {
      throw new Error('Invalid email or password')
    }

    const passwordMatches = await argon2.verify(user.password_hash, password)

    if (!passwordMatches) {
      throw new Error('Invalid email or password')
    }

    const sessionToken = createSessionToken()
    const tokenHash = hashSessionToken(sessionToken)

    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)

    await authRepository.createSession(user.id, tokenHash, expiresAt)

    return {
      user: toUserResponse(user),
      sessionToken,
    }
  },
}
