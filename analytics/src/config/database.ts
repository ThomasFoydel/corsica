import { Pool } from 'pg'

import { config } from './env'

export const pool = new Pool({
  connectionString: config.databaseUrl,
})

pool.on('error', (error) => {
  console.error(`Unexpected database error: ${error.message}`)
})
