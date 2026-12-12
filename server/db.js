import { createClient } from '@supabase/supabase-js'

// 后端统一从这里拿 Supabase 客户端，凭据只从环境变量读取，
// 代码里绝不出现明文 key（这样上传 GitHub 才安全）
const SUPABASE_URL = process.env.SUPABASE_URL || ''
const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || ''

export function hasSupabaseConfig() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY)
}

let client = null

export function getClient() {
  if (!hasSupabaseConfig()) {
    throw new Error(
      '缺少环境变量 SUPABASE_URL / SUPABASE_ANON_KEY，请先复制 .env.example 为 .env 并填入自己的 Supabase 凭据'
    )
  }
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false }
    })
  }
  return client
}

// 查询任务：按创建时间倒序，可选按优先级过滤
export async function listTasks(priority) {
  let query = getClient()
    .from('tasks')
    .select('id, title, priority, completed, created_at')
    .order('created_at', { ascending: false })

  if (priority && priority !== '全部') {
    query = query.eq('priority', priority)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

export async function createTask({ title, priority }) {
  const { data, error } = await getClient()
    .from('tasks')
    .insert({ title, priority })
    .select('id, title, priority, completed, created_at')
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateTaskCompleted(id, completed) {
  const { data, error } = await getClient()
    .from('tasks')
    .update({ completed })
    .eq('id', id)
    .select('id, title, priority, completed, created_at')
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function removeTask(id) {
  const { error } = await getClient().from('tasks').delete().eq('id', id)
  if (error) throw new Error(error.message)
  return true
}