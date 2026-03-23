import { Link } from 'react-router-dom';

export function TestsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-brand-line bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-slate-800">测试</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          原静态页里的「测验 / 试卷」类功能尚未接到本版 React
          前端。当前你可以在 <strong>题库</strong> 中打开题目、在编辑器里写代码并提交，由后端记录提交结果。
        </p>
        <p className="mt-3 text-sm text-slate-500">
          若课程需要统一限时测验，可继续使用老师提供的其它渠道，或后续在此扩展接口与页面。
        </p>
        <Link
          to="/questions"
          className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          去题库练习
        </Link>
      </div>
    </div>
  );
}
