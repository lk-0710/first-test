import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '@/api/client';
import type { QuestionListItem } from '@/api/types';

const DIFFICULTIES = ['全部', '初级', '中级', '高级'] as const;

export function QuestionsPage() {
  const [q, setQ] = useState('');
  const [difficulty, setDifficulty] = useState<string>('全部');
  const [category, setCategory] = useState('全部');
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [list, setList] = useState<QuestionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch<{ questions: QuestionListItem[] }>('/api/questions')
      .then((d) => {
        const u = [
          ...new Set(
            (d.questions || []).map((x) => x.category).filter(Boolean) as string[]
          ),
        ];
        setCategoryOptions(u.sort());
      })
      .catch(() => {});
  }, []);

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (difficulty && difficulty !== '全部') params.set('difficulty', difficulty);
      if (category && category !== '全部') params.set('category', category);
      const qs = params.toString() ? `?${params}` : '';
      const data = await apiFetch<{ questions: QuestionListItem[] }>(
        `/api/questions${qs}`
      );
      setList(data.questions || []);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : '加载失败');
      setList([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [q, difficulty, category]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <aside className="space-y-6 lg:col-span-3">
        <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold text-slate-800">题库筛选</h3>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                难度
              </p>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      difficulty === d
                        ? 'bg-brand-pill text-brand'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                类别
              </p>
              <select
                className="w-full rounded-lg border border-brand-line bg-slate-50 p-2 text-sm outline-none focus:ring-2 focus:ring-brand"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="全部">全部模块</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-9">
        <div className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-slate-800">每日推荐题目</h2>
          <div className="relative">
            <input
              type="search"
              placeholder="搜索题目..."
              className="w-full rounded-xl border border-brand-line bg-white py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand sm:w-64"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <svg
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden
            >
              <path d="m19.6 21l-6.3-6.3q-.75.6-1.725.95T9.5 16q-2.725 0-4.612-1.888T3 9.5t1.888-4.612T9.5 3t4.613 1.888T16 9.5q0 1.1-.35 2.075T14.7 13.3l6.3 6.3zM9.5 14q1.875 0 3.188-1.312T14 9.5t-1.312-3.187T9.5 5T6.313 6.313T5 9.5t1.313 3.188T9.5 14" />
            </svg>
          </div>
        </div>

        {loading && <p className="text-sm text-slate-500">加载中…</p>}
        {err && <p className="text-sm text-red-600">{err}</p>}

        <ul className="space-y-4">
          {list.map((item) => (
            <li key={item.id}>
              <Link
                to={`/questions/${encodeURIComponent(item.code)}`}
                className="block rounded-2xl border border-brand-line bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="font-bold text-slate-800">
                  {item.code}: {item.title}
                </span>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">
                    {item.difficulty}
                  </span>
                  {item.category ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1">
                      {item.category}
                    </span>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {!loading && !list.length && !err && (
          <p className="text-sm text-slate-500">暂无题目</p>
        )}
      </div>
    </div>
  );
}
