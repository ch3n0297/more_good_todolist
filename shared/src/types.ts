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

export type Priority = (typeof PRIORITY_VALUES)[number]
export type TaskStatus = (typeof TASK_STATUS_VALUES)[number]
export type ClassifyBy = (typeof CLASSIFY_BY_VALUES)[number]
export type GroupUnit = (typeof GROUP_UNIT_VALUES)[number]
export type SortOrder = (typeof ORDER_VALUES)[number]

export interface Task {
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
}

export interface GroupedTasks {
  classifyBy: ClassifyBy
  groupUnit: GroupUnit
  groups: Array<{
    groupKey: string
    items: Task[]
  }>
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
