/**
 * server/ 仅含数据库脚本；误执行 npm run dev / npm start 时给出正确目录提示。
 */
console.log(`
[relilearn] 当前目录 (server) 只做数据库，没有「开发服务器」。

  后端 API（FastAPI + Python）：
    cd ..\\fastapi_app
    .\\.venv\\Scripts\\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
    （若没有 .venv 文件夹：python -m venv .venv 再 pip install -r requirements.txt）

  前端（React + Vite）：
    cd ..\\web
    npm run dev
`);
