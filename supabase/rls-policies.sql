-- ============================================================
-- 智能任务管理系统 - RLS 访问策略（关键！不做这步写不进数据）
-- 用法：Supabase 控制台 → SQL Editor → New query → 粘贴 → Run
-- 报 "policy already exists" 不影响，说明之前建过了
-- ============================================================

alter table tasks enable row level security;

create policy "Allow anon read"   on tasks for select using (true);
create policy "Allow anon insert" on tasks for insert with check (true);
create policy "Allow anon update" on tasks for update using (true) with check (true);
create policy "Allow anon delete" on tasks for delete using (true);

-- ⚠️ 安全提示：以上策略是"任何人都能读写"，适合课堂演示。
-- 正式项目应改为"登录用户只能操作自己的数据"（配合 Supabase Auth）。