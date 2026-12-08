import { NextFunction, Request, Response } from 'express'
import createError from 'http-errors'

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (res.headersSent) {
    return next(error)
  }

  if (createError.isHttpError(error)) {
    return res.status(error.statusCode).json({
      error: error.message,
    })
  }

  console.error(`${req.method} ${req.originalUrl} failed:`, error)

  return res.status(500).json({
    error: 'Internal server error',
  })
}
