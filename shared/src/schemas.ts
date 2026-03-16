import { z } from 'zod'

import {
  CLASSIFY_BY_VALUES,
  GROUP_UNIT_VALUES,
  JOB_NAME_VALUES,
  JOB_RETRY_EVENT_STATUS_VALUES,
  JOB_RUN_STATUS_VALUES,
  NOTIFICATION_KIND_VALUES,
  NOTIFICATION_LIST_STATUS_VALUES,
  ORDER_VALUES,
  PRIORITY_VALUES,
  TASK_STATUS_VALUES,
} from './types'

const ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

export const isoDatetimeSchema = z.string().refine(
  (value) => ISO_DATETIME_REGEX.test(value) && !Number.isNaN(Date.parse(value)),
  'Invalid ISO datetime'
)

export const nullableIsoDatetimeSchema = isoDatetimeSchema.nullable()

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  priority: z.enum(PRIORITY_VALUES),
  status: z.enum(TASK_STATUS_VALUES),
  createdAt: isoDatetimeSchema,
  startedAt: nullableIsoDatetimeSchema,
  completedAt: nullableIsoDatetimeSchema,
  dueAt: nullableIsoDatetimeSchema,
  elapsedSeconds: z.number().int().nonnegative(),
  updatedAt: isoDatetimeSchema,
})

export const groupedTasksSchema = z.object({
  classifyBy: z.enum(CLASSIFY_BY_VALUES),
  groupUnit: z.enum(GROUP_UNIT_VALUES),
  groups: z.array(
    z.object({
      groupKey: z.string().min(1),
      items: z.array(taskSchema),
    })
  ),
})

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  priority: z.enum(PRIORITY_VALUES),
  dueAt: nullableIsoDatetimeSchema.optional(),
})

export const listTasksQuerySchema = z.object({
  classifyBy: z.enum(CLASSIFY_BY_VALUES).optional(),
  sortBy: z.enum(CLASSIFY_BY_VALUES).optional(),
  order: z.enum(ORDER_VALUES).default('desc'),
  groupUnit: z.enum(GROUP_UNIT_VALUES).default('day'),
})

export const notificationSchema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1),
  kind: z.enum(NOTIFICATION_KIND_VALUES),
  message: z.string().trim().min(1),
  dedupeKey: z.string().trim().min(1),
  createdAt: isoDatetimeSchema,
  readAt: nullableIsoDatetimeSchema,
})

export const notificationListResponseSchema = z.object({
  items: z.array(notificationSchema),
  unreadCount: z.number().int().nonnegative(),
})

export const listNotificationsQuerySchema = z.object({
  status: z.enum(NOTIFICATION_LIST_STATUS_VALUES).default('unread'),
  kind: z.enum(NOTIFICATION_KIND_VALUES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export const jobRunSchema = z.object({
  id: z.string().min(1),
  jobName: z.enum(JOB_NAME_VALUES),
  status: z.enum(JOB_RUN_STATUS_VALUES),
  scheduledAt: isoDatetimeSchema,
  startedAt: isoDatetimeSchema,
  finishedAt: nullableIsoDatetimeSchema,
  attemptCount: z.number().int().nonnegative(),
  errorMessage: z.string().nullable(),
})

export const jobRetryEventSchema = z.object({
  id: z.string().min(1),
  jobRunId: z.string().min(1),
  attempt: z.number().int().positive(),
  status: z.enum(JOB_RETRY_EVENT_STATUS_VALUES),
  errorMessage: z.string().nullable(),
  createdAt: isoDatetimeSchema,
})

export const monitorSummarySchema = z.object({
  lastRunAt: nullableIsoDatetimeSchema,
  successCount: z.number().int().nonnegative(),
  failureCount: z.number().int().nonnegative(),
  latestErrorMessage: z.string().nullable(),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type ListTasksQueryInput = z.infer<typeof listTasksQuerySchema>
export type ListNotificationsQueryInput = z.infer<typeof listNotificationsQuerySchema>
