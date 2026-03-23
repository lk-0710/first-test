const KEY = 'relilearn_token';
export const TOKEN_CHANGE_EVENT = 'relilearn-token-change';

function notifyTokenChange() {
  try {
    window.dispatchEvent(new CustomEvent(TOKEN_CHANGE_EVENT));
  } catch {
    /* ignore */
  }
}

export function getToken(): string {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(t: string): void {
  try {
    localStorage.setItem(KEY, t);
    notifyTokenChange();
  } catch {
    /* ignore */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(KEY);
    notifyTokenChange();
  } catch {
    /* ignore */
  }
}
