import type { Clock } from '@/domain/task-model'
import { AppError } from '@/domain/errors'

import { TaskService } from '@/lib/task-service'
import { InMemoryTaskRepository } from '@/repository/in-memory'

class FakeClock implements Clock {
  private queue: Date[] = []

  enqueue(iso: string): void {
    this.queue.push(new Date(iso))
  }

  now(): Date {
    if (this.queue.length === 0) {
      throw new Error('No queued time in FakeClock')
    }
    return this.queue.shift()!
  }
}

describe('TaskService', () => {
  it('should run full lifecycle with elapsed accumulation and reopen rule', () => {
    const repo = new InMemoryTaskRepository()
    const clock = new FakeClock()
    const service = new TaskService(repo, clock)

    clock.enqueue('2026-03-03T00:00:00.000Z')
    const created = service.createTask({
      title: 'Read docs',
      description: 'Read all architecture docs',
      priority: 'high',
    })
    expect(created.dueAt).toBeNull()

    clock.enqueue('2026-03-03T00:00:10.000Z')
    const started = service.startTask(created.id)
    expect(started.status).toBe('in_progress')

    clock.enqueue('2026-03-03T00:01:10.000Z')
    const paused = service.pauseTask(created.id)
    expect(paused.status).toBe('paused')
    expect(paused.elapsedSeconds).toBe(60)

    clock.enqueue('2026-03-03T00:02:00.000Z')
    const resumed = service.resumeTask(created.id)
    expect(resumed.status).toBe('in_progress')

    clock.enqueue('2026-03-03T00:02:30.000Z')
    const completed = service.completeTask(created.id)
    expect(completed.status).toBe('completed')
    expect(completed.elapsedSeconds).toBe(90)
    expect(completed.completedAt).toBe('2026-03-03T00:02:30.000Z')

    clock.enqueue('2026-03-03T00:03:00.000Z')
    const reopened = service.reopenTask(created.id)
    expect(reopened.status).toBe('in_progress')
    expect(reopened.completedAt).toBeNull()
    expect(reopened.elapsedSeconds).toBe(90)
  })

  it('should reject invalid state transition', () => {
    const repo = new InMemoryTaskRepository()
    const clock = new FakeClock()
    const service = new TaskService(repo, clock)

    clock.enqueue('2026-03-03T00:00:00.000Z')
    const created = service.createTask({
      title: 'Task',
      description: 'Task desc',
      priority: 'medium',
    })

    expect(() => service.completeTask(created.id)).toThrowError(AppError)
    expect(() => service.completeTask(created.id)).toThrowError(
      'Task cannot be completed from current status'
    )
  })

  it('should normalize dueAt during task creation', () => {
    const repo = new InMemoryTaskRepository()
    const clock = new FakeClock()
    const service = new TaskService(repo, clock)

    clock.enqueue('2026-03-03T00:00:00.000Z')
    const created = service.createTask({
      title: 'Prepare reminder',
      description: 'Create a task with due time',
      priority: 'medium',
      dueAt: '2026-03-05T08:15:00+08:00',
    })

    expect(created.dueAt).toBe('2026-03-05T00:15:00.000Z')
  })

  it('should group by completedAt and exclude unfinished tasks', () => {
    const repo = new InMemoryTaskRepository()
    const clock = new FakeClock()
    const service = new TaskService(repo, clock)

    clock.enqueue('2026-03-03T00:00:00.000Z')
    const first = service.createTask({
      title: 'A',
      description: 'A desc',
      priority: 'low',
    })

    clock.enqueue('2026-03-03T00:00:10.000Z')
    service.startTask(first.id)
    clock.enqueue('2026-03-03T00:01:10.000Z')
    service.completeTask(first.id)

    clock.enqueue('2026-03-04T00:00:00.000Z')
    service.createTask({
      title: 'B',
      description: 'B desc',
      priority: 'high',
    })

    const grouped = service.listTasks({
      classifyBy: 'completedAt',
      sortBy: 'completedAt',
      order: 'desc',
      groupUnit: 'day',
    })

    if (!('groups' in grouped)) {
      throw new Error('Expected grouped response')
    }

    expect(grouped.groups).toHaveLength(1)
    expect(grouped.groups[0]?.groupKey).toBe('2026-03-03')
    expect(grouped.groups[0]?.items).toHaveLength(1)
  })
})
