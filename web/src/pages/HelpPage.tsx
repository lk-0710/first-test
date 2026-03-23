import { Link } from 'react-router-dom';

export function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-brand-line bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-slate-800">帮助</h1>
        <ul className="mt-6 space-y-4 text-sm text-slate-600">
          <li>
            <span className="font-semibold text-slate-800">登录</span>
            ：使用学号/工号、邮箱或注册时填的登录别名，配合密码登录。教师、管理员登录后会进入教师端发布题目。
          </li>
          <li>
            <span className="font-semibold text-slate-800">题库</span>
            ：左侧可筛选难度与类别，搜索框支持按标题或题目编号搜索。点击题目进入详情页。
          </li>
          <li>
            <span className="font-semibold text-slate-800">提交代码</span>
            ：在题目页编辑代码后点「提交代码」；需先登录。当前为保存型提交（占位判题），与旧版说明一致。
          </li>
          <li>
            <span className="font-semibold text-slate-800">环境</span>
            ：本页为新版 Web 前端；需本地同时运行 FastAPI（端口 8000）与 Vite 开发服务，或使用已部署的 API 地址。
          </li>
        </ul>
        <Link
          to="/questions"
          className="mt-8 inline-block text-sm font-semibold text-brand underline"
        >
          返回题库
        </Link>
      </div>
    </div>
  );
}
