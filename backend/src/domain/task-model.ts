import type {
  ClassifyBy,
  CreateTaskInput,
  GroupUnit,
  JobRetryEvent,
  JobRun,
  Notification,
  NotificationListStatus,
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
    dueAt: string | null
    elapsedSeconds: number
    updatedAt: string
    runningSince: string | null
  }): Task

  findById(id: string): (Task & { runningSince?: string | null }) | null

  save(task: Task & { runningSince?: string | null }): Task

  list(): Array<Task & { runningSince?: string | null }>
}

export interface NotificationRepository {
  create(notification: Notification): Notification

  findByDedupeKey(dedupeKey: string): Notification | null

  list(options?: {
    status?: NotificationListStatus
    kind?: Notification['kind']
    limit?: number
  }): Notification[]

  markRead(id: string, readAt: string): Notification | null
}

export interface JobRunRepository {
  create(jobRun: JobRun): JobRun

  save(jobRun: JobRun): JobRun

  listRecent(limit: number): JobRun[]
}

export interface JobRetryEventRepository {
  create(event: JobRetryEvent): JobRetryEvent

  listByJobRunId(jobRunId: string): JobRetryEvent[]
}

export interface CreateTaskPayload extends CreateTaskInput {}

export interface ListTasksPayload {
  classifyBy?: ClassifyBy
  sortBy?: ClassifyBy
  order: SortOrder
  groupUnit: GroupUnit
}
