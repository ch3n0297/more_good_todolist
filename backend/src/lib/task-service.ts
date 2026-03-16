import type {
  ClassifyBy,
  GroupedTasks,
  GroupUnit,
  SortOrder,
  Task,
} from '@todo/shared'

import { createTaskId } from '@/lib/id'
import { diffSeconds, toGroupKey, toIso } from '@/lib/time'

import { AppError } from '@/domain/errors'
import type {
  Clock,
  CreateTaskPayload,
  ListTasksPayload,
  TaskRepository,
} from '@/domain/task-model'

type TaskWithRuntime = Task & { runningSince?: string | null }

function stableSort(
  tasks: TaskWithRuntime[],
  sortBy: ClassifyBy,
  order: SortOrder
): TaskWithRuntime[] {
  const factor = order === 'asc' ? 1 : -1

  return [...tasks]
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const aValue = a.task[sortBy] ?? ''
      const bValue = b.task[sortBy] ?? ''
      if (aValue < bValue) return -1 * factor
      if (aValue > bValue) return 1 * factor
      return a.index - b.index
    })
    .map((v) => v.task)
}

export class TaskService {
  constructor(
    private readonly repo: TaskRepository,
    private readonly clock: Clock
  ) {}

  createTask(payload: CreateTaskPayload): Task {
    const nowIso = toIso(this.clock.now())
    return this.repo.create({
      id: createTaskId(),
      title: payload.title,
      description: payload.description,
      priority: payload.priority,
      status: 'todo',
      createdAt: nowIso,
      startedAt: null,
      completedAt: null,
      dueAt: this.normalizeDueAt(payload.dueAt),
      elapsedSeconds: 0,
      updatedAt: nowIso,
      runningSince: null,
    })
  }

  startTask(id: string): Task {
    const task = this.mustFindTask(id)
    if (task.status !== 'todo') {
      throw new AppError(
        409,
        'invalid_state_transition',
        'Task cannot be started from current status',
        {
          taskId: id,
          currentStatus: task.status,
          expectedStatus: 'todo',
        }
      )
    }

    const nowIso = toIso(this.clock.now())
    return this.repo.save({
      ...task,
      status: 'in_progress',
      startedAt: task.startedAt ?? nowIso,
      updatedAt: nowIso,
      runningSince: nowIso,
    })
  }

  pauseTask(id: string): Task {
    const task = this.mustFindTask(id)
    if (task.status !== 'in_progress' || !task.runningSince) {
      throw new AppError(
        409,
        'invalid_state_transition',
        'Task cannot be paused from current status',
        {
          taskId: id,
          currentStatus: task.status,
          expectedStatus: 'in_progress',
        }
      )
    }

    const nowIso = toIso(this.clock.now())
    const inc = diffSeconds(task.runningSince, nowIso)

    return this.repo.save({
      ...task,
      status: 'paused',
      elapsedSeconds: task.elapsedSeconds + inc,
      updatedAt: nowIso,
      runningSince: null,
    })
  }

  resumeTask(id: string): Task {
    const task = this.mustFindTask(id)
    if (task.status !== 'paused') {
      throw new AppError(
        409,
        'invalid_state_transition',
        'Task cannot be resumed from current status',
        {
          taskId: id,
          currentStatus: task.status,
          expectedStatus: 'paused',
        }
      )
    }

    const nowIso = toIso(this.clock.now())
    return this.repo.save({
      ...task,
      status: 'in_progress',
      updatedAt: nowIso,
      runningSince: nowIso,
    })
  }

  completeTask(id: string): Task {
    const task = this.mustFindTask(id)
    if (task.status !== 'in_progress' || !task.runningSince) {
      throw new AppError(
        409,
        'invalid_state_transition',
        'Task cannot be completed from current status',
        {
          taskId: id,
          currentStatus: task.status,
          expectedStatus: 'in_progress',
        }
      )
    }

    const nowIso = toIso(this.clock.now())
    const inc = diffSeconds(task.runningSince, nowIso)

    return this.repo.save({
      ...task,
      status: 'completed',
      completedAt: nowIso,
      elapsedSeconds: task.elapsedSeconds + inc,
      updatedAt: nowIso,
      runningSince: null,
    })
  }

  reopenTask(id: string): Task {
    const task = this.mustFindTask(id)
    if (task.status !== 'completed') {
      throw new AppError(
        409,
        'invalid_state_transition',
        'Task cannot be reopened from current status',
        {
          taskId: id,
          currentStatus: task.status,
          expectedStatus: 'completed',
        }
      )
    }

    const nowIso = toIso(this.clock.now())
    return this.repo.save({
      ...task,
      status: 'in_progress',
      completedAt: null,
      updatedAt: nowIso,
      runningSince: nowIso,
    })
  }

  listTasks(payload: ListTasksPayload): Task[] | GroupedTasks {
    const tasks = this.repo.list()
    const classifyBy = payload.classifyBy
    const sortBy = payload.sortBy ?? classifyBy ?? 'createdAt'

    const filtered =
      classifyBy === 'completedAt'
        ? tasks.filter((t) => t.completedAt !== null)
        : tasks

    const sorted = stableSort(filtered, sortBy, payload.order)

    if (!classifyBy) {
      return sorted.map(this.stripRuntime)
    }

    return this.groupTasks(sorted, classifyBy, payload.groupUnit)
  }

  private groupTasks(
    tasks: TaskWithRuntime[],
    classifyBy: ClassifyBy,
    groupUnit: GroupUnit
  ): GroupedTasks {
    const map = new Map<string, Task[]>()

    for (const task of tasks) {
      const value = task[classifyBy]
      if (!value) continue

      const key = toGroupKey(value, groupUnit)
      if (!map.has(key)) {
        map.set(key, [])
      }
      map.get(key)!.push(this.stripRuntime(task))
    }

    return {
      classifyBy,
      groupUnit,
      groups: Array.from(map.entries()).map(([groupKey, items]) => ({
        groupKey,
        items,
      })),
    }
  }

  private mustFindTask(id: string): TaskWithRuntime {
    const task = this.repo.findById(id)
    if (!task) {
      throw new AppError(404, 'task_not_found', 'Task not found', { taskId: id })
    }
    return task
  }

  private normalizeDueAt(dueAt: string | null | undefined): string | null {
    if (dueAt == null) {
      return null
    }

    const parsed = new Date(dueAt)
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(400, 'invalid_request', 'Invalid dueAt', { dueAt })
    }

    return toIso(parsed)
  }

  private stripRuntime(task: TaskWithRuntime): Task {
    const { runningSince: _runningSince, ...publicTask } = task
    return publicTask
  }
}
