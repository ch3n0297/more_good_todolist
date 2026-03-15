import type { CreateTaskInput } from '@todo/shared'
import { createTaskSchema } from '@todo/shared'

import { AppError } from '@/domain/errors'

export async function parseCreateTaskBody(request: Request): Promise<CreateTaskInput> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    throw new AppError(400, 'invalid_request', 'Invalid JSON body')
  }

  const parsed = createTaskSchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError(400, 'invalid_request', 'Invalid request body', {
      issues: parsed.error.issues,
    })
  }

  return parsed.data
}

