import { NextFunction, Request, Response } from 'express'
import createError from 'http-errors'

import { config } from '../../config/env'

const allowedOrigin = new URL(config.frontendUrl).origin

const protectedMethods = ['POST', 'PUT', 'PATCH', 'DELETE']

export function csrfProtection(
  req: Request,
  _reqres: Response,
  next: NextFunction,
): void {
  if (!protectedMethods.includes(req.method)) {
    return next()
  }

  if (req.get('origin') !== allowedOrigin) {
    return next(createError(403, 'Invalid request origin'))
  }

  next()
}
