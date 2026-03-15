import type {
  ClassifyBy,
  CreateTaskInput,
  GroupUnit,
  Priority,
  SortOrder,
  Task,
  TaskStatus,
} from '@todo/shared'

export interface Clock {
  now(): Date
}

export interface TaskRepository {
  create(input: {
    id: string
    title: string
    description: string
    priority: Priority
    status: TaskStatus
    createdAt: string
    startedAt: string | null
    completedAt: string | null
    elapsedSeconds: number
    updatedAt: string
    runningSince: string | null
  }): Task

  findById(id: string): (Task & { runningSince?: string | null }) | null

  save(task: Task & { runningSince?: string | null }): Task

  list(): Array<Task & { runningSince?: string | null }>
}

export interface CreateTaskPayload extends CreateTaskInput {}

export interface ListTasksPayload {
  classifyBy?: ClassifyBy
  sortBy?: ClassifyBy
  order: SortOrder
  groupUnit: GroupUnit
}

