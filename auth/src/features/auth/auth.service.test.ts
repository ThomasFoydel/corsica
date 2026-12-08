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
