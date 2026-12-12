# 智能任务管理系统（Node.js + React + Supabase）

练习二对应的完整源码工程，已经写好、可以直接跑、可以直接部署到 Vercel。
数据库不是放在本地，而是放在 Supabase 云端 PostgreSQL 里，所以关掉浏览器再打开数据还在。

## 一、能做什么

- 输入框写任务标题，下拉框选优先级（高 / 中 / 低），点「添加」入库
- 任务列表按创建时间倒序显示，最新的在最上面
- 每条任务显示标题、优先级标签、完成状态、创建时间
- 每条任务有「切换完成/未完成」圆形按钮和「删除」按钮
- 已完成任务文字自动加删除线、颜色变淡
- 顶部按优先级筛选：全部 / 高 / 中 / 低（筛选在数据库端完成，不是前端假过滤）
- 右上角实时统计：总条数、已完成数、高优先级待办数

## 二、目录结构

```
task-manager/
├─ src/                 前端（React + Vite）
│  ├─ App.jsx           页面与全部交互逻辑
│  ├─ api.js            统一的接口请求封装
│  ├─ styles.css        界面样式
│  └─ main.jsx          入口
├─ server/              后端（Node.js + Express）
│  ├─ db.js             Supabase 数据访问层（增删改查都在这里）
│  ├─ app.js            REST 接口：/api/tasks 系列
│  └─ index.js          本地启动入口（同时托管构建后的前端）
├─ api/index.js         Vercel Serverless 入口（线上走这个文件）
├─ supabase/schema.sql  建表 SQL + RLS 策略 SQL
├─ vercel.json          Vercel 构建与路由配置
├─ .env.example         环境变量模板
└─ package.json
```

## 三、本地运行（3 步）

前提：装好 Node.js LTS（https://nodejs.org 下载 LTS 版本，一路下一步，装完重开一个终端）。

```bash
# 1. 进目录装依赖
cd task-manager
npm install

# 2. 配环境变量：复制一份 .env，填自己的 Supabase 凭据
copy .env.example .env      # macOS/Linux 用 cp
# 打开 .env，把 SUPABASE_URL 和 SUPABASE_ANON_KEY 换成自己的

# 3. 起开发环境（后端 3001 + 前端 5173 一起跑）
npm run dev
```

浏览器打开 http://localhost:5173 即可。

只想本地跑一个生产版本看效果：`npm run build && npm start`，然后访问 http://localhost:3001。

## 四、Supabase 配置

1. 登录 https://supabase.com → New Project
   - Name：task-manager
   - Database Password：设一个强密码并记下来（走接口方式其实用不到）
   - Region：Southeast Asia (Singapore)，国内访问最快
   - 等 1～2 分钟状态变 Active
2. 左侧 SQL Editor → New query，把 `supabase/schema.sql` 里的内容整段粘进去 → Run
   看到 `Success. No rows returned` 就成功了。
3. **再跑一遍 RLS 策略那段 SQL**（同一个文件后半部分）。不做这步，写数据会报
   `new row violates row-level security policy`。这是最容易踩的坑。
4. 左侧齿轮 Project Settings → API Keys，复制两个值：
   - Project URL：`https://xxxx.supabase.co`
   - Publishable key：`sb_publishable_xxxx`
   只认 `sb_publishable_` 开头的；`sb_secret_` 开头的保密密钥绝对不要用、不要提交到 GitHub。

## 五、上传 GitHub

先在 GitHub 建一个空仓库（Public，不要勾 Add a README file），然后在项目目录执行：

```bash
git init
git add .
git commit -m "init: 智能任务管理系统"
git remote add origin https://github.com/你的用户名/task-manager.git
git branch -M main
git push -u origin main
```

push 时如果要求登录：GitHub 2021 年后不接受账号密码，需要
- 账号设置 → Developer settings → Personal access tokens → Tokens (classic) → Generate new token
- 勾选 `repo` 权限，把生成的 token 当作密码用；或
- 直接在弹窗里用浏览器授权登录

`.env` 已经在 `.gitignore` 里，不会上传；推完去仓库页面确认一眼，看不到 .env 就对了。

## 六、部署到 Vercel

1. 登录 https://vercel.com → Add New → Project → 选中 task-manager 仓库 → Import
2. Framework 会自动识别为 Vite，构建命令 `npm run build`，输出目录 `dist`，不用改
3. 展开 Environment Variables，**在点 Deploy 之前**加两条：

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | https://你的项目ID.supabase.co |
   | `SUPABASE_ANON_KEY` | sb_publishable_你的key |

   变量名必须一字不差，代码里就是按这两个名字读的；即使 Supabase 官方把它叫 Publishable key，变量名也不要改。
4. 点 Deploy，等 1～3 分钟，拿到 `https://task-manager-xxx.vercel.app`
5. 打开网址加一条任务，回 Supabase 的 Table Editor 能看到这条数据 → 全链路通了

## 七、绑定自己的域名（7.4 节）

Vercel 项目 → Settings → Domains → Add，填入
`姓名拼音+序号.rangzijigenghao.online`（例如 `zhangsan01.rangzijigenghao.online`），
按提示去域名商后台加两条解析记录：

- `CNAME` 记录：主机记录填 `zhangsan01`，记录值填 `cname.vercel-dns.com`
- `TXT` 记录：用于域名归属验证，值以 Vercel 页面显示的 `_vercel` 那条为准，复制粘贴即可

DNS 生效一般 10 分钟内，Vercel 的 Domains 页面变成 Valid Configuration 就说明生效了。

## 八、验证清单

- [ ] 本地 / 预览页能添加、切换完成、删除、筛选
- [ ] Supabase Table Editor 里能看到 tasks 表和刚加的数据
- [ ] GitHub 仓库里有完整代码
- [ ] GitHub 仓库里**没有** `.env`
- [ ] Vercel 域名能正常打开
- [ ] 在 Vercel 网址加一条任务，Supabase 里能看到
- [ ] 关掉浏览器再打开，数据还在

## 九、常见问题

| 现象 | 原因与处理 |
|---|---|
| `new row violates row-level security policy` | RLS 策略没跑全，回到 schema.sql 把 4 条 create policy 重跑 |
| `relation "tasks" does not exist` | 表没建成功，重跑建表 SQL，或去 Table Editor 确认 |
| 接口 500，提示缺少环境变量 | `.env` 没建或变量名写错；Vercel 上则是环境变量没配，改完要 Redeploy |
| 本地预览有数据、Vercel 上没有 | 两边连的不是同一个 Supabase 项目，核对项目 ID |
| 绑定域名一直 Pending | DNS 没生效或 CNAME/TXT 值填错，用 `nslookup 你的域名` 检查 |
| 旧的 eyJ 开头 anon key 快停用 | 换成 `sb_publishable_...`，替换 .env 和 Vercel 环境变量即可，代码不用动 |