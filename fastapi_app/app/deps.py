from __future__ import annotations

from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from .config import jwt_secret

security = HTTPBearer(auto_error=False)


def decode_token(token: str) -> dict:
    return jwt.decode(token, jwt_secret(), algorithms=["HS256"])


async def require_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
) -> dict:
    if not creds or not creds.credentials:
        raise HTTPException(status_code=401, detail="未登录或缺少 Token")
    try:
        return decode_token(creds.credentials)
    except JWTError:
        raise HTTPException(status_code=401, detail="登录已过期或无效")


def require_role(*allowed: str):
    async def dep(user: Annotated[dict, Depends(require_user)]) -> dict:
        if user.get("role") not in allowed:
            raise HTTPException(
                status_code=403, detail="无权限：需要教师或管理员账号"
            )
        return user

    return dep
