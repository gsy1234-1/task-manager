import express from 'express'
import cors from 'cors'
import {
  listTasks,
  createTask,
  updateTaskCompleted,
  removeTask,
  hasSupabaseConfig
} from './db.js'

const PRIORITIES = ['高', '中', '低']

export function createApp() {
  const app = express()

  app.use(cors())
  app.use(express.json())

  const router = express.Router()

  // 健康检查：顺便告诉前端后端有没有读到 Supabase 配置
  router.get('/health', (req, res) => {
    res.json({ ok: true, supabaseConfigured: hasSupabaseConfig() })
  })

  // 查询列表，支持 ?priority=高 / 中 / 低
  router.get('/tasks', async (req, res) => {
    try {
      const priority = req.query.priority
      if (priority && priority !== '全部' && !PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: '优先级只能是 高 / 中 / 低' })
      }
      const tasks = await listTasks(priority)
      res.json(tasks)
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  // 新增任务
  router.post('/tasks', async (req, res) => {
    try {
      const title = String(req.body?.title ?? '').trim()
      const priority = String(req.body?.priority ?? '中').trim()

      if (!title) return res.status(400).json({ error: '任务标题不能为空' })
      if (title.length > 100) return res.status(400).json({ error: '任务标题不能超过 100 个字符' })
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: '优先级只能是 高 / 中 / 低' })
      }

      const task = await createTask({ title, priority })
      res.status(201).json(task)
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  // 切换完成状态
  router.patch('/tasks/:id', async (req, res) => {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: '任务 id 不合法' })
      }
      const { completed } = req.body ?? {}
      if (typeof completed !== 'boolean') {
        return res.status(400).json({ error: 'completed 必须是布尔值' })
      }
      const task = await updateTaskCompleted(id, completed)
      res.json(task)
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  // 删除任务
  router.delete('/tasks/:id', async (req, res) => {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: '任务 id 不合法' })
      }
      await removeTask(id)
      res.status(204).end()
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  // 同时挂 /api 和根路径，本地开发和 Vercel Serverless 都能直接用
  app.use('/api', router)
  app.use('/', router)

  return app
}