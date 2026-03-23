from __future__ import annotations

import asyncpg

from .config import get_database_url, sanitize_database_url_for_asyncpg


async def create_pool() -> asyncpg.Pool:
    dsn = get_database_url()
    if not dsn:
        raise RuntimeError(
            "缺少数据库配置：请在环境变量设置 DATABASE_URL，"
            "或设置 POSTGRES_PASSWORD（及可选 PGHOST/PGUSER/PGDATABASE）"
        )
    dsn = sanitize_database_url_for_asyncpg(dsn)
    return await asyncpg.create_pool(dsn=dsn, min_size=1, max_size=10)
