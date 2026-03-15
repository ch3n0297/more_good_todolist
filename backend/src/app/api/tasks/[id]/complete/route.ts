import { getTaskService } from '@/lib/container'
import { okJson, unknownErrorToResponse } from '@/lib/http'

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const task = getTaskService().completeTask(id)
    return okJson(task)
  } catch (error) {
    return unknownErrorToResponse(error)
  }
}

