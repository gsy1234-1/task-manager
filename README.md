# 智能任务管理系统（Node.js + React + Supabase）

练习二成品项目：完成度对标《智能任务管理系统-开发部署操作手册》。代码、数据库、仓库、线上站点都已就位。

- 线上地址：<https://task-manager-gsy123.vercel.app>
- 代码仓库：<https://github.com/gsy1234-1/task-manager>
- 数据库：Supabase 项目 `task-manager`（区域 Southeast Asia · Singapore）

![界面预览](docs/preview.png)

## 一、已实现的功能（对应手册第一章）

- 顶部输入框写任务标题 + 优先级下拉（高 / 中 / 低），点「添加」入库
- 任务列表按创建时间倒序（最新在最上面）
- 每条任务显示：标题、优先级标签、创建时间、完成状态
- 每条任务两个按钮：切换完成 / 未完成、删除
- 已完成任务自动加删除线、整体变淡
- 顶部按优先级筛选：全部 / 高 / 中 / 低
- 右上角状态徽标实时显示当前数据源（Supabase 云端数据库 / 本地临时存储）
- 附加：统计面板（任务总数、已完成、高优先级待办、完成率），比手册要求多一项，可作为课后拓展加分点

## 二、目录结构

```
task-manager/
├── client/                 # React 前端（Vite）
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx         # 全部交互逻辑：增删改查、筛选、统计
│       └── styles.css      # 界面样式
├── server.js               # Express 后端 + Supabase 数据层（本地/云端双模式）
├── api/index.js            # Vercel Serverless 入口
├── supabase/
│   ├── schema.sql          # 建表 SQL（对应手册 4.2）
│   └── rls-policies.sql    # RLS 策略（对应手册 4.3，不跑写不进数据）
├── vite.config.js
├── vercel.json             # Vercel 构建与路由配置
├── .env.example            # 环境变量模板
├── .gitignore              # 已排除 .env / node_modules / dist
└── README.md
```

## 三、本地运行（1 分钟看到效果）

```bash
cd task-manager
npm install
npm run build      # 打包前端到 dist/
npm start          # 启动 http://localhost:3000
```

开发时热更新用两个终端：

```bash
npm start          # 终端 1：后端 3000
npm run dev        # 终端 2：前端 5173，自动代理 /api 到 3000
```

**先说清楚两种模式**：没配置 `.env` 时，后端自动退化为本地 JSON 存储（`data/tasks.json`），也就是手册第三章「先用临时数据库跑起来」的状态，界面右上角会显示「本地临时存储」。配置 Supabase 后自动切换到云端，提示变成「Supabase 云端数据库」，**代码一行都不用改**。

## 四、接上你自己的 Supabase（对应手册四、五章）

> 这一步已经做完了（建表 SQL + 4 条 RLS 策略都已在线上库执行通过，`.env` 也已配好）。下面是完整操作留档，换项目或重做时照着走即可。

1. 登录 <https://supabase.com> → New Project
   - Name：`task-manager`
   - Database Password：自设强密码并记下来
   - Region：Southeast Asia (Singapore)（国内最快）
   - 等 1～2 分钟状态变 Active
2. 左侧 **SQL Editor** → New query → 粘贴 `supabase/schema.sql` 全部内容 → Run，看到 `Success. No rows returned`
3. 再新建一个 query → 粘贴 `supabase/rls-policies.sql` → Run（**这步不做，添加任务一定报 row-level security 错误**）
4. 左侧齿轮（Project Settings）→ **API Keys**，复制两项：
   - Project URL，形如 `https://xxxxxxxx.supabase.co`
   - Publishable key，形如 `sb_publishable_xxxxxxxx`（**不要**复制 `sb_secret_` 开头的那把）
5. 在项目根目录把 `.env.example` 复制成 `.env`，填进上面两个值：

```bash
cp .env.example .env
```

```ini
SUPABASE_URL=https://你的项目ID.supabase.co
SUPABASE_ANON_KEY=sb_publishable_你的key
PORT=3000
```

