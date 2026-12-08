import createError from 'http-errors'

export interface Credentials {
  email: string
  password: string
}

export function validateCredentials(body: unknown): Credentials {
  if (!body || typeof body !== 'object') {
    throw createError(400, 'Invalid request body')
  }

  const { email, password } = body as Record<string, unknown>

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    throw createError(400, 'Email and password are required')
  }

  return { email, password }
}
