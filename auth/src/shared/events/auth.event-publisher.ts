import { connectKafka, producer } from '../../config/kafka'
import type { AuthEvent } from './auth.events'

let connectionPromise: Promise<void> | null = null

async function ensureConnected(): Promise<void> {
  if (!connectionPromise) {
    connectionPromise = connectKafka().catch((error: unknown) => {
      connectionPromise = null
      throw error
    })
  }

  await connectionPromise
}

export async function publishAuthEvent(event: AuthEvent): Promise<void> {
  try {
    await ensureConnected()

    await producer.send({
      topic: 'auth.events',
      messages: [
        {
          key: event.userId,
          value: JSON.stringify(event),
        },
      ],
    })
  } catch (error) {
    console.error('Failed to publish auth event:', error)
  }
}
