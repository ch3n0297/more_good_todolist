import type { Priority, Task, TaskStatus } from '@todo/shared'

import type { TaskRepository } from '@/domain/task-model'

type InternalTask = Task & { runningSince: string | null }

export class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks = new Map<string, InternalTask>()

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
  }): Task {
    const task: InternalTask = {
      id: input.id,
      title: input.title,
      description: input.description,
      priority: input.priority,
      status: input.status,
      createdAt: input.createdAt,
      startedAt: input.startedAt,
      completedAt: input.completedAt,
      dueAt: input.dueAt,
      elapsedSeconds: input.elapsedSeconds,
      updatedAt: input.updatedAt,
      runningSince: input.runningSince,
    }

    this.tasks.set(task.id, task)
    return this.toPublicTask(task)
  }

  findById(id: string): (Task & { runningSince?: string | null }) | null {
    const task = this.tasks.get(id)
    if (!task) {
      return null
    }
    return { ...task }
  }

  save(task: Task & { runningSince?: string | null }): Task {
    const next: InternalTask = {
      ...task,
      runningSince: task.runningSince ?? null,
    }
    this.tasks.set(task.id, next)
    return this.toPublicTask(next)
  }

  list(): Array<Task & { runningSince?: string | null }> {
    return Array.from(this.tasks.values()).map((task) => ({ ...task }))
  }

  private toPublicTask(task: InternalTask): Task {
    const { runningSince: _runningSince, ...publicTask } = task
    return publicTask
  }
}
