export interface UserRecord {
  id: string
  email: string
  password_hash: string | null
  email_verified_at: Date | null
  disabled_at: Date | null
  created_at: Date
  updated_at: Date
}

export interface SessionRecord {
  id: string
  user_id: string
  token_hash: string
  expires_at: Date
  created_at: Date
}

export interface OAuthAccountRecord {
  id: string
  user_id: string
  provider: string
  provider_user_id: string
  provider_email: string | null
  created_at: Date
}

export interface RegisterRequestDto {
  email: string
  password: string
}

export interface LoginRequestDto {
  email: string
  password: string
}

export interface UserResponseDto {
  id: string
  email: string
  emailVerifiedAt: Date | null
  createdAt: Date
}

export interface AuthResponseDto {
  user: UserResponseDto
  sessionToken: string
}
