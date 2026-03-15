import type { ClassifyBy, GroupedTasks, GroupUnit, Task } from '@todo/shared'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

interface ApiErrorShape {
  code: string
  message: string
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) {
    return
  }

  const body = (await parseJson(response)) as ApiErrorShape | null
  const message = body?.message ?? `HTTP ${response.status}`
  throw new Error(message)
}

export async function fetchGroupedTasks(params: {
  classifyBy: ClassifyBy
  groupUnit: GroupUnit
}): Promise<GroupedTasks> {
  const search = new URLSearchParams({
    classifyBy: params.classifyBy,
    sortBy: params.classifyBy,
    groupUnit: params.groupUnit,
    order: 'desc',
  })

  const response = await fetch(`${API_BASE}/api/tasks?${search.toString()}`)
  await assertOk(response)
  return (await response.json()) as GroupedTasks
}

export async function createTask(input: {
  title: string
  description: string
  priority: 'low' | 'medium' | 'high'
}): Promise<Task> {
  const response = await fetch(`${API_BASE}/api/tasks`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  await assertOk(response)
  return (await response.json()) as Task
}

export async function taskAction(
  id: string,
  action: 'start' | 'pause' | 'resume' | 'complete' | 'reopen'
): Promise<Task> {
  const response = await fetch(`${API_BASE}/api/tasks/${id}/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  })
  await assertOk(response)
  return (await response.json()) as Task
}

