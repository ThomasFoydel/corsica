import argon2 from 'argon2'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { authRepository } from './auth.repository'
import { authService } from './auth.service'

import type { UserRecord } from './auth.types'

vi.mock('./auth.repository', () => ({
  authRepository: {
    findUserByEmail: vi.fn(),
    findUserById: vi.fn(),
    createUserAndSession: vi.fn(),
    createSession: vi.fn(),
    findSessionByTokenHash: vi.fn(),
    deleteSessionByTokenHash: vi.fn(),
  },
}))

vi.mock('argon2', () => ({
  default: {
    hash: vi.fn(),
    verify: vi.fn(),
    argon2id: 2,
  },
}))

const mockUser: UserRecord = {
  id: 'user-123',
  email: 'test@example.com',
  password_hash: 'hashed-password',
  email_verified_at: null,
  disabled_at: null,
  created_at: new Date('2026-01-01'),
  updated_at: new Date('2026-01-01'),
}

describe('authService.register', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a user and session', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(null)
    vi.mocked(argon2.hash).mockResolvedValue('hashed-password')
    vi.mocked(authRepository.createUserAndSession).mockResolvedValue(mockUser)

    const result = await authService.register('test@example.com', 'password123')

    expect(authRepository.findUserByEmail).toHaveBeenCalledWith(
      'test@example.com',
    )

    expect(argon2.hash).toHaveBeenCalledWith('password123', {
      type: argon2.argon2id,
    })

    expect(authRepository.createUserAndSession).toHaveBeenCalledWith(
      'test@example.com',
      'hashed-password',
      expect.any(String),
      expect.any(Date),
    )

    expect(result.user).toEqual({
      id: mockUser.id,
      email: mockUser.email,
      emailVerifiedAt: null,
      createdAt: mockUser.created_at,
    })

    expect(result.sessionToken).toMatch(/^[a-f0-9]{64}$/)
  })

  it('normalizes email addresses', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(null)
    vi.mocked(argon2.hash).mockResolvedValue('hashed-password')
    vi.mocked(authRepository.createUserAndSession).mockResolvedValue(mockUser)

    await authService.register('  TEST@EXAMPLE.COM  ', 'password123')

    expect(authRepository.findUserByEmail).toHaveBeenCalledWith(
      'test@example.com',
    )
  })

  it('rejects an already registered email', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(mockUser)

    await expect(
      authService.register('test@example.com', 'password123'),
    ).rejects.toThrow('Email already registered')

    expect(argon2.hash).not.toHaveBeenCalled()
    expect(authRepository.createUserAndSession).not.toHaveBeenCalled()
  })
})

describe('authService.login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a session when credentials are valid', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(mockUser)
    vi.mocked(argon2.verify).mockResolvedValue(true)
    vi.mocked(authRepository.createSession).mockResolvedValue(undefined)

    const result = await authService.login('test@example.com', 'password123')

    expect(argon2.verify).toHaveBeenCalledWith('hashed-password', 'password123')

    expect(authRepository.createSession).toHaveBeenCalledWith(
      mockUser.id,
      expect.any(String),
      expect.any(Date),
    )

    expect(result.user.id).toBe(mockUser.id)
    expect(result.sessionToken).toMatch(/^[a-f0-9]{64}$/)
  })

  it('rejects an unknown email', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(null)

    await expect(
      authService.login('unknown@example.com', 'password123'),
    ).rejects.toThrow('Invalid email or password')

    expect(argon2.verify).not.toHaveBeenCalled()
    expect(authRepository.createSession).not.toHaveBeenCalled()
  })

  it('rejects an incorrect password', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(mockUser)
    vi.mocked(argon2.verify).mockResolvedValue(false)

    await expect(
      authService.login('test@example.com', 'wrong-password'),
    ).rejects.toThrow('Invalid email or password')

    expect(authRepository.createSession).not.toHaveBeenCalled()
  })

  it('rejects disabled accounts', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue({
      ...mockUser,
      disabled_at: new Date(),
    })

    await expect(
      authService.login('test@example.com', 'password123'),
    ).rejects.toThrow('Invalid email or password')

    expect(argon2.verify).not.toHaveBeenCalled()
    expect(authRepository.createSession).not.toHaveBeenCalled()
  })

  it('normalizes email addresses', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(mockUser)
    vi.mocked(argon2.verify).mockResolvedValue(true)
    vi.mocked(authRepository.createSession).mockResolvedValue(undefined)

    await authService.login('  TEST@EXAMPLE.COM  ', 'password123')

    expect(authRepository.findUserByEmail).toHaveBeenCalledWith(
      'test@example.com',
    )
  })
})

