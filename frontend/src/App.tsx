import type { ClassifyBy, GroupedTasks, GroupUnit, Task } from '@todo/shared'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { createTask, fetchGroupedTasks, taskAction } from '@/lib/api'

function formatLocal(iso: string | null): string {
  if (!iso) {
    return '-'
  }
  return new Date(iso).toLocaleString()
}

function TaskCard({
  task,
  now,
  onAction,
}: {
  task: Task
  now: number
  onAction: (id: string, action: 'start' | 'pause' | 'resume' | 'complete' | 'reopen') => void
}) {
  const runningElapsed = useMemo(() => {
    if (task.status !== 'in_progress') {
      return task.elapsedSeconds
    }
    const base = new Date(task.updatedAt).getTime()
    const diff = Math.max(0, Math.floor((now - base) / 1000))
    return task.elapsedSeconds + diff
  }, [now, task])

  return (
    <article className="task-card" data-testid={`task-${task.id}`}>
      <header className="task-header">
        <h3>{task.title}</h3>
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
      </header>

      <p className="task-description">{task.description}</p>

      <dl className="task-meta">
        <div>
          <dt>狀態</dt>
          <dd data-testid={`status-${task.id}`}>{task.status}</dd>
        </div>
        <div>
          <dt>建立時間</dt>
          <dd>{formatLocal(task.createdAt)}</dd>
        </div>
        <div>
          <dt>完成時間</dt>
          <dd>{formatLocal(task.completedAt)}</dd>
        </div>
        <div>
          <dt>累積秒數</dt>
          <dd data-testid={`elapsed-${task.id}`}>{runningElapsed}</dd>
        </div>
      </dl>

      <div className="task-actions">
        {task.status === 'todo' && (
          <button onClick={() => onAction(task.id, 'start')}>開始</button>
        )}
        {task.status === 'in_progress' && (
          <>
            <button onClick={() => onAction(task.id, 'pause')}>暫停</button>
            <button onClick={() => onAction(task.id, 'complete')}>完成</button>
          </>
        )}
        {task.status === 'paused' && (
          <button onClick={() => onAction(task.id, 'resume')}>續作</button>
        )}
        {task.status === 'completed' && (
          <button onClick={() => onAction(task.id, 'reopen')}>重開</button>
        )}
      </div>
    </article>
  )
}

export function App() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')

  const [classifyBy, setClassifyBy] = useState<ClassifyBy>('createdAt')
  const [groupUnit, setGroupUnit] = useState<GroupUnit>('day')
  const [grouped, setGrouped] = useState<GroupedTasks | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchGroupedTasks({ classifyBy, groupUnit })
      setGrouped(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入失敗')
    } finally {
      setLoading(false)
    }
  }, [classifyBy, groupUnit])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const onCreate = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      setError(null)
      try {
        await createTask({ title, description, priority })
        setTitle('')
        setDescription('')
        await load()
      } catch (err) {
        setError(err instanceof Error ? err.message : '建立失敗')
      }
    },
    [description, load, priority, title]
  )

  const onAction = useCallback(
    async (
      id: string,
      action: 'start' | 'pause' | 'resume' | 'complete' | 'reopen'
    ) => {
      setError(null)
      try {
        await taskAction(id, action)
        await load()
      } catch (err) {
        setError(err instanceof Error ? err.message : '操作失敗')
      }
    },
    [load]
  )

  return (
    <main className="app-shell">
      <h1>Todo List</h1>

      <section className="panel">
        <h2>建立任務</h2>
        <form onSubmit={onCreate} className="composer" data-testid="create-form">
          <label>
            標題
            <input
              data-testid="input-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>
          <label>
            描述
            <textarea
              data-testid="input-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
            />
          </label>
          <label>
            優先級
            <select
              data-testid="select-priority"
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as 'low' | 'medium' | 'high')
              }
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>
          <button type="submit" data-testid="create-submit">
            建立
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>分類設定</h2>
        <div className="filters">
          <label>
            分類欄位
            <select
              data-testid="select-classifyBy"
              value={classifyBy}
              onChange={(event) => setClassifyBy(event.target.value as ClassifyBy)}
            >
              <option value="createdAt">createdAt</option>
              <option value="completedAt">completedAt</option>
            </select>
          </label>

          <label>
            粒度
            <select
              data-testid="select-groupUnit"
              value={groupUnit}
              onChange={(event) => setGroupUnit(event.target.value as GroupUnit)}
            >
              <option value="day">day</option>
              <option value="month">month</option>
            </select>
          </label>

          <button onClick={() => void load()} disabled={loading}>
            重新整理
          </button>
        </div>
      </section>

      {error && (
        <section className="panel error" data-testid="error-message">
          {error}
        </section>
      )}

      <section className="panel">
        <h2>任務群組</h2>
        {loading && <p>載入中...</p>}
        {!loading && grouped?.groups.length === 0 && <p>目前沒有任務</p>}
        {!loading &&
          grouped?.groups.map((group) => (
            <section className="group" key={group.groupKey} data-testid={`group-${group.groupKey}`}>
              <h3>{group.groupKey}</h3>
              <div className="group-grid">
                {group.items.map((task) => (
                  <TaskCard key={task.id} task={task} now={now} onAction={onAction} />
                ))}
              </div>
            </section>
          ))}
      </section>
    </main>
  )
}

