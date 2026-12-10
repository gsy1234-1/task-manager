/**
 * 智能任务管理系统 - 后端服务
 * Node.js + Express + Supabase(PostgreSQL)
 *
 * 两种模式：
 * 1) Supabase 模式：配置了 SUPABASE_URL / SUPABASE_ANON_KEY 时，数据存到云端数据库
 * 2) 本地模式：没配置时自动退化为本地 JSON 文件存储（便于先跑起来看效果）
 */
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();

const useSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL.startsWith('http'));
const supabase = useSupabase ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

/* ---------------- 本地兜底存储（仅当没有配置 Supabase 时使用） ---------------- */
const LOCAL_DB = path.join(__dirname, 'data', 'tasks.json');

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(LOCAL_DB, 'utf8'));
  } catch {
    return [];
  }
}

function writeLocal(list) {
  fs.mkdirSync(path.dirname(LOCAL_DB), { recursive: true });
  fs.writeFileSync(LOCAL_DB, JSON.stringify(list, null, 2));
}

/* ---------------- 数据层：统一四个动作 ---------------- */
const PRIORITIES = ['高', '中', '低'];

async function listTasks(priority) {
  if (useSupabase) {
    let q = supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (priority && priority !== '全部') q = q.eq('priority', priority);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  }
  let list = readLocal().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (priority && priority !== '全部') list = list.filter((t) => t.priority === priority);
  return list;
}

async function addTask(title, priority) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ title, priority })
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const list = readLocal();
  const task = {
    id: list.length ? Math.max(...list.map((t) => Number(t.id))) + 1 : 1,
    title,
    priority,
    completed: false,
    created_at: new Date().toISOString(),
  };
  list.push(task);
  writeLocal(list);
  return task;
}

async function toggleTask(id, completed) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('tasks')
      .update({ completed })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const list = readLocal();
  const task = list.find((t) => String(t.id) === String(id));
  if (!task) return null;
  task.completed = completed;
  writeLocal(list);
  return task;
}

async function removeTask(id) {
  if (useSupabase) {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw error;
    return true;
  }
  const list = readLocal();
  const next = list.filter((t) => String(t.id) !== String(id));
  writeLocal(next);
  return next.length !== list.length;
}

/* ---------------- Express ---------------- */
const app = express();
app.use(express.json());

// 运行状态：前端据此显示「云端数据库 / 本地临时存储」
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    mode: useSupabase ? 'supabase' : 'local',
    supabaseHost: useSupabase ? SUPABASE_URL.replace(/^https?:\/\//, '') : null,
  });
});

app.get('/api/tasks', async (req, res) => {
  try {
    const data = await listTasks(req.query.priority);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, message: readableError(err) });
  }
});

app.post('/api/tasks', async (req, res) => {
  const title = String(req.body?.title ?? '').trim();
  const priority = String(req.body?.priority ?? '中');
  if (!title) return res.status(400).json({ ok: false, message: '任务标题不能为空' });
  if (title.length > 120) return res.status(400).json({ ok: false, message: '任务标题不能超过 120 个字' });
  if (!PRIORITIES.includes(priority)) return res.status(400).json({ ok: false, message: '优先级只能是 高/中/低' });
  try {
    const data = await addTask(title, priority);
    res.status(201).json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, message: readableError(err) });
  }
});

app.patch('/api/tasks/:id', async (req, res) => {
  const completed = Boolean(req.body?.completed);
  try {
    const data = await toggleTask(req.params.id, completed);
    if (!data) return res.status(404).json({ ok: false, message: '任务不存在' });
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, message: readableError(err) });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const done = await removeTask(req.params.id);
    res.json({ ok: done });
  } catch (err) {
    res.status(500).json({ ok: false, message: readableError(err) });
  }
});

/** 把常见的 Supabase 报错翻译成人话，方便排查 */
function readableError(err) {
  const msg = err?.message || String(err);
  if (msg.includes('row-level security')) {
    return '写入被行级安全策略(RLS)拦截：请到 Supabase SQL Editor 执行 supabase/rls-policies.sql';
  }
  if (msg.includes('does not exist') || msg.includes('schema cache')) {
    return '找不到 tasks 表：请到 Supabase SQL Editor 执行 supabase/schema.sql';
  }
  if (msg.toLowerCase().includes('invalid api key') || msg.toLowerCase().includes('jwt')) {
    return 'Supabase 密钥无效：请检查 SUPABASE_ANON_KEY 是否为 sb_publishable_ 开头的 key';
  }
  if (msg.toLowerCase().includes('fetch failed') || msg.includes('ENOTFOUND')) {
    return '连不上 Supabase：请检查 SUPABASE_URL 是否写对（https://项目ID.supabase.co）';
  }
  return msg;
}

// 静态资源：优先 dist（vite build 产物），开发期由 vite dev server 提供
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
} else {
  app.get('/', (req, res) =>
    res
      .status(200)
      .send('<h3>后端已启动，但还没有前端构建产物。</h3><p>请先执行 <code>npm run build</code>，然后访问 http://localhost:3000 </p>')
  );
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n  智能任务管理系统已启动：http://localhost:${PORT}`);
    console.log(`  数据存储模式：${useSupabase ? 'Supabase 云端数据库' : '本地 JSON 临时存储（未配置 SUPABASE_URL）'}\n`);
  });
}

export default app;