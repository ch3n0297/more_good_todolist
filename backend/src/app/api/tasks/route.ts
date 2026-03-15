import { getTaskService } from '@/lib/container'
import { okJson, unknownErrorToResponse } from '@/lib/http'
import { parseCreateTaskBody } from '@/lib/parse-body'
import { parseListQuery } from '@/lib/parse-query'

export async function GET(request: Request) {
  try {
    const taskService = getTaskService()
    const url = new URL(request.url)
    const query = parseListQuery(url)
    const data = taskService.listTasks({
      classifyBy: query.classifyBy,
      sortBy: query.sortBy,
      order: query.order,
      groupUnit: query.groupUnit,
    })
    return okJson(data)
  } catch (error) {
    return unknownErrorToResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    const taskService = getTaskService()
    const body = await parseCreateTaskBody(request)
    const created = taskService.createTask(body)
    return okJson(created, 201)
  } catch (error) {
    return unknownErrorToResponse(error)
  }
}
