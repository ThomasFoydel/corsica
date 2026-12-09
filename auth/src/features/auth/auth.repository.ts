import { pool } from '../../config/database'

import type {
  OAuthAccountRecord,
  SessionRecord,
  UserRecord,
} from './auth.types'

export const authRepository = {
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const result = await pool.query<UserRecord>(
      `SELECT *
       FROM users
       WHERE email = $1`,
      [email],
    )

    return result.rows[0] ?? null
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    const result = await pool.query<UserRecord>(
      `SELECT *
       FROM users
       WHERE id = $1`,
      [id],
    )

    return result.rows[0] ?? null
  },

  async createUserAndSession(
    email: string,
    passwordHash: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<UserRecord> {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      const userResult = await client.query<UserRecord>(
        `INSERT INTO users (email, password_hash)
         VALUES ($1, $2)
         RETURNING *`,
        [email, passwordHash],
      )

      const user = userResult.rows[0]

      await client.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, tokenHash, expiresAt],
      )

      await client.query('COMMIT')

      return user
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {})
      throw error
    } finally {
      client.release()
    }
  },

  async createSession(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await pool.query(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    )
  },

  async findSessionByTokenHash(
    tokenHash: string,
  ): Promise<SessionRecord | null> {
    const result = await pool.query<SessionRecord>(
      `SELECT *
       FROM sessions
       WHERE token_hash = $1
       AND expires_at > NOW()`,
      [tokenHash],
    )

    return result.rows[0] ?? null
  },

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    await pool.query(
      `DELETE FROM sessions
       WHERE token_hash = $1`,
      [tokenHash],
    )
  },

  async deleteExpiredSessions(): Promise<void> {
    await pool.query(
      `DELETE FROM sessions
     WHERE expires_at <= CURRENT_TIMESTAMP`,
    )
  },

  async findOAuthAccount(
    provider: string,
    providerUserId: string,
  ): Promise<OAuthAccountRecord | null> {
    const result = await pool.query<OAuthAccountRecord>(
      `SELECT *
       FROM oauth_accounts
       WHERE provider = $1
       AND provider_user_id = $2`,
      [provider, providerUserId],
    )

    return result.rows[0] ?? null
  },

  async createOAuthUserAndSession(
    email: string,
    provider: string,
    providerUserId: string,
    providerEmail: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<UserRecord> {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      const userResult = await client.query<UserRecord>(
        `INSERT INTO users (email, email_verified_at)
         VALUES ($1, CURRENT_TIMESTAMP)
         RETURNING *`,
        [email],
      )

      const user = userResult.rows[0]

      await client.query(
        `INSERT INTO oauth_accounts (
          user_id,
          provider,
          provider_user_id,
          provider_email
        )
        VALUES ($1, $2, $3, $4)`,
        [user.id, provider, providerUserId, providerEmail],
      )

      await client.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, tokenHash, expiresAt],
      )

      await client.query('COMMIT')

      return user
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {})
      throw error
    } finally {
      client.release()
    }
  },

  async linkOAuthAccountAndCreateSession(
    userId: string,
    provider: string,
    providerUserId: string,
    providerEmail: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      await client.query(
        `INSERT INTO oauth_accounts (
          user_id,
          provider,
          provider_user_id,
          provider_email
        )
        VALUES ($1, $2, $3, $4)`,
        [userId, provider, providerUserId, providerEmail],
      )

      await client.query(
        `UPDATE users
         SET email_verified_at = COALESCE(
           email_verified_at,
           CURRENT_TIMESTAMP
         )
         WHERE id = $1`,
        [userId],
      )

      await client.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [userId, tokenHash, expiresAt],
      )

      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {})
      throw error
    } finally {
      client.release()
    }
  },
}