import { createHash } from 'node:crypto'
import { googleOAuthClient } from '../../config/google'

vi.mock('../../config/google', () => ({
  googleOAuthClient: {
    generateAuthUrl: vi.fn(),
    getToken: vi.fn(),
    verifyIdToken: vi.fn(),
  },
}))

Object.assign(authRepository, {
  findOAuthAccount: vi.fn(),
  createOAuthUserAndSession: vi.fn(),
  linkOAuthAccountAndCreateSession: vi.fn(),
})

const googleUser: UserRecord = {
  ...mockUser,
  password_hash: null,
  email_verified_at: new Date('2026-01-01'),
}

const googlePayload = {
  sub: 'google-user-123',
  email: 'test@example.com',
  email_verified: true,
}

function mockGoogleAuthentication() {
  vi.mocked(googleOAuthClient.getToken).mockResolvedValue({
    tokens: {
      id_token: 'google-id-token',
    },
  } as never)

  vi.mocked(googleOAuthClient.verifyIdToken).mockResolvedValue({
    getPayload: () => googlePayload,
  } as never)
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

describe('authService.getCurrentUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the user for a valid session', async () => {
    vi.mocked(authRepository.findSessionByTokenHash).mockResolvedValue({
      id: 'session-123',
      user_id: mockUser.id,
      token_hash: hashToken('session-token'),
      expires_at: new Date(Date.now() + 60_000),
      created_at: new Date(),
    })

    vi.mocked(authRepository.findUserById).mockResolvedValue(mockUser)

    const result = await authService.getCurrentUser('session-token')

    expect(authRepository.findSessionByTokenHash).toHaveBeenCalledWith(
      hashToken('session-token'),
    )

    expect(authRepository.findUserById).toHaveBeenCalledWith(mockUser.id)
    expect(result?.id).toBe(mockUser.id)
  })

  it('returns null for an unknown or expired session', async () => {
    vi.mocked(authRepository.findSessionByTokenHash).mockResolvedValue(null)

    const result = await authService.getCurrentUser('invalid-token')

    expect(result).toBeNull()
    expect(authRepository.findUserById).not.toHaveBeenCalled()
  })

  it('returns null when the session user does not exist', async () => {
    vi.mocked(authRepository.findSessionByTokenHash).mockResolvedValue({
      id: 'session-123',
      user_id: mockUser.id,
      token_hash: hashToken('session-token'),
      expires_at: new Date(Date.now() + 60_000),
      created_at: new Date(),
    })

    vi.mocked(authRepository.findUserById).mockResolvedValue(null)

    const result = await authService.getCurrentUser('session-token')

    expect(result).toBeNull()
  })

  it('returns null for disabled accounts', async () => {
    vi.mocked(authRepository.findSessionByTokenHash).mockResolvedValue({
      id: 'session-123',
      user_id: mockUser.id,
      token_hash: hashToken('session-token'),
      expires_at: new Date(Date.now() + 60_000),
      created_at: new Date(),
    })

    vi.mocked(authRepository.findUserById).mockResolvedValue({
      ...mockUser,
      disabled_at: new Date(),
    })

    const result = await authService.getCurrentUser('session-token')

    expect(result).toBeNull()
  })
})

describe('authService.logout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('deletes the session using its hashed token', async () => {
    vi.mocked(authRepository.deleteSessionByTokenHash).mockResolvedValue(
      undefined,
    )

    await authService.logout('session-token')

    expect(authRepository.deleteSessionByTokenHash).toHaveBeenCalledWith(
      hashToken('session-token'),
    )
  })
})

describe('authService.getGoogleAuthorizationUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('generates a Google authorization URL', () => {
    vi.mocked(googleOAuthClient.generateAuthUrl).mockReturnValue(
      'https://accounts.google.com/oauth',
    )

    const result = authService.getGoogleAuthorizationUrl('random-state')

    expect(result).toBe('https://accounts.google.com/oauth')
    expect(googleOAuthClient.generateAuthUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: ['openid', 'email', 'profile'],
        state: 'random-state',
      }),
    )
  })
})

