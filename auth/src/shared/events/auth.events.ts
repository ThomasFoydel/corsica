export const AUTH_EVENTS = {
  USER_REGISTERED: 'auth.user.registered',
  USER_LOGGED_IN: 'auth.user.logged_in',
  USER_DISABLED: 'auth.user.disabled',
} as const

export interface UserRegisteredEvent {
  eventId: string
  eventType: typeof AUTH_EVENTS.USER_REGISTERED
  occurredAt: string
  userId: string
}

export interface UserLoggedInEvent {
  eventId: string
  eventType: typeof AUTH_EVENTS.USER_LOGGED_IN
  occurredAt: string
  userId: string
}

export interface UserDisabledEvent {
  eventId: string
  eventType: typeof AUTH_EVENTS.USER_DISABLED
  occurredAt: string
  userId: string
}

export type AuthEvent =
  | UserRegisteredEvent
  | UserLoggedInEvent
  | UserDisabledEvent
