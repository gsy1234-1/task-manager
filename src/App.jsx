import { useEffect, useMemo, useState } from 'react'
import { fetchTasks, addTask, toggleTask, deleteTask } from './api.js'

const PRIORITIES = ['高', '中', '低']
const FILTERS = ['全部', '高', '中', '低']

export default function App() {
  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('中')
  const [filter, setFilter] = useState('全部')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // 拉取列表：筛选条件变化时重新请求，交给数据库过滤
  async function load(currentFilter = filter) {
    try {
      setLoading(true)
      setError('')
      const data = await fetchTasks(currentFilter)
      setTasks(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(filter)
  }, [filter])

  async function handleSubmit(e) {
    e.preventDefault()
    const value = title.trim()
    if (!value) {
      setError('请先写点什么再添加')
      return
    }
    try {
      setSubmitting(true)
      setError('')
      await addTask(value, priority)
      setTitle('')
      setPriority('中')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggle(task) {
    try {
      setError('')
      const updated = await toggleTask(task.id, !task.completed)
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      // 当前在按优先级筛选时，状态变化不影响所属分类，无需重拉
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(task) {
    try {
      setError('')
      await deleteTask(task.id)
      setTasks((prev) => prev.filter((t) => t.id !== task.id))
    } catch (err) {
      setError(err.message)
    }
  }

  const stats = useMemo(() => {
    const total = tasks.length
    const done = tasks.filter((t) => t.completed).length
    const highLeft = tasks.filter((t) => !t.completed && t.priority === '高').length
    return { total, done, highLeft }
  }, [tasks])

  return (
    <div className="page">
      <div className="card">
        <header className="head">
          <div>
            <h1>智能任务管理系统</h1>
            <p className="sub">记录、排序、完成 —— 数据存在 Supabase 云端</p>
          </div>
          <div className="stats">
            <span>共 {stats.total} 条</span>
            <span>已完成 {stats.done} 条</span>
            <span>高优先级待办 {stats.highLeft} 条</span>
          </div>
        </header>

        <form className="form" onSubmit={handleSubmit}>
          <input
            className="input"
            type="text"
            maxLength={100}
            placeholder="写一件要做的事，例如：复习数据库第三章"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}优先级
              </option>
            ))}
          </select>
          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? '添加中…' : '添加'}
          </button>
        </form>

        <nav className="filters">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={filter === f ? 'chip chip-active' : 'chip'}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </nav>

        {error && <div className="alert">{error}</div>}

        <ul className="list">
          {loading && <li className="empty">加载中…</li>}
          {!loading && tasks.length === 0 && (
            <li className="empty">还没有任务，先在上面添加一条吧</li>
          )}
          {!loading &&
            tasks.map((task) => (
              <li key={task.id} className={task.completed ? 'item done' : 'item'}>
                <button
                  className={task.completed ? 'check check-on' : 'check'}
                  onClick={() => handleToggle(task)}
                  title={task.completed ? '标记为未完成' : '标记为已完成'}
                  aria-label="切换完成状态"
                >
                  {task.completed ? '✓' : ''}
                </button>

                <div className="body">
                  <span className="title">{task.title}</span>
                  <div className="meta">
                    <span className={`tag tag-${task.priority === '高' ? 'high' : task.priority === '中' ? 'mid' : 'low'}`}>
                      {task.priority}
                    </span>
                    <span className="state">{task.completed ? '已完成' : '未完成'}</span>
                    <span className="time">{formatTime(task.created_at)}</span>
                  </div>
                </div>

                <button className="btn-del" onClick={() => handleDelete(task)}>
                  删除
                </button>
              </li>
            ))}
        </ul>
      </div>
      <footer className="foot">Node.js + React + Supabase</footer>
    </div>
  )
}

function formatTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}