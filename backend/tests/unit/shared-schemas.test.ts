import {
  createTaskSchema,
  jobRetryEventSchema,
  jobRunSchema,
  monitorSummarySchema,
  notificationListResponseSchema,
  notificationSchema,
  taskSchema,
} from '@todo/shared'

describe('shared schemas', () => {
  it('should accept optional dueAt and reject invalid datetime strings', () => {
    const valid = createTaskSchema.safeParse({
      title: 'Task',
      description: 'desc',
      priority: 'high',
      dueAt: '2026-03-10T08:00:00+08:00',
    })
    expect(valid.success).toBe(true)

    const nullable = createTaskSchema.safeParse({
      title: 'Task',
      description: 'desc',
      priority: 'medium',
      dueAt: null,
    })
    expect(nullable.success).toBe(true)

    const invalid = createTaskSchema.safeParse({
      title: 'Task',
      description: 'desc',
      priority: 'low',
      dueAt: 'tomorrow-morning',
    })
    expect(invalid.success).toBe(false)
  })

  it('should parse phase-one notification, job, and monitor contracts', () => {
    expect(
      taskSchema.parse({
        id: 'task-1',
        title: 'Task',
        description: 'desc',
        priority: 'high',
        status: 'todo',
        createdAt: '2026-03-10T00:00:00.000Z',
        startedAt: null,
        completedAt: null,
        dueAt: '2026-03-11T00:00:00.000Z',
        elapsedSeconds: 0,
        updatedAt: '2026-03-10T00:00:00.000Z',
      }).dueAt
    ).toBe('2026-03-11T00:00:00.000Z')

    expect(
      notificationSchema.parse({
        id: 'notification-1',
        taskId: 'task-1',
        kind: 'due_soon',
        message: 'Task is due soon',
        dedupeKey: 'due_soon:task-1',
        createdAt: '2026-03-10T00:00:00.000Z',
        readAt: null,
      }).kind
    ).toBe('due_soon')

    expect(
      notificationListResponseSchema.parse({
        items: [
          {
            id: 'notification-1',
            taskId: 'task-1',
            kind: 'overdue',
            message: 'Task is overdue',
            dedupeKey: 'overdue:task-1',
            createdAt: '2026-03-10T00:00:00.000Z',
            readAt: null,
          },
        ],
        unreadCount: 1,
      }).unreadCount
    ).toBe(1)

    expect(
      jobRunSchema.parse({
        id: 'job-run-1',
        jobName: 'due_scan',
        status: 'success',
        scheduledAt: '2026-03-10T00:00:00.000Z',
        startedAt: '2026-03-10T00:00:05.000Z',
        finishedAt: '2026-03-10T00:00:10.000Z',
        attemptCount: 1,
        errorMessage: null,
      }).jobName
    ).toBe('due_scan')

    expect(
      jobRetryEventSchema.parse({
        id: 'retry-1',
        jobRunId: 'job-run-1',
        attempt: 1,
        status: 'scheduled',
        errorMessage: null,
        createdAt: '2026-03-10T00:05:00.000Z',
      }).status
    ).toBe('scheduled')

    expect(
      monitorSummarySchema.parse({
        lastRunAt: '2026-03-10T00:10:00.000Z',
        successCount: 3,
        failureCount: 1,
        latestErrorMessage: 'last failure',
      }).failureCount
    ).toBe(1)
  })
})
