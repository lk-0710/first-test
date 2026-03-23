import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ApiError, apiFetch } from '@/api/client';
import type { User } from '@/api/types';
import { AccountModal } from '@/components/AccountModal';
import { clearToken, getToken, TOKEN_CHANGE_EVENT } from '@/lib/token';
import { LogoMark } from '@/components/LogoMark';

const AVATAR_IMG =
  'https://modao.cc/agent-py/media/generated_images/2026-03-09/f6a96a0fdda04447a2619bd529e47be3.jpg';

function BookIcon({ className = 'h-[1em] w-[1em]' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 9.9V8.2q.825-.35 1.688-.525T17.5 7.5q.65 0 1.275.1T20 7.85v1.6q-.6-.225-1.213-.337T17.5 9q-.95 0-1.825.238T14 9.9m0 5.5v-1.7q.825-.35 1.688-.525T17.5 13q.65 0 1.275.1t1.225.25v1.6q-.6-.225-1.213-.338T17.5 14.5q-.95 0-1.825.225T14 15.4m0-2.75v-1.7q.825-.35 1.688-.525t1.812-.175q.65 0 1.275.1T20 10.6v1.6q-.6-.225-1.213-.338T17.5 11.75q-.95 0-1.825.238T14 12.65m-1 4.4q1.1-.525 2.213-.788T17.5 16q.9 0 1.763.15T21 16.6V6.7q-.825-.35-1.713-.525T17.5 6q-1.175 0-2.325.3T13 7.2zM12 20q-1.2-.95-2.6-1.475T6.5 18q-1.05 0-2.062.275T2.5 19.05q-.525.275-1.012-.025T1 18.15V6.1q0-.275.138-.525T1.55 5.2q1.175-.575 2.413-.888T6.5 4q1.45 0 2.838.375T12 5.5q1.275-.75 2.663-1.125T17.5 4q1.3 0 2.538.313t2.412.887q.275.125.413.375T23 6.1v12.05q0 .575-.487.875t-1.013.025q-.925-.5-1.937-.775T17.5 18q-1.5 0-2.9.525T12 20" />
    </svg>
  );
}

function MenuIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z" />
    </svg>
  );
}

function roleLabel(role: string) {
  const m: Record<string, string> = {
    student: '学生',
    teacher: '教师',
    admin: '管理员',
    staff: '教务/其他',
  };
  return m[role] || role || '';
}

export function Layout() {
  const nav = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const d = new Date();
    setDateStr(
      d.toLocaleDateString('zh-CN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    );
  }, []);

  useEffect(() => {
    let ac: AbortController | undefined;

    const loadMe = () => {
      ac?.abort();
      if (!getToken()) {
        setUser(null);
        setMeLoading(false);
        return;
      }
      setMeLoading(true);
      const c = new AbortController();
      ac = c;
      (async () => {
        try {
          const data = await apiFetch<{ user: User }>('/api/me', {
            signal: c.signal,
          });
          if (!c.signal.aborted) setUser(data.user);
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') return;
          if (
            e instanceof ApiError &&
            (e.status === 401 || e.status === 403 || e.status === 404)
          ) {
            clearToken();
            if (!c.signal.aborted) setUser(null);
          }
        } finally {
          if (!c.signal.aborted) setMeLoading(false);
        }
      })();
    };

    loadMe();
    window.addEventListener(TOKEN_CHANGE_EVENT, loadMe);
    return () => {
      ac?.abort();
      window.removeEventListener(TOKEN_CHANGE_EVENT, loadMe);
    };
  }, []);

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive ? 'text-brand bg-brand-pill' : 'text-slate-600 hover:text-brand'
    }`;

  function headerAccountLine() {
    if (meLoading && getToken()) return '…';
    if (user) {
      const acc = user.login_username
        ? `别名:${user.login_username}`
        : `学号:${user.student_no}`;
      return `${user.display_name} · ${roleLabel(user.role)} · ${acc}`;
    }
    return '请登录';
  }

  function openAccountOrLogin() {
    if (!getToken()) {
      const from = `${window.location.pathname}${window.location.search}`;
      const q =
        from && from !== '/login' ? `?from=${encodeURIComponent(from)}` : '';
      nav(`/login${q}`);
      return;
    }
    if (meLoading || !user) return;
    setAccountOpen(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-brand-page">
      <header className="sticky top-0 z-40 w-full border-b border-brand-line bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-12">
          <div className="flex items-center gap-4 md:gap-8">
            <Link
              to="/questions"
              className="flex items-center gap-2 text-brand no-underline"
            >
              <div className="rounded-lg bg-brand p-2 text-white">
                <LogoMark className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-indigo-900 underline decoration-indigo-200 decoration-4 underline-offset-4">
                Relilearn
              </span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/questions" className={navCls}>
                <BookIcon /> 题库
              </NavLink>
              <NavLink to="/tests" className={navCls}>
                测试
              </NavLink>
              <NavLink to="/help" className={navCls}>
                帮助
              </NavLink>
              {(user?.role === 'teacher' || user?.role === 'admin') && (
                <NavLink to="/teacher" className={navCls}>
                  教师端
                </NavLink>
              )}
            </nav>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="打开菜单"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MenuIcon />
            </button>

            <div className="hidden text-right sm:block">
              <p className="text-xs text-slate-500">{dateStr}</p>
              <button
                type="button"
                className="text-sm font-bold text-slate-800 hover:text-brand"
                onClick={openAccountOrLogin}
              >
                {headerAccountLine()}
              </button>
            </div>

            <button
              type="button"
              className="group flex items-center gap-2 rounded-full focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
              onClick={openAccountOrLogin}
              title={user ? '账户' : '登录'}
            >
              <span
                className={`rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800 sm:hidden ${user ? 'hidden' : ''}`}
              >
                请登录
              </span>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-indigo-100 bg-slate-200 transition-colors group-hover:border-indigo-300">
                <img
                  src={AVATAR_IMG}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-40 cursor-default md:hidden"
                  aria-label="关闭菜单"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-full z-50 mt-2 min-w-[200px] rounded-xl border border-brand-line bg-white py-1 shadow-lg md:hidden">
                  <div className="border-b border-brand-line px-4 py-2 text-xs text-slate-500">
                    {dateStr}
                  </div>
                  <Link
                    to="/questions"
                    className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    题库
                  </Link>
                  <Link
                    to="/tests"
                    className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    测试
                  </Link>
                  <Link
                    to="/help"
                    className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    帮助
                  </Link>
                  {(user?.role === 'teacher' || user?.role === 'admin') && (
                    <Link
                      to="/teacher"
                      className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                      onClick={() => setMenuOpen(false)}
                    >
                      教师端
                    </Link>
                  )}
                  {user ? (
                    <button
                      type="button"
                      className="block w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                      onClick={() => {
                        setMenuOpen(false);
                        setAccountOpen(true);
                      }}
                    >
                      账户与退出
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                      onClick={() => setMenuOpen(false)}
                    >
                      登录
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8 lg:px-12">
        <Outlet context={{ user }} />
      </main>

      {user && (
        <AccountModal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          user={user}
          onLoggedOut={() => setUser(null)}
        />
      )}
    </div>
  );
}
