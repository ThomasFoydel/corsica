import { pool } from './config/database'
import { consumer } from './config/kafka'
import { startEventConsumer } from './features/events/event.consumer'

let shuttingDown = false

async function shutdown(): Promise<void> {
  if (shuttingDown) {
    return
  }

  shuttingDown = true

  console.log('Shutting down Analytics service')

  try {
    await consumer.disconnect()
  } finally {
    await pool.end()
    process.exit(0)
  }
}

process.once('SIGINT', () => void shutdown())
process.once('SIGTERM', () => void shutdown())

async function start(): Promise<void> {
  await pool.query('SELECT 1')
  console.log('Connected to Analytics database')

  await startEventConsumer()
  console.log('Analytics consumer started')
}

start().catch(async (error: unknown) => {
  console.error('Failed to start Analytics service:', error)

  try {
    await consumer.disconnect()
  } finally {
    await pool.end()
    process.exit(1)
  }
})
