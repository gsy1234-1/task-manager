const BASE = '/api'

async function request(url, options = {}) {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })

  if (res.status === 204) return null

  const text = await res.text()
  const data = text ? JSON.parse(text) : null

  if (!res.ok) {
    throw new Error(data?.error || `请求失败（${res.status}）`)
  }
  return data
}

export const fetchTasks = (priority) =>
  request(`/tasks${priority && priority !== '全部' ? `?priority=${encodeURIComponent(priority)}` : ''}`)

export const addTask = (title, priority) =>
  request('/tasks', { method: 'POST', body: JSON.stringify({ title, priority }) })

export const toggleTask = (id, completed) =>
  request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ completed }) })

export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' })