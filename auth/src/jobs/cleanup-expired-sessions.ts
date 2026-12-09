import 'dotenv/config'

import { pool } from '../config/database'
import { authRepository } from '../features/auth/auth.repository'

async function main(): Promise<void> {
  try {
    await authRepository.deleteExpiredSessions()
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error('Session cleanup failed:', error)
  process.exitCode = 1
})
