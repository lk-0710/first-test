import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, apiFetch } from '@/api/client';
import type { User } from '@/api/types';
import { LogoMark } from '@/components/LogoMark';

export function TeacherPage() {
  const nav = useNavigate();
  const [user, setUser] = useState<User | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState('初级');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const data = await apiFetch<{ user: User }>('/api/me', {
          signal: ac.signal,
        });
        if (data.user.role !== 'teacher' && data.user.role !== 'admin') {
          nav('/questions', { replace: true });
          return;
        }
        setUser(data.user);
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        if (
          e instanceof ApiError &&
          (e.status === 401 || e.status === 403 || e.status === 404)
        ) {
          nav('/login?from=' + encodeURIComponent('/teacher'), { replace: true });
        }
      }
    })();
    return () => ac.abort();
  }, [nav]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim(),
          title: title.trim(),
          difficulty,
          category,
          description,
          requirements,
          starter_code: starterCode,
        }),
      });
      setMsg('题目已创建');
      setCode('');
      setTitle('');
      setDescription('');
      setRequirements('');
      setStarterCode('');
    } catch (ex: unknown) {
      setMsg(ex instanceof Error ? ex.message : '保存失败');
    }
  }

  if (!user) return <p className="text-slate-500">校验权限中…</p>;

  return (
    <div className="mx-auto max-w-[1200px] overflow-hidden border border-brand-line bg-white">
      <div className="flex items-center justify-between border-b border-brand-line px-6 py-3.5">
        <Link
          to="/questions"
          className="flex items-center gap-2 text-lg font-semibold text-brand no-underline"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
            <LogoMark className="h-4 w-4" />
          </div>
          Relilearn
        </Link>
        <span className="text-sm text-brand-muted">教师端</span>
      </div>

      <div className="flex min-h-[520px]">
        <aside className="w-[180px] shrink-0 border-r border-brand-line bg-white p-5">
          <Link
            to="/questions"
            className="mb-1.5 block rounded-[10px] px-3 py-2.5 text-sm text-[#333] transition-colors hover:bg-brand-pillHover hover:text-brand"
          >
            返回学生题库
          </Link>
          <div className="rounded-[10px] bg-brand-pill px-3 py-2.5 text-sm font-medium text-brand">
            发布题目
          </div>
        </aside>

        <div className="flex-1 bg-brand-page p-6">
          <div className="mb-4 rounded-2xl bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <h3 className="mb-1 text-base font-semibold text-[#333]">新建题目</h3>
            <p className="text-sm text-slate-600">
              题面支持 Markdown；与学生端渲染一致。
            </p>
          </div>

          <form
            onSubmit={onCreate}
            className="rounded-2xl bg-white p-5 shadow-sm"
          >
            {msg && (
              <p
                className={`mb-4 text-sm ${
                  msg.includes('失败') || msg.includes('HTTP')
                    ? 'text-red-600'
                    : 'text-green-600'
                }`}
              >
                {msg}
              </p>
            )}
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#333]">
                  题目编号 code
                </label>
                <input
                  className="w-full rounded-xl border border-brand-line px-3 py-3 text-sm outline-none transition-colors focus:border-brand"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="如 C010"
                  maxLength={32}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#333]">
                  难度
                </label>
                <select
                  className="w-full rounded-xl border border-brand-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option value="初级">初级</option>
                  <option value="中级">中级</option>
                  <option value="高级">高级</option>
                </select>
              </div>
            </div>
            <div className="mb-3">
              <label className="mb-1 block text-sm font-medium text-[#333]">
                标题
              </label>
              <input
                className="w-full rounded-xl border border-brand-line px-3 py-3 text-sm outline-none focus:border-brand"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="mb-1 block text-sm font-medium text-[#333]">
                分类
              </label>
              <input
                className="w-full rounded-xl border border-brand-line px-3 py-3 text-sm outline-none focus:border-brand"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="mb-1 block text-sm font-medium text-[#333]">
                描述（Markdown）
              </label>
              <textarea
                rows={5}
                className="w-full rounded-xl border border-brand-line px-3 py-3 font-mono text-sm outline-none focus:border-brand"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="mb-1 block text-sm font-medium text-[#333]">
                任务要求（Markdown）
              </label>
              <textarea
                rows={6}
                className="w-full rounded-xl border border-brand-line px-3 py-3 font-mono text-sm outline-none focus:border-brand"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-[#333]">
                起始代码
              </label>
              <textarea
                rows={8}
                className="w-full rounded-xl border border-brand-line px-3 py-3 font-mono text-sm outline-none focus:border-brand"
                value={starterCode}
                onChange={(e) => setStarterCode(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-brand px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              保存题目
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
