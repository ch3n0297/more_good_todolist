import type { TaskError } from '@todo/shared'

import { AppError, isAppError } from '@/domain/errors'

export function okJson(data: unknown, status = 200): Response {
  return Response.json(data, { status })
}

export function appErrorToResponse(error: AppError): Response {
  const body: TaskError = {
    code: error.code,
    message: error.message,
    details: error.details,
  }
  return okJson(body, error.status)
}

export function unknownErrorToResponse(error: unknown): Response {
  if (isAppError(error)) {
    return appErrorToResponse(error)
  }

  const body: TaskError = {
    code: 'internal_error',
    message: 'Unexpected server error',
  }

  return okJson(body, 500)
}

