import { pool } from '../../config/database'

export const healthRepository = {
  async checkDatabase(): Promise<void> {
    await pool.query('SELECT 1')
  },
}
