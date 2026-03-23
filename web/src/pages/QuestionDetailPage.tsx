import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '@/api/client';
import type { QuestionDetail, SubmissionRow } from '@/api/types';
import { MarkdownBlock } from '@/components/MarkdownBlock';
import { getToken } from '@/lib/token';

export function QuestionDetailPage() {
  const { code } = useParams<{ code: string }>();
  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [codeText, setCodeText] = useState('');
  const [history, setHistory] = useState<SubmissionRow[]>([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!code) return;
    (async () => {
      setErr('');
      try {
        const data = await apiFetch<{ question: QuestionDetail }>(
          `/api/questions/${encodeURIComponent(code)}`
        );
        setQuestion(data.question);
        setCodeText(data.question.starter_code || '');
      } catch (ex: unknown) {
        setErr(ex instanceof Error ? ex.message : '加载失败');
      }
    })();
  }, [code]);

  const loadHistory = useCallback(async () => {
    if (!code || !getToken()) return;
    try {
      const data = await apiFetch<{ submissions: SubmissionRow[] }>(
        `/api/questions/${encodeURIComponent(code)}/submissions`
      );
      setHistory(data.submissions || []);
    } catch {
      setHistory([]);
    }
  }, [code]);

  useEffect(() => {
    void loadHistory();
  }, [code, loadHistory]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (!code) return;
    if (!getToken()) {
      setMsg('请先登录');
      return;
    }
    if (!codeText.trim()) {
      setMsg('代码不能为空');
      return;
    }
    try {
      await apiFetch('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({ question_code: code, code: codeText }),
      });
      setMsg('提交成功');
      loadHistory();
    } catch (ex: unknown) {
      setMsg(ex instanceof Error ? ex.message : '提交失败');
    }
  }

  if (!code) return null;
  if (err) {
    return (
      <div>
        <Link
          to="/questions"
          className="flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-brand"
        >
          ← 返回列表
        </Link>
        <p className="mt-4 text-red-600">{err}</p>
      </div>
    );
  }
  if (!question) return <p className="text-slate-500">加载中…</p>;

  return (
    <div>
      <Link
        to="/questions"
        className="mb-6 flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-brand"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="m7.825 13l5.6 5.6L12 20l-8-8l8-8l1.425 1.4l-5.6 5.6H20v2z" />
        </svg>
        返回列表
      </Link>

      <div className="overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h1 className="text-2xl font-bold text-slate-800">
              {question.code}: {question.title}
            </h1>
            <span className="rounded-lg bg-green-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-green-700">
              {question.difficulty}
            </span>
          </div>
          <div className="prose-relilearn mt-4 max-w-none">
            <MarkdownBlock text={question.description} />
            <div className="mt-6 rounded-xl border border-dashed border-brand-line bg-slate-50 p-4">
              <h5 className="mb-2 text-sm font-bold text-slate-700">任务要求：</h5>
              <div className="text-sm leading-relaxed text-slate-600">
                <MarkdownBlock text={question.requirements} />
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="bg-slate-900 p-6">
          <div className="mb-3 flex items-center justify-between text-slate-400">
            <span className="font-mono text-xs">main.c</span>
          </div>
          <textarea
            className="h-72 w-full resize-none rounded-lg border border-slate-700 bg-transparent p-4 font-mono text-sm text-indigo-200 outline-none focus:border-brand"
            value={codeText}
            onChange={(e) => setCodeText(e.target.value)}
            spellCheck={false}
          />
          {msg && <p className="mt-2 text-sm text-amber-300">{msg}</p>}
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              提交代码
            </button>
          </div>
        </form>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-800">我的提交记录</h2>
        {!getToken() && (
          <p className="text-sm text-slate-500">登录后可查看历史提交</p>
        )}
        {getToken() && !history.length && (
          <p className="text-sm text-slate-500">暂无记录</p>
        )}
        <ul className="space-y-3">
          {history.map((s) => (
            <li
              key={s.id}
              className="rounded-xl border border-brand-line bg-white p-3 text-sm shadow-sm"
            >
              <div className="flex justify-between text-xs text-slate-500">
                <span
                  className={
                    s.status === 'pass' ? 'font-medium text-green-600' : 'text-red-600'
                  }
                >
                  {s.status}
                </span>
                <span>
                  {s.created_at ? new Date(s.created_at).toLocaleString() : ''}
                </span>
              </div>
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-900 p-2 font-mono text-xs text-green-400">
                {s.code}
              </pre>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