describe('authService.loginWithGoogle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGoogleAuthentication()
  })

  it('creates a new user and session for a first-time Google login', async () => {
    vi.mocked(authRepository.findOAuthAccount).mockResolvedValue(null)
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(null)
    vi.mocked(authRepository.createOAuthUserAndSession).mockResolvedValue(
      googleUser,
    )

    const result = await authService.loginWithGoogle('authorization-code')

    expect(googleOAuthClient.getToken).toHaveBeenCalledWith(
      'authorization-code',
    )

    expect(authRepository.createOAuthUserAndSession).toHaveBeenCalledWith(
      googlePayload.email,
      'google',
      googlePayload.sub,
      googlePayload.email,
      expect.any(String),
      expect.any(Date),
    )

    expect(result.user.id).toBe(googleUser.id)
    expect(result.sessionToken).toMatch(/^[a-f0-9]{64}$/)
  })

  it('creates a session for an existing Google account', async () => {
    vi.mocked(authRepository.findOAuthAccount).mockResolvedValue({
      id: 'oauth-123',
      user_id: mockUser.id,
      provider: 'google',
      provider_user_id: googlePayload.sub,
      provider_email: googlePayload.email,
      created_at: new Date(),
    })

    vi.mocked(authRepository.findUserById).mockResolvedValue(mockUser)
    vi.mocked(authRepository.createSession).mockResolvedValue(undefined)

    const result = await authService.loginWithGoogle('authorization-code')

    expect(authRepository.findUserById).toHaveBeenCalledWith(mockUser.id)
    expect(authRepository.createSession).toHaveBeenCalledWith(
      mockUser.id,
      expect.any(String),
      expect.any(Date),
    )

    expect(result.user.id).toBe(mockUser.id)
  })

  it('links an existing Corsica account with a matching email', async () => {
    vi.mocked(authRepository.findOAuthAccount).mockResolvedValue(null)
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(mockUser)
    vi.mocked(authRepository.linkOAuthAccountAndCreateSession).mockResolvedValue(
      undefined,
    )

    const result = await authService.loginWithGoogle('authorization-code')

    expect(
      authRepository.linkOAuthAccountAndCreateSession,
    ).toHaveBeenCalledWith(
      mockUser.id,
      'google',
      googlePayload.sub,
      googlePayload.email,
      expect.any(String),
      expect.any(Date),
    )

    expect(result.user.id).toBe(mockUser.id)
  })

  it('rejects unverified Google email addresses', async () => {
    vi.mocked(googleOAuthClient.verifyIdToken).mockResolvedValue({
      getPayload: () => ({
        ...googlePayload,
        email_verified: false,
      }),
    } as never)

    await expect(
      authService.loginWithGoogle('authorization-code'),
    ).rejects.toThrow()

    expect(authRepository.createOAuthUserAndSession).not.toHaveBeenCalled()
  })

  it('rejects invalid Google tokens', async () => {
    vi.mocked(googleOAuthClient.verifyIdToken).mockRejectedValue(
      new Error('Invalid token'),
    )

    await expect(
      authService.loginWithGoogle('authorization-code'),
    ).rejects.toThrow()
  })

  it('rejects disabled accounts linked to Google', async () => {
    vi.mocked(authRepository.findOAuthAccount).mockResolvedValue({
      id: 'oauth-123',
      user_id: mockUser.id,
      provider: 'google',
      provider_user_id: googlePayload.sub,
      provider_email: googlePayload.email,
      created_at: new Date(),
    })

    vi.mocked(authRepository.findUserById).mockResolvedValue({
      ...mockUser,
      disabled_at: new Date(),
    })

    await expect(
      authService.loginWithGoogle('authorization-code'),
    ).rejects.toThrow()

    expect(authRepository.createSession).not.toHaveBeenCalled()
  })

  it('rejects missing Google identity information', async () => {
    vi.mocked(googleOAuthClient.verifyIdToken).mockResolvedValue({
      getPayload: () => ({
        email_verified: true,
      }),
    } as never)

    await expect(
      authService.loginWithGoogle('authorization-code'),
    ).rejects.toThrow()

    expect(authRepository.createOAuthUserAndSession).not.toHaveBeenCalled()
  })
})

describe('authService.login passwordless accounts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects accounts without a password', async () => {
    vi.mocked(authRepository.findUserByEmail).mockResolvedValue(googleUser)

    await expect(
      authService.login('test@example.com', 'password123'),
    ).rejects.toThrow('Invalid email or password')

    expect(argon2.verify).not.toHaveBeenCalled()
    expect(authRepository.createSession).not.toHaveBeenCalled()
  })
})

describe('authService repository failures', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('propagates registration repository errors', async () => {
    const databaseError = new Error('Database unavailable')

    vi.mocked(authRepository.findUserByEmail).mockRejectedValue(databaseError)

    await expect(
      authService.register('test@example.com', 'password123'),
    ).rejects.toThrow('Database unavailable')
  })

  it('propagates login repository errors', async () => {
    const databaseError = new Error('Database unavailable')

    vi.mocked(authRepository.findUserByEmail).mockRejectedValue(databaseError)

    await expect(
      authService.login('test@example.com', 'password123'),
    ).rejects.toThrow('Database unavailable')
  })
})
