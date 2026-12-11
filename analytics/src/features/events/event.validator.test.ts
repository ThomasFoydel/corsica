import { describe, expect, it } from 'vitest'
import { isAnalyticsEvent } from './event.validator'

const validEvent = {
  eventId: 'afaf424f-e511-4d5b-a6c4-ac6fe6cdd303',
  eventType: 'auth.user.registered',
  occurredAt: '2026-12-09T22:13:20.866Z',
  userId: '2ff409d9-57ac-4a9a-9d47-b0c442c63edb',
}

describe('isAnalyticsEvent', () => {
  it('accepts a valid event', () => {
    expect(isAnalyticsEvent(validEvent)).toBe(true)
  })

  it('rejects a missing event ID', () => {
    const event = { ...validEvent, eventId: undefined }

    expect(isAnalyticsEvent(event)).toBe(false)
  })

  it('rejects an invalid user ID', () => {
    const event = { ...validEvent, userId: 'invalid' }

    expect(isAnalyticsEvent(event)).toBe(false)
  })

  it('rejects an event type outside the auth namespace', () => {
    const event = { ...validEvent, eventType: 'orders.created' }

    expect(isAnalyticsEvent(event)).toBe(false)
  })

  it('rejects an invalid timestamp', () => {
    const event = { ...validEvent, occurredAt: 'invalid' }

    expect(isAnalyticsEvent(event)).toBe(false)
  })

  it('rejects null', () => {
    expect(isAnalyticsEvent(null)).toBe(false)
  })
})
