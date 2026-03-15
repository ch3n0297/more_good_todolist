import { InMemoryTaskRepository } from '@/repository/in-memory'
import { SqliteTaskRepository } from '@/repository/sqlite'

import { SystemClock } from '@/lib/clock'
import { TaskService } from '@/lib/task-service'

let taskService: TaskService | null = null

function createTaskService(): TaskService {
  const isTest = process.env.NODE_ENV === 'test'
  const repo = isTest ? new InMemoryTaskRepository() : new SqliteTaskRepository()
  const clock = new SystemClock()
  return new TaskService(repo, clock)
}

export function getTaskService(): TaskService {
  if (!taskService) {
    taskService = createTaskService()
  }
  return taskService
}

export function setTaskServiceForTest(nextService: TaskService): void {
  if (process.env.NODE_ENV !== 'test') {
    return
  }
  taskService = nextService
}
