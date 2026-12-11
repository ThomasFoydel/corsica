import { consumer } from '../../config/kafka'
import { AnalyticsEvent, saveEvent } from './event.repository'

function isAnalyticsEvent(value: unknown): value is AnalyticsEvent {
  if (!value || typeof value !== 'object') {
    return false
  }

  const event = value as Record<string, unknown>

  return (
    typeof event.eventId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      event.eventId,
    ) &&
    typeof event.eventType === 'string' &&
    event.eventType.startsWith('auth.') &&
    typeof event.userId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      event.userId,
    ) &&
    typeof event.occurredAt === 'string' &&
    !Number.isNaN(Date.parse(event.occurredAt))
  )
}

export async function startEventConsumer(): Promise<void> {
  await consumer.connect()

  await consumer.subscribe({
    topic: 'auth.events',
    fromBeginning: true,
  })

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) {
        console.warn('Skipping event with empty message value')
        return
      }

      let parsed: unknown

      try {
        parsed = JSON.parse(message.value.toString())
      } catch {
        console.warn('Skipping event with invalid JSON')
        return
      }

      if (!isAnalyticsEvent(parsed)) {
        console.warn('Skipping event with invalid structure')
        return
      }

      await saveEvent(parsed)

      console.log(`Processed event: ${parsed.eventType} ${parsed.eventId}`)
    },
  })
}
