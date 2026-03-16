import { beforeEach, describe, expect, it } from 'vitest'

import { InMemoryTaskRepository } from '@/repository/in-memory'

import { SystemClock } from '@/lib/clock'
import { setTaskServiceForTest } from '@/lib/container'
import { TaskService } from '@/lib/task-service'

import { GET as listTasks, POST as createTask } from '@/app/api/tasks/route'
import { POST as startTask } from '@/app/api/tasks/[id]/start/route'
import { POST as pauseTask } from '@/app/api/tasks/[id]/pause/route'
import { POST as resumeTask } from '@/app/api/tasks/[id]/resume/route'
import { POST as completeTask } from '@/app/api/tasks/[id]/complete/route'
import { POST as reopenTask } from '@/app/api/tasks/[id]/reopen/route'

function withId(id: string): { params: Promise<{ id: string }> } {
  return {
    params: Promise.resolve({ id }),
  }
}

describe('Task routes integration', () => {
  beforeEach(() => {
    const repo = new InMemoryTaskRepository()
    const service = new TaskService(repo, new SystemClock())
    setTaskServiceForTest(service)
  })

  it('should create and list tasks', async () => {
    const req = new Request('http://localhost/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Task 1',
        description: 'desc',
        priority: 'high',
      }),
      headers: { 'content-type': 'application/json' },
    })

    const createdRes = await createTask(req)
    expect(createdRes.status).toBe(201)
    const created = (await createdRes.json()) as { id: string }

    const listReq = new Request('http://localhost/api/tasks', {
      method: 'GET',
    })
    const listRes = await listTasks(listReq)
    expect(listRes.status).toBe(200)
    const tasks = (await listRes.json()) as Array<{ id: string }>
    expect(tasks[0]?.id).toBe(created.id)
  })

  it('should round-trip dueAt through create and list routes', async () => {
    const req = new Request('http://localhost/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Task with due date',
        description: 'desc',
        priority: 'high',
        dueAt: '2026-03-10T08:00:00+08:00',
      }),
      headers: { 'content-type': 'application/json' },
    })

    const createdRes = await createTask(req)
    expect(createdRes.status).toBe(201)
    const created = (await createdRes.json()) as { id: string; dueAt: string | null }
    expect(created.dueAt).toBe('2026-03-10T00:00:00.000Z')

    const listReq = new Request('http://localhost/api/tasks', {
      method: 'GET',
    })
    const listRes = await listTasks(listReq)
    expect(listRes.status).toBe(200)
    const tasks = (await listRes.json()) as Array<{ id: string; dueAt: string | null }>
    expect(tasks[0]?.id).toBe(created.id)
    expect(tasks[0]?.dueAt).toBe('2026-03-10T00:00:00.000Z')
  })

  it('should execute transition routes', async () => {
    const req = new Request('http://localhost/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Task 2',
        description: 'desc',
        priority: 'medium',
      }),
      headers: { 'content-type': 'application/json' },
    })
    const createdRes = await createTask(req)
    const created = (await createdRes.json()) as { id: string }

    expect((await startTask(new Request('http://localhost'), withId(created.id))).status).toBe(200)
    expect((await pauseTask(new Request('http://localhost'), withId(created.id))).status).toBe(200)
    expect((await resumeTask(new Request('http://localhost'), withId(created.id))).status).toBe(200)
    expect((await completeTask(new Request('http://localhost'), withId(created.id))).status).toBe(200)
    expect((await reopenTask(new Request('http://localhost'), withId(created.id))).status).toBe(200)
  })

  it('should return 400 on invalid create payload', async () => {
    const req = new Request('http://localhost/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: '',
      }),
      headers: { 'content-type': 'application/json' },
    })

    const res = await createTask(req)
    expect(res.status).toBe(400)
    const body = (await res.json()) as { code: string }
    expect(body.code).toBe('invalid_request')
  })

  it('should return 400 on invalid dueAt payload', async () => {
    const req = new Request('http://localhost/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Task 3',
        description: 'desc',
        priority: 'low',
        dueAt: 'not-a-datetime',
      }),
      headers: { 'content-type': 'application/json' },
    })

    const res = await createTask(req)
    expect(res.status).toBe(400)
    const body = (await res.json()) as { code: string }
    expect(body.code).toBe('invalid_request')
  })
})