6. 重启 `npm start`，右上角徽标变成「Supabase 云端数据库」即接通。加几条任务 → 去 Supabase 的 Table Editor 看 `tasks` 表，能看到数据就说明全链路通了；关掉浏览器再打开，数据还在。

## 五、推到 GitHub（对应手册第六章）

> 已完成：仓库 <https://github.com/gsy1234-1/task-manager>（Public），`main` 分支最新提交包含全部代码，仓库内不含 `.env`。

先在 GitHub 建仓库：右上角 + → New repository → 名称 `task-manager` → Public → **不要**勾 Add a README file → Create。

然后把 PAT 当密码用（GitHub 已不支持账号密码推送）：

```bash
cd task-manager
git init
git add .
git commit -m "init: 智能任务管理系统"
git remote add origin https://github.com/你的用户名/task-manager.git
git branch -M main
git push -u origin main
```

推送时用户名填 GitHub 用户名，密码粘贴 **Personal Access Token**（GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token，勾选 `repo` 权限，有效期选 30 天）。token 只显示一次，记得先存好。

推完去仓库页面确认一遍：**`.env` 不在文件列表里**（`.gitignore` 已经写好，但自己也要眼看确认）。

## 六、部署到 Vercel（对应手册第七章）

> 已完成：项目 `task-manager` 部署在 Vercel（Hobby），生产环境变量 `SUPABASE_URL`、`SUPABASE_ANON_KEY` 已配好，站点 <https://task-manager-gsy123.vercel.app>，状态 Ready。
> 未完成的部分只剩 7.4 绑定自定义域名——需要在域名服务商后台加 DNS 记录，见文末「部署档案」。

1. <https://vercel.com> 用 GitHub 账号登录 → Add New → Project
2. 找到 `task-manager` 仓库 → Import（Vercel 会自动读取 `vercel.json`，构建命令 `npm run build`、输出目录 `dist` 都不用改）
3. 在 **Environment Variables** 里逐条添加，变量名一个字都不能改：

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | `https://你的项目ID.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_你的key` |

4. 点 Deploy，等 1～3 分钟，拿到 `https://task-manager-xxx.vercel.app`
5. 打开网址再加一条任务，回 Supabase Table Editor 能看到这条新数据 = 部署成功
6. 绑定自己的域名：Project → Settings → Domains → Add，填 `姓名拼音+序号.rangzijigenghao.online`，然后按 Vercel 给的提示，去域名服务商加两条记录：一条 **CNAME** 指向 `cname.vercel-dns.com`，一条 **TXT** 用于域名验证（值以 Vercel 页面显示的为准，复制粘贴别手打）

## 七、常见报错不用慌（后端已经做了中文翻译）

| 页面提示 | 原因与处理 |
| --- | --- |
| 写入被行级安全策略(RLS)拦截 | 回 Supabase 跑 `supabase/rls-policies.sql` |
| 找不到 tasks 表 | 回 Supabase 跑 `supabase/schema.sql` |
| Supabase 密钥无效 | `SUPABASE_ANON_KEY` 填错，确认是 `sb_publishable_` 开头 |
| 连不上 Supabase | `SUPABASE_URL` 写错，确认是 `https://项目ID.supabase.co` |
| 部署后页面空白 / 接口 500 | Vercel 环境变量没配全或名字拼错，改完必须 Redeploy |

## 八、交给老师前的自检清单

- [x] 能添加、完成、删除、筛选任务（本地已实测通过）
- [x] 数据写入 Supabase 的 `tasks` 表
- [x] GitHub 仓库有完整代码，且没有 `.env`
- [x] Vercel 网址能正常打开
- [x] 在 Vercel 网址加任务，Supabase 里能看到
- [x] 关闭浏览器重开，数据还在

## 九、课后拓展（已预留空间）

- 加「截止日期」字段：`tasks` 表加 `due_date date`，列表里比较 `new Date()` 标红逾期
- 标题模糊搜索：后端 `GET /api/tasks?q=xxx`，用 Supabase 的 `.ilike('title', '%xxx%')`
- 统计面板已经做了（总数 / 已完成 / 高优先级剩余 / 完成率）
- 登录隔离：接 Supabase Auth，把 RLS 策略改成 `auth.uid() = user_id`