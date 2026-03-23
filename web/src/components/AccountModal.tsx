import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '@/api/client';
import type { User } from '@/api/types';
import { clearToken } from '@/lib/token';

function roleLabel(role: string) {
  const m: Record<string, string> = {
    student: '学生',
    teacher: '教师',
    admin: '管理员',
    staff: '教务/其他',
  };
  return m[role] || role || '';
}

type Props = {
  open: boolean;
  onClose: () => void;
  user: User;
  onLoggedOut: () => void;
};

export function AccountModal({ open, onClose, user, onLoggedOut }: Props) {
  const nav = useNavigate();
  const [deletePw, setDeletePw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const acc = user.login_username
    ? `别名:${user.login_username}`
    : `学号:${user.student_no}`;
  const summary = `当前登录：${user.display_name} · ${roleLabel(user.role)} · ${acc}`;

  function confirmLogout() {
    clearToken();
    onLoggedOut();
    onClose();
    nav('/questions');
  }

  async function deleteAccount() {
    setErr('');
    if (!deletePw.trim()) {
      setErr('请先输入当前密码');
      return;
    }
    if (
      !window.confirm(
        '确定永久注销本账号？所有提交记录会一并删除，且不可恢复。'
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/api/auth/delete-account', {
        method: 'POST',
        body: JSON.stringify({ password: deletePw }),
      });
      clearToken();
      setDeletePw('');
      onLoggedOut();
      onClose();
      nav('/questions');
      window.alert('账号已注销');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 text-center">
          <h1
            id="account-modal-title"
            className="text-2xl font-bold text-slate-800"
          >
            账户与退出
          </h1>
          <p className="mt-2 text-sm text-slate-500">退出后将清除本机登录状态</p>
        </div>

        <p className="mb-4 text-center text-sm leading-relaxed text-slate-600">
          {summary}
        </p>

        {err && (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {err}
          </p>
        )}

        <div className="space-y-4">
          <button
            type="button"
            className="w-full rounded-lg bg-red-500 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-red-600"
            onClick={confirmLogout}
          >
            退出登录
          </button>
          <button
            type="button"
            className="w-full rounded-lg bg-slate-100 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200"
            onClick={onClose}
          >
            取消
          </button>
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
          <p className="text-center text-xs text-slate-500">
            测试账号可永久注销（不可恢复）
          </p>
          <label className="block text-xs font-medium text-slate-600">
            当前密码（注销时校验）
          </label>
          <input
            type="password"
            autoComplete="current-password"
            className="w-full rounded-lg border border-brand-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-400"
            placeholder="输入密码以注销账号"
            value={deletePw}
            onChange={(e) => setDeletePw(e.target.value)}
          />
          <button
            type="button"
            disabled={busy}
            className="w-full rounded-lg border border-red-200 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
            onClick={() => void deleteAccount()}
          >
            永久注销本账号
          </button>
        </div>
      </div>
    </div>
  );
}
