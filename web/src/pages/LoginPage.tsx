import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiFetch } from '@/api/client';
import type { User } from '@/api/types';
import { clearToken, getToken, setToken } from '@/lib/token';
import { LogoMark } from '@/components/LogoMark';

function safeFrom(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/questions';
  return raw;
}

export function LoginPage() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const from = safeFrom(searchParams.get('from'));
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [studentNo, setStudentNo] = useState('');
  const [organization, setOrganization] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [role, setRole] = useState<'student' | 'teacher' | 'staff'>('student');
  const [err, setErr] = useState('');

  useEffect(() => {
    const t = getToken();
    if (!t) return;
    const ac = new AbortController();
    (async () => {
      try {
        const data = await apiFetch<{ user: User }>('/api/me', { signal: ac.signal });
        const r = data.user.role;
        const dest = r === 'teacher' || r === 'admin' ? '/teacher' : from;
        nav(dest, { replace: true });
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        if (e instanceof ApiError && e.status === 401) clearToken();
      }
    })();
    return () => ac.abort();
  }, [from, nav]);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      const data = await apiFetch<{ user: User; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const token =
        typeof data.token === 'string' && data.token.length > 0 ? data.token : '';
      if (!token || !data.user) {
        setErr('登录响应异常，请刷新页面重试');
        return;
      }
      setToken(token);
      const r = data.user.role;
      const dest = r === 'teacher' || r === 'admin' ? '/teacher' : from;
      nav(dest, { replace: true });
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : '登录失败');
    }
  }

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      const data = await apiFetch<{ user: User; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          display_name: displayName.trim(),
          student_no: studentNo.trim(),
          organization: organization.trim(),
          login_username: loginUsername.trim(),
          role,
          password,
        }),
      });
      const token =
        typeof data.token === 'string' && data.token.length > 0 ? data.token : '';
      if (!token || !data.user) {
        setErr('注册响应异常，请刷新页面重试');
        return;
      }
      setToken(token);
      const r = data.user.role;
      const dest = r === 'teacher' || r === 'admin' ? '/teacher' : from;
      nav(dest, { replace: true });
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : '注册失败');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-xl bg-brand p-3 text-white">
            <LogoMark className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">
            {mode === 'login' ? '欢迎使用 Relilearn' : '注册 Relilearn 账号'}
          </h1>
          <p className="mt-2 text-slate-500">
            {mode === 'login'
              ? '嵌入式 C 语言专业教学系统'
              : '创建一个新的学术账号'}
          </p>
        </div>

        {err && (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 whitespace-pre-line">
            {err}
          </p>
        )}

        {mode === 'login' ? (
          <form className="space-y-4" onSubmit={onLogin}>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                登录账号
              </label>
              <input
                className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="学号/工号、邮箱或注册时填的登录别名"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                密码
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200/80 transition-opacity hover:opacity-90"
            >
              进入系统
            </button>
            <p className="mt-4 text-center text-sm text-slate-600">
              还没有账号？{' '}
              <button
                type="button"
                className="font-semibold text-brand underline"
                onClick={() => setMode('register')}
              >
                立即注册
              </button>
            </p>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={onRegister}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  真实姓名
                </label>
                <input
                  className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="张三"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  学号/工号
                </label>
                <input
                  className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                  value={studentNo}
                  onChange={(e) => setStudentNo(e.target.value)}
                  placeholder="2026101"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                组织/学校
              </label>
              <input
                className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="嵌入式工程学院"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                登录别名（可选）
              </label>
              <input
                className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="不填则仅用学号/工号登录"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                身份类型
              </label>
              <select
                className="w-full rounded-lg border border-brand-line bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                value={role}
                onChange={(e) => setRole(e.target.value as typeof role)}
              >
                <option value="student">学生</option>
                <option value="teacher">教师</option>
                <option value="staff">教务 / 其他工作人员</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                设置密码
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-brand-line px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少8位字符"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200/80 transition-opacity hover:opacity-90"
            >
              完成注册并登录
            </button>
            <p className="mt-4 text-center text-sm text-slate-600">
              <button
                type="button"
                className="font-semibold text-brand underline"
                onClick={() => setMode('login')}
              >
                返回登录
              </button>
            </p>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          API：<code className="rounded bg-slate-100 px-1">/api/*</code>（FastAPI）
        </p>
      </div>
    </div>
  );
}
