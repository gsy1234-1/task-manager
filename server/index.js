// 本地开发用的服务入口：接口 + 静态页面（构建后）一把跑起来
import 'dotenv/config'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3001

const app = createApp()

// 如果已经执行过 npm run build，就直接用 Node 把前端页面也发出来
const distDir = path.resolve(__dirname, '../dist')
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  const express = (await import('express')).default
  app.use(express.static(distDir))
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
  console.log('已检测到 dist 目录，前端页面由本地服务一并托管')
} else {
  console.log('未检测到 dist 目录，开发阶段请访问 Vite 的 http://localhost:5173')
}

app.listen(PORT, () => {
  console.log(`后端服务已启动：http://localhost:${PORT}`)
})