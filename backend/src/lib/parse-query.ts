import type { ListTasksQueryInput } from '@todo/shared'
import { listTasksQuerySchema } from '@todo/shared'

import { AppError } from '@/domain/errors'

export function parseListQuery(url: URL): ListTasksQueryInput {
  const raw = {
    classifyBy: url.searchParams.get('classifyBy') ?? undefined,
    sortBy: url.searchParams.get('sortBy') ?? undefined,
    order: url.searchParams.get('order') ?? undefined,
    groupUnit: url.searchParams.get('groupUnit') ?? undefined,
  }

  const parsed = listTasksQuerySchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError(400, 'invalid_request', 'Invalid query parameters', {
      issues: parsed.error.issues,
    })
  }

  return parsed.data
}

