import { OAuth2Client } from 'google-auth-library'

import { config } from './env'

export const googleOAuthClient = new OAuth2Client(
  config.googleClientId,
  config.googleClientSecret,
  config.googleRedirectUri,
)
