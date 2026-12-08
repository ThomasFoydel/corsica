import type { PoolClient } from 'pg'
import { pool } from '../../config/database'
import type { SessionRecord, UserRecord } from './auth.types'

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
    const client: PoolClient = await pool.connect()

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
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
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
}
