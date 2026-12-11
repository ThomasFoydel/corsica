import { pool } from '../../config/database'

export interface AnalyticsEvent {
  eventId: string
  eventType: string
  occurredAt: string
  userId: string
}

export async function saveEvent(event: AnalyticsEvent): Promise<void> {
  await pool.query(
    `INSERT INTO analytics_events (
        event_id,
        event_type,
        user_id,
        occurred_at,
        payload
    )
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (event_id) DO NOTHING`,
    [
      event.eventId,
      event.eventType,
      event.userId,
      event.occurredAt,
      JSON.stringify(event),
    ],
  )
}
