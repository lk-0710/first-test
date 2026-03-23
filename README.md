# Relilearn

嵌入式 C 教学辅助：FastAPI 后端 + React（Vite）前端 + PostgreSQL（Neon 或本地）。

## 组员本地运行（简要）

1. **配置环境变量**  
   将 `server/.env.example` **复制**为 `server/.env`，按文件内说明填写 `DATABASE_URL`、`JWT_SECRET` 等。  
   （维护者若单独发你一份 `.env`，直接放进 `server/` 目录即可。）

2. **初始化数据库表**（新库或换库时执行一次）

   ```bash
   cd server
   npm install
   npm run db:schema
   ```

3. **启动后端**（终端一）

   ```bash
   cd fastapi_app
   python -m venv .venv
   .venv\Scripts\pip install -r requirements.txt
   .venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

4. **启动前端**（终端二）

   ```bash
   cd web
   npm install
   npm run dev
   ```

浏览器打开终端里提示的地址（一般为 `http://127.0.0.1:5173`）。

更细的说明见 `fastapi_app/RUN.txt`；部署见 `DEPLOY.md`。

## 目录说明

| 目录 | 说明 |
|------|------|
| `web/` | React 前端 |
| `fastapi_app/` | FastAPI API |
| `server/` | `schema.sql`、迁移与 `npm run db:*` 脚本 |
| `*.html` | 旧版静态页（可选） |

## 上传到 GitHub（务必用 Git，不要靠网页拖文件夹）

`web/` **可以**进仓库；被忽略的只有 **`web/node_modules/`** 和 **`web/dist/`**（体积大，别人自己会 `npm install` / `npm run build`）。

在项目**根目录**（与 `web` 文件夹同级）打开终端，执行：

```bash
git add web/
git status
```

应能看到 `web/package.json`、`web/src/...` 等被加入；**不应**出现成片的 `web/node_modules/...`。

再与其他目录一起提交并推送：

```bash
git add .
git commit -m "Add web frontend and project files"
git push
```

### 「web 传不上去」常见原因

1. **只在 GitHub 网页上点 Upload**  
   网页一次最多 100 个文件，且不适合传整个工程。请用 **GitHub Desktop** 或上面的 **命令行**。

2. **没有执行 `git add web`**  
   新文件夹默认是「未跟踪」，必须 `git add web` 后才会进下一次提交。

3. **误把整个 `node_modules` 一起提交**  
   若曾强制添加过，推送会超大或失败。删掉跟踪记录：  
   `git rm -r --cached web/node_modules`  
   然后重新提交（根目录 `.gitignore` 已排除 `web/node_modules/`）。

4. **「web 太大传不上去」——多半是带了 `node_modules`**  
   不含依赖的 `web` 源码只有约 **两百 KB**。若你是**压缩包 / 网页上传**整个 `web` 文件夹，请先删掉依赖再打包：

   ```powershell
   Remove-Item -Recurse -Force "web\node_modules" -ErrorAction SilentlyContinue
   Remove-Item -Recurse -Force "web\dist" -ErrorAction SilentlyContinue
   ```

   需要再本地运行时，在 `web` 里重新执行 `npm install` 即可。

5. **若 GitHub 提示某个文件超过 100MB**  
   说明历史提交里已经进了大文件。在仓库根目录执行（未跟踪的 `node_modules` 删掉即可；已 push 过的需用 `git filter-repo` 或新建仓库只推干净历史）。

## 安全提示

**请勿**将含真实密码的 `server/.env` 提交到 Git。仓库中只应包含 `server/.env.example`。
