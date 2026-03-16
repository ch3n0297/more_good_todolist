export const PRIORITY_VALUES = ['low', 'medium', 'high'] as const
export const TASK_STATUS_VALUES = [
  'todo',
  'in_progress',
  'paused',
  'completed',
] as const
export const CLASSIFY_BY_VALUES = ['createdAt', 'completedAt'] as const
export const GROUP_UNIT_VALUES = ['day', 'month'] as const
export const ORDER_VALUES = ['asc', 'desc'] as const
export const NOTIFICATION_KIND_VALUES = ['due_soon', 'overdue', 'job_failed'] as const
export const NOTIFICATION_LIST_STATUS_VALUES = ['unread', 'all'] as const
export const JOB_NAME_VALUES = ['due_scan', 'overdue_scan', 'retry_runner'] as const
export const JOB_RUN_STATUS_VALUES = ['success', 'failed', 'partial'] as const
export const JOB_RETRY_EVENT_STATUS_VALUES = [
  'scheduled',
  'running',
  'failed',
  'success',
] as const

export type Priority = (typeof PRIORITY_VALUES)[number]
export type TaskStatus = (typeof TASK_STATUS_VALUES)[number]
export type ClassifyBy = (typeof CLASSIFY_BY_VALUES)[number]
export type GroupUnit = (typeof GROUP_UNIT_VALUES)[number]
export type SortOrder = (typeof ORDER_VALUES)[number]
export type NotificationKind = (typeof NOTIFICATION_KIND_VALUES)[number]
export type NotificationListStatus = (typeof NOTIFICATION_LIST_STATUS_VALUES)[number]
export type JobName = (typeof JOB_NAME_VALUES)[number]
export type JobRunStatus = (typeof JOB_RUN_STATUS_VALUES)[number]
export type JobRetryEventStatus = (typeof JOB_RETRY_EVENT_STATUS_VALUES)[number]

export interface Task {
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
}

export interface GroupedTasks {
  classifyBy: ClassifyBy
  groupUnit: GroupUnit
  groups: Array<{
    groupKey: string
    items: Task[]
  }>
}

export interface Notification {
  id: string
  taskId: string
  kind: NotificationKind
  message: string
  dedupeKey: string
  createdAt: string
  readAt: string | null
}

export interface NotificationListResponse {
  items: Notification[]
  unreadCount: number
}

export interface JobRun {
  id: string
  jobName: JobName
  status: JobRunStatus
  scheduledAt: string
  startedAt: string
  finishedAt: string | null
  attemptCount: number
  errorMessage: string | null
}

export interface JobRetryEvent {
  id: string
  jobRunId: string
  attempt: number
  status: JobRetryEventStatus
  errorMessage: string | null
  createdAt: string
}

export interface MonitorSummary {
  lastRunAt: string | null
  successCount: number
  failureCount: number
  latestErrorMessage: string | null
}

export interface TaskError {
  code:
    | 'invalid_request'
    | 'task_not_found'
    | 'invalid_state_transition'
    | 'internal_error'
  message: string
  details?: Record<string, unknown>
}
