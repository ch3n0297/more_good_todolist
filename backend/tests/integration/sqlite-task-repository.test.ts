import Database from 'better-sqlite3'
import { mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SqliteTaskRepository } from '@/repository/sqlite'

const tempDir = join(dirname(fileURLToPath(import.meta.url)), '../.tmp')

function createTempDbPath(name: string): string {
  mkdirSync(tempDir, { recursive: true })
  return join(tempDir, `${name}-${Date.now()}.sqlite`)
}

function cleanupDb(dbPath: string): void {
  for (const suffix of ['', '-shm', '-wal']) {
    rmSync(`${dbPath}${suffix}`, { force: true })
  }
}

describe('SqliteTaskRepository integration', () => {
  it('should persist dueAt and create phase-one tables and indexes', () => {
    const dbPath = createTempDbPath('phase-one-schema')
    const repo = new SqliteTaskRepository(dbPath)

    const created = repo.create({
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
      runningSince: null,
    })

    expect(created.dueAt).toBe('2026-03-11T00:00:00.000Z')
    expect('runningSince' in created).toBe(false)

    repo.close()

    const db = new Database(dbPath, { readonly: true })
    const taskColumns = db.prepare(`PRAGMA table_info(tasks)`).all() as Array<{ name: string }>
    expect(taskColumns.some((column) => column.name === 'due_at')).toBe(true)

    const tables = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('notifications', 'job_runs', 'job_retry_events') ORDER BY name`
      )
      .all() as Array<{ name: string }>
    expect(tables.map((table) => table.name)).toEqual([
      'job_retry_events',
      'job_runs',
      'notifications',
    ])

    const indexes = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'index' AND name IN (
          'idx_tasks_due_at_status',
          'idx_notifications_task_id',
          'idx_notifications_read_at',
          'idx_notifications_kind',
          'idx_job_runs_job_name_scheduled_at',
          'idx_job_runs_status',
          'idx_job_runs_started_at_desc',
          'idx_job_retry_events_job_run_attempt'
        ) ORDER BY name`
      )
      .all() as Array<{ name: string }>
    expect(indexes.map((index) => index.name)).toEqual([
      'idx_job_retry_events_job_run_attempt',
      'idx_job_runs_job_name_scheduled_at',
      'idx_job_runs_started_at_desc',
      'idx_job_runs_status',
      'idx_notifications_kind',
      'idx_notifications_read_at',
      'idx_notifications_task_id',
      'idx_tasks_due_at_status',
    ])

    const storedTask = db.prepare(`SELECT due_at FROM tasks WHERE id = ?`).get('task-1') as {
      due_at: string | null
    }
    expect(storedTask.due_at).toBe('2026-03-11T00:00:00.000Z')

    db.close()
    cleanupDb(dbPath)
  })

  it('should migrate an existing tasks table additively and remain idempotent', () => {
    const dbPath = createTempDbPath('legacy-schema')
    const legacyDb = new Database(dbPath)

    legacyDb.exec(`
      CREATE TABLE tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        priority TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT,
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        running_since TEXT
      );

      CREATE INDEX idx_tasks_created_at ON tasks(created_at);
      CREATE INDEX idx_tasks_completed_at ON tasks(completed_at);
    `)
    legacyDb.close()

    const repo = new SqliteTaskRepository(dbPath)
    repo.close()

    const secondRepo = new SqliteTaskRepository(dbPath)
    secondRepo.close()

    const db = new Database(dbPath, { readonly: true })
    const taskColumns = db.prepare(`PRAGMA table_info(tasks)`).all() as Array<{ name: string }>
    expect(taskColumns.some((column) => column.name === 'due_at')).toBe(true)

    const tables = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('notifications', 'job_runs', 'job_retry_events') ORDER BY name`
      )
      .all() as Array<{ name: string }>
    expect(tables).toHaveLength(3)

    db.close()
    cleanupDb(dbPath)
  })
})
