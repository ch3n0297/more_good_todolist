import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

import type { Priority, Task, TaskStatus } from '@todo/shared'

import type { TaskRepository } from '@/domain/task-model'

type TaskWithRuntime = Task & { runningSince: string | null }

type TaskRow = {
  id: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  created_at: string
  started_at: string | null
  completed_at: string | null
  due_at: string | null
  elapsed_seconds: number
  updated_at: string
  running_since: string | null
}

function mapRow(row: TaskRow): TaskWithRuntime {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    dueAt: row.due_at,
    elapsedSeconds: row.elapsed_seconds,
    updatedAt: row.updated_at,
    runningSince: row.running_since,
  }
}

function toPublicTask(task: TaskWithRuntime): Task {
  const { runningSince: _runningSince, ...publicTask } = task
  return publicTask
}

export class SqliteTaskRepository implements TaskRepository {
  private readonly db: Database.Database

  constructor(dbPath = 'backend/data/tasks.sqlite') {
    mkdirSync(dirname(dbPath), { recursive: true })
    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')
    this.migrate()
  }

  close(): void {
    this.db.close()
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        priority TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT,
        due_at TEXT,
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        running_since TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
      CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at);

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        message TEXT NOT NULL,
        dedupe_key TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        read_at TEXT,
        FOREIGN KEY(task_id) REFERENCES tasks(id)
      );

      CREATE TABLE IF NOT EXISTS job_runs (
        id TEXT PRIMARY KEY,
        job_name TEXT NOT NULL,
        status TEXT NOT NULL,
        scheduled_at TEXT NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        attempt_count INTEGER NOT NULL DEFAULT 1,
        error_message TEXT
      );

      CREATE TABLE IF NOT EXISTS job_retry_events (
        id TEXT PRIMARY KEY,
        job_run_id TEXT NOT NULL,
        attempt INTEGER NOT NULL,
        status TEXT NOT NULL,
        error_message TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY(job_run_id) REFERENCES job_runs(id)
      );

      CREATE INDEX IF NOT EXISTS idx_notifications_task_id ON notifications(task_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at);
      CREATE INDEX IF NOT EXISTS idx_notifications_kind ON notifications(kind);
      CREATE INDEX IF NOT EXISTS idx_job_runs_job_name_scheduled_at ON job_runs(job_name, scheduled_at);
      CREATE INDEX IF NOT EXISTS idx_job_runs_status ON job_runs(status);
      CREATE INDEX IF NOT EXISTS idx_job_runs_started_at_desc ON job_runs(started_at DESC);
      CREATE INDEX IF NOT EXISTS idx_job_retry_events_job_run_attempt ON job_retry_events(job_run_id, attempt);
    `)

    this.addColumnIfMissing('tasks', 'due_at', 'TEXT')
    this.db.exec(
      'CREATE INDEX IF NOT EXISTS idx_tasks_due_at_status ON tasks(status, due_at);'
    )
  }

  private addColumnIfMissing(
    tableName: string,
    columnName: string,
    columnDefinition: string
  ): void {
    const columns = this.db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{
      name: string
    }>

    if (columns.some((column) => column.name === columnName)) {
      return
    }

    this.db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`)
  }

  private selectById(id: string): TaskWithRuntime | null {
    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?')
    const row = stmt.get(id) as TaskRow | undefined
    if (!row) {
      return null
    }
    return mapRow(row)
  }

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
    const stmt = this.db.prepare(`
      INSERT INTO tasks (
        id, title, description, priority, status,
        created_at, started_at, completed_at, due_at, elapsed_seconds, updated_at, running_since
      ) VALUES (
        @id, @title, @description, @priority, @status,
        @createdAt, @startedAt, @completedAt, @dueAt, @elapsedSeconds, @updatedAt, @runningSince
      )
    `)

    stmt.run(input)
    const inserted = this.selectById(input.id)
    if (!inserted) {
      throw new Error('Insert failed')
    }

    return toPublicTask(inserted)
  }

  findById(id: string): (Task & { runningSince?: string | null }) | null {
    return this.selectById(id)
  }

  save(task: Task & { runningSince?: string | null }): Task {
    const stmt = this.db.prepare(`
      UPDATE tasks
      SET
        title = @title,
        description = @description,
        priority = @priority,
        status = @status,
        created_at = @createdAt,
        started_at = @startedAt,
        completed_at = @completedAt,
        due_at = @dueAt,
        elapsed_seconds = @elapsedSeconds,
        updated_at = @updatedAt,
        running_since = @runningSince
      WHERE id = @id
    `)

    stmt.run({
      ...task,
      dueAt: task.dueAt ?? null,
      runningSince: task.runningSince ?? null,
    })

    const updated = this.selectById(task.id)
    if (!updated) {
      throw new Error('Update failed')
    }

    return toPublicTask(updated)
  }

  list(): Array<Task & { runningSince?: string | null }> {
    const stmt = this.db.prepare('SELECT * FROM tasks')
    const rows = stmt.all() as TaskRow[]
    return rows.map(mapRow)
  }
}
