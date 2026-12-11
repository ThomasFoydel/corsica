import { consumer } from '../../config/kafka'
import { saveEvent } from './event.repository'
import { isAnalyticsEvent } from './event.validator'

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

      console.log(`Processed event: ${parsed.eventType} (${parsed.eventId})`)
    },
  })
}
