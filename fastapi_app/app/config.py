"""Env loading: reuse ../server/.env when present, then local .env."""

from __future__ import annotations

import os
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from dotenv import load_dotenv

_APP_DIR = Path(__file__).resolve().parent
_FASTAPI_ROOT = _APP_DIR.parent
_PROJECT_ROOT = _FASTAPI_ROOT.parent

_srv = _PROJECT_ROOT / "server" / ".env"
if _srv.is_file():
    load_dotenv(_srv)
_local = _FASTAPI_ROOT / ".env"
if _local.is_file():
    load_dotenv(_local, override=True)


def _build_url_from_parts() -> str | None:
    pw = os.environ.get("POSTGRES_PASSWORD")
    if pw is None or not str(pw).strip():
        return None
    user = os.environ.get("PGUSER") or "postgres"
    host = os.environ.get("PGHOST") or "127.0.0.1"
    port = os.environ.get("PGPORT") or "5432"
    db = os.environ.get("PGDATABASE") or "relilearn"
    from urllib.parse import quote

    return (
        f"postgresql://{quote(user, safe='')}:{quote(str(pw).strip(), safe='')}"
        f"@{host}:{port}/{db}"
    )


def sanitize_database_url_for_asyncpg(url: str) -> str:
    """
    Neon 控制台复制的连接串常带 channel_binding=require；
    asyncpg 不支持该参数，保留可能导致握手/查询异常，这里从查询串中移除。
    """
    try:
        u = urlparse(url)
        pairs = parse_qsl(u.query, keep_blank_values=True)
        filtered = [(k, v) for k, v in pairs if k.lower() != "channel_binding"]
        return urlunparse(u._replace(query=urlencode(filtered)))
    except Exception:
        return url


def get_database_url() -> str | None:
    raw = _build_url_from_parts() or os.environ.get("DATABASE_URL")
    if not raw:
        return None
    if os.environ.get("PG_USE_IPV4") == "0":
        return raw
    try:
        u = urlparse(raw)
        if u.hostname == "localhost":
            netloc = u.netloc.replace("localhost", "127.0.0.1", 1)
            u = u._replace(netloc=netloc)
        return urlunparse(u)
    except Exception:
        return raw


def jwt_secret() -> str:
    return os.environ.get("JWT_SECRET") or "dev-only-change-me"


def port() -> int:
    return int(os.environ.get("PORT") or "8000")
