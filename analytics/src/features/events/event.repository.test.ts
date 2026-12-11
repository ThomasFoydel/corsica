import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../config/database', () => ({
  pool: {
    query: vi.fn(),
  },
}))

import { pool } from '../../config/database'
import { saveEvent } from './event.repository'

const event = {
  eventId: 'afaf424f-e511-4d5b-a6c4-ac6fe6cdd303',
  eventType: 'auth.user.registered',
  occurredAt: '2026-12-09T22:13:20.866Z',
  userId: '2ff409d9-57ac-4a9a-9d47-b0c442c63edb',
}

describe('saveEvent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('inserts an event into the database', async () => {
    await saveEvent(event)

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO analytics_events'),
      [
        event.eventId,
        event.eventType,
        event.userId,
        event.occurredAt,
        JSON.stringify(event),
      ],
    )
  })

  it('uses the event ID to prevent duplicate inserts', async () => {
    await saveEvent(event)

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (event_id) DO NOTHING'),
      expect.any(Array),
    )
  })

  it('propagates database errors', async () => {
    vi.mocked(pool.query).mockRejectedValueOnce(new Error('Database unavailable'))

    await expect(saveEvent(event)).rejects.toThrow('Database unavailable')
  })
})
