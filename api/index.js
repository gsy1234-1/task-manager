// Vercel Serverless 入口：重写规则把 /api/* 都交给这个函数
import { createApp } from '../server/app.js'

const app = createApp()

export default function handler(req, res) {
  // 兼容个别情况下被改写成 /api/index 的请求路径
  if (req.url === '/api/index' || req.url.startsWith('/api/index?')) {
    req.url = req.url.replace('/api/index', '/') || '/'
  }
  return app(req, res)
}