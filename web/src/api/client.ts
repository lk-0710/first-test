/**
 * 与后端约定：路径与 JSON 形状与 fastapi_app（FastAPI）一致；server/ 仅保留数据库脚本。
 *
 * - POST /api/auth/login    { identifier, password } -> { user, token }
 * - POST /api/auth/register { display_name, student_no, organization?, login_username?, role, password, email? }
 * - GET  /api/me            Header: Authorization: Bearer <jwt>
 * - GET  /api/questions    ?q=&difficulty=&category=
 * - GET  /api/questions/:code
 * - POST /api/submissions  { question_code, code } 需登录
 * - GET  /api/questions/:code/submissions 需登录
 * - POST /api/questions    教师/管理员创建题目
 * - POST /api/auth/delete-account  { password }
 *
 * JWT payload 建议含 sub (user id)、role，与现有 Node 中间件一致。
 */
import { getToken } from '@/lib/token';

const rawBase = (import.meta.env.VITE_API_BASE || '').trim().replace(/\/$/, '');

function url(path: string): string {
  if (path.startsWith('http')) return path;
  const p = path.startsWith('/') ? path : `/${path}`;
  return rawBase ? `${rawBase}${p}` : p;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  const t = getToken();
  if (t) headers['Authorization'] = `Bearer ${t}`;

  let res: Response;
  try {
    res = await fetch(url(path), { ...init, headers });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiError(
      rawBase
        ? `无法连接 API：${rawBase}`
        : '无法连接 API。开发请在 fastapi_app 启动 uvicorn（见 RUN.txt），或设置 VITE_API_BASE',
      0
    );
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    let msg = typeof data.error === 'string' ? data.error : '';
    if (!msg && typeof data.detail === 'string') msg = data.detail;
    if (!msg && Array.isArray(data.detail)) {
      msg = data.detail
        .map((x: unknown) =>
          x && typeof x === 'object' && x !== null && 'msg' in x
            ? String((x as { msg: string }).msg)
            : ''
        )
        .filter(Boolean)
        .join('; ');
    }
    if (!msg) msg = `HTTP ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}
