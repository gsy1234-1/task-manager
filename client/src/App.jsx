import { useEffect, useMemo, useState } from 'react';

const PRIORITIES = ['高', '中', '低'];
const FILTERS = ['全部', ...PRIORITIES];

const PRIORITY_STYLE = {
  高: { label: '高', className: 'tag tag-high' },
  中: { label: '中', className: 'tag tag-mid' },
  低: { label: '低', className: 'tag tag-low' },
};

async function api(path, options) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) throw new Error(json.message || '请求失败，请稍后重试');
  return json;
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('中');
  const [filter, setFilter] = useState('全部');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState(null);

  useEffect(() => {
    api('/api/health')
      .then((r) => setMode(r.mode))
      .catch(() => setMode('local'));
  }, []);

  async function loadTasks(nextFilter = filter, silent = false) {
    if (!silent) setLoading(true);
    try {
      const qs = nextFilter && nextFilter !== '全部' ? `?priority=${encodeURIComponent(nextFilter)}` : '';
      const res = await api(`/api/tasks${qs}`);
      setTasks(res.data || []);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleAdd(e) {
    e.preventDefault();
    const value = title.trim();
    if (!value) {
      setError('请先输入任务标题');
      return;
    }
    setSubmitting(true);
    try {
      await api('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: value, priority }),
      });
      setTitle('');
      await loadTasks(filter);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(task) {
    setPendingId(task.id);
    try {
      await api(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !task.completed }),
      });
      await loadTasks(filter, true);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete(task) {
    setPendingId(task.id);
    try {
      await api(`/api/tasks/${task.id}`, { method: 'DELETE' });
      await loadTasks(filter, true);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setPendingId(null);
    }
  }

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const highLeft = tasks.filter((t) => t.priority === '高' && !t.completed).length;
    return { total, done, highLeft, rate: total ? Math.round((done / total) * 100) : 0 };
  }, [tasks]);

  return (
    <div className="page">
      <div className="glow glow-a" />
      <div className="glow glow-b" />

      <main className="shell">
        <header className="head">
          <div>
            <p className="eyebrow">TASK MANAGER</p>
            <h1>智能任务管理</h1>
            <p className="sub">把今天要做的事写下来，按优先级一件件清掉。</p>
          </div>
          <div className={`chip ${mode === 'supabase' ? 'chip-live' : 'chip-local'}`}>
            <span className="dot" />
            {mode === 'supabase' ? 'Supabase 云端数据库' : '本地临时存储'}
          </div>
        </header>

        <section className="stats">
          <div className="stat">
            <span className="stat-num">{stats.total}</span>
            <span className="stat-label">当前任务</span>
          </div>
          <div className="stat">
            <span className="stat-num">{stats.done}</span>
            <span className="stat-label">已完成</span>
          </div>
          <div className="stat">
            <span className="stat-num">{stats.highLeft}</span>
            <span className="stat-label">高优先级待办</span>
          </div>
          <div className="stat">
            <span className="stat-num">{stats.rate}<em>%</em></span>
            <span className="stat-label">完成率</span>
          </div>
        </section>

        <form className="composer" onSubmit={handleAdd}>
          <input
            className="input"
            placeholder="写下一个任务，例如：21:00 前交实训报告"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>优先级：{p}</option>
            ))}
          </select>
          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? '添加中…' : '添加'}
          </button>
        </form>

        <div className="toolbar">
          <div className="filters">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`filter ${filter === f ? 'is-active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <button type="button" className="refresh" onClick={() => loadTasks(filter)}>刷新</button>
        </div>

        {error && (
          <div className="alert">
            <strong>出错了：</strong>{error}
          </div>
        )}

        <section className="list">
          {loading ? (
            <div className="empty">正在加载任务…</div>
          ) : tasks.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">✦</div>
              <p>还没有任务</p>
              <span>{filter === '全部' ? '在上方输入框写下第一件事吧' : `当前没有「${filter}」优先级的任务`}</span>
            </div>
          ) : (
            tasks.map((task) => (
              <article key={task.id} className={`task ${task.completed ? 'is-done' : ''}`}>
                <button
                  type="button"
                  className={`check ${task.completed ? 'checked' : ''}`}
                  onClick={() => handleToggle(task)}
                  disabled={pendingId === task.id}
                  title={task.completed ? '标记为未完成' : '标记为已完成'}
                >
                  {task.completed ? '✓' : ''}
                </button>

                <div className="task-body">
                  <p className="task-title">{task.title}</p>
                  <div className="task-meta">
                    <span className={PRIORITY_STYLE[task.priority]?.className || 'tag'}>
                      {task.priority}优先级
                    </span>
                    <span className="time">{formatTime(task.created_at)}</span>
                    <span className={`state ${task.completed ? 'state-done' : ''}`}>
                      {task.completed ? '已完成' : '进行中'}
                    </span>
                  </div>
                </div>

                <div className="task-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleToggle(task)}
                    disabled={pendingId === task.id}
                  >
                    {task.completed ? '未完成' : '完成'}
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleDelete(task)}
                    disabled={pendingId === task.id}
                  >
                    删除
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        <footer className="foot">
          Node.js + React + Supabase · 数据存于云端，关闭浏览器再打开依然在
        </footer>
      </main>
    </div>
  );
}

function formatTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}