import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

import type { Priority, Task, TaskStatus } from '@todo/shared'

import type { TaskRepository } from '@/domain/task-model'

type TaskRow = {
  id: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  created_at: string
  started_at: string | null
  completed_at: string | null
  elapsed_seconds: number
  updated_at: string
  running_since: string | null
}

function mapRow(row: TaskRow): Task & { runningSince: string | null } {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    elapsedSeconds: row.elapsed_seconds,
    updatedAt: row.updated_at,
    runningSince: row.running_since,
  }
}

export class SqliteTaskRepository implements TaskRepository {
  private readonly db: Database.Database

  constructor(dbPath = 'backend/data/tasks.sqlite') {
    mkdirSync(dirname(dbPath), { recursive: true })
    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.migrate()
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
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        running_since TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
      CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at);
    `)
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
    elapsedSeconds: number
    updatedAt: string
    runningSince: string | null
  }): Task {
    const stmt = this.db.prepare(`
      INSERT INTO tasks (
        id, title, description, priority, status,
        created_at, started_at, completed_at, elapsed_seconds, updated_at, running_since
      ) VALUES (
        @id, @title, @description, @priority, @status,
        @createdAt, @startedAt, @completedAt, @elapsedSeconds, @updatedAt, @runningSince
      )
    `)

    stmt.run(input)
    const inserted = this.findById(input.id)
    if (!inserted) {
      throw new Error('Insert failed')
    }

    return inserted
  }

  findById(id: string): (Task & { runningSince?: string | null }) | null {
    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?')
    const row = stmt.get(id) as TaskRow | undefined
    if (!row) {
      return null
    }
    return mapRow(row)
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
        elapsed_seconds = @elapsedSeconds,
        updated_at = @updatedAt,
        running_since = @runningSince
      WHERE id = @id
    `)

    stmt.run({
      ...task,
      runningSince: task.runningSince ?? null,
    })

    const updated = this.findById(task.id)
    if (!updated) {
      throw new Error('Update failed')
    }

    return updated
  }

  list(): Array<Task & { runningSince?: string | null }> {
    const stmt = this.db.prepare('SELECT * FROM tasks')
    const rows = stmt.all() as TaskRow[]
    return rows.map(mapRow)
  }
}
