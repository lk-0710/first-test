from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Annotated, Any

import asyncpg
import bcrypt
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from jose import jwt
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from .config import jwt_secret, port
from .db import create_pool
from .deps import require_role, require_user

log = logging.getLogger("relilearn")

SALT_ROUNDS = 10
REGISTER_ROLES = frozenset({"student", "teacher", "staff"})


def normalize_string(v: Any) -> str:
    if v is None:
        return ""
    return str(v).strip()


def normalize_role(v: Any) -> str:
    r = normalize_string(v).lower()
    if r in REGISTER_ROLES:
        return r
    return "student"


def user_sub_int(user: dict) -> int:
    s = user.get("sub")
    if isinstance(s, str) and s.isdigit():
        return int(s)
    return int(s)


def sign_token_row(row: asyncpg.Record) -> str:
    # sub 用字符串，与常见 JWT 实现一致，避免部分校验库对数字 sub 的歧义
    payload = {
        "sub": str(row["id"]),
        "student_no": row["student_no"],
        "login_username": row["login_username"],
        "role": row["role"],
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    raw = jwt.encode(payload, jwt_secret(), algorithm="HS256")
    return raw.decode("utf-8") if isinstance(raw, bytes) else raw


def public_user_dict(row: asyncpg.Record) -> dict[str, Any]:
    d = dict(row)
    d.pop("password_hash", None)
    return d


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()
    yield
    await app.state.pool.close()


app = FastAPI(title="Relilearn API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def express_style_errors(request: Request, exc: HTTPException):
    """与 Express 一致使用 { error }，便于 web/src/api/client.ts 解析。"""
    if isinstance(exc.detail, str):
        return JSONResponse(
            status_code=exc.status_code, content={"error": exc.detail}
        )
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": "请求错误", "detail": exc.detail},
    )


class RegisterBody(BaseModel):
    student_no: str = ""
    password: str = ""
    display_name: str = ""
    organization: str = ""
    email: str | None = None
    login_username: str | None = None
    role: str = "student"


class LoginBody(BaseModel):
    identifier: str = ""
    password: str = ""


class DeleteAccountBody(BaseModel):
    password: str = ""


class CreateQuestionBody(BaseModel):
    code: str = ""
    title: str = ""
    difficulty: str | None = None
    category: str | None = None
    description: str | None = None
    requirements: str | None = None
    starter_code: str | None = None


class SubmissionBody(BaseModel):
    question_code: str = ""
    code: str = ""


@app.post("/api/auth/register")
async def auth_register(req: Request, body: RegisterBody):
    pool: asyncpg.Pool = req.app.state.pool
    student_no = normalize_string(body.student_no)
    password = body.password if body.password is not None else ""
    display_name = normalize_string(body.display_name) or student_no
    organization = normalize_string(body.organization)
    email_raw = normalize_string(body.email or "")
    email = None if email_raw == "" else email_raw
    login_raw = normalize_string(body.login_username or "")
    login_username = None if login_raw == "" else login_raw
    role = normalize_role(body.role)

    if not student_no or len(password) < 8:
        raise HTTPException(
            status_code=400, detail="学号/工号不能为空，密码至少 8 位"
        )

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt(rounds=SALT_ROUNDS)
    ).decode("utf-8")

    try:
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                INSERT INTO users (login_username, student_no, email, password_hash,
                    display_name, organization, role)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING id, login_username, student_no, email, display_name,
                    organization, role, created_at
                """,
                login_username,
                student_no,
                email,
                password_hash,
                display_name,
                organization,
                role,
            )
    except asyncpg.UniqueViolationError:
        raise HTTPException(
            status_code=409, detail="学号/工号、登录别名或邮箱已被注册"
        )
    except asyncpg.UndefinedColumnError:
        raise HTTPException(
            status_code=503,
            detail=(
                "数据库 users 表缺少新字段。请在 server 目录执行: npm run db:migrate "
                "（或手动执行 migrations/001_users_login_username_and_staff.sql）"
            ),
        )
    except asyncpg.PostgresError as e:
        log.exception("register")
        return JSONResponse(
            status_code=500,
            content={
                "error": "注册失败",
                "detail": getattr(e, "message", None) or str(e),
            },
        )
    except Exception as e:
        log.exception("register")
        return JSONResponse(
            status_code=500,
            content={"error": "注册失败", "detail": str(e)},
        )

    user = public_user_dict(row)
    token = sign_token_row(row)
    # datetime 等需 jsonable_encoder；裸 JSONResponse 无法用 json.dumps 序列化 created_at
    return JSONResponse(
        status_code=201,
        content=jsonable_encoder({"user": user, "token": token}),
    )


@app.post("/api/auth/login")
async def auth_login(req: Request, body: LoginBody):
    pool: asyncpg.Pool = req.app.state.pool
    identifier = normalize_string(body.identifier)
    password = body.password if body.password is not None else ""

    if not identifier or not password:
        raise HTTPException(status_code=400, detail="请输入账号和密码")

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT id, login_username, student_no, email, password_hash,
                display_name, organization, role, created_at
            FROM users
            WHERE student_no = $1
               OR (email IS NOT NULL AND email = $1)
               OR (login_username IS NOT NULL AND login_username = $1)
            """,
            identifier,
        )

    if not row:
        raise HTTPException(status_code=401, detail="账号或密码错误")

    if not bcrypt.checkpw(
        password.encode("utf-8"), row["password_hash"].encode("utf-8")
    ):
        raise HTTPException(status_code=401, detail="账号或密码错误")

    user = public_user_dict(row)
    token = sign_token_row(row)
    return {"user": user, "token": token}


@app.get("/api/me")
async def me(
    req: Request,
    user: Annotated[dict, Depends(require_user)],
):
    pool: asyncpg.Pool = req.app.state.pool
    uid = user_sub_int(user)
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT id, login_username, student_no, email, display_name,
                organization, role, created_at
            FROM users WHERE id = $1
            """,
            uid,
        )
    if not row:
        raise HTTPException(status_code=404, detail="用户不存在")
    return {"user": dict(row)}


async def delete_current_user_account(
    req: Request,
    user: Annotated[dict, Depends(require_user)],
    body: DeleteAccountBody,
):
    pool: asyncpg.Pool = req.app.state.pool
    password = body.password if body.password is not None else ""
    if not password:
        raise HTTPException(status_code=400, detail="请输入当前密码以确认注销")

    uid = user_sub_int(user)
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT id, password_hash FROM users WHERE id = $1", uid
        )
        if not row:
            raise HTTPException(status_code=404, detail="用户不存在")
        if not bcrypt.checkpw(
            password.encode("utf-8"), row["password_hash"].encode("utf-8")
        ):
            raise HTTPException(status_code=401, detail="密码错误，无法注销")
        await conn.execute("DELETE FROM users WHERE id = $1", uid)
    return {"ok": True}


@app.post("/api/me/delete")
async def me_delete(
    req: Request,
    user: Annotated[dict, Depends(require_user)],
    body: DeleteAccountBody,
):
    return await delete_current_user_account(req, user, body)


@app.post("/api/auth/delete-account")
async def auth_delete_account(
    req: Request,
    user: Annotated[dict, Depends(require_user)],
    body: DeleteAccountBody,
):
    return await delete_current_user_account(req, user, body)


@app.get("/api/questions")
async def list_questions(
    req: Request,
    difficulty: str = Query(""),
    category: str = Query(""),
    q: str = Query(""),
):
    pool: asyncpg.Pool = req.app.state.pool
    difficulty = normalize_string(difficulty)
    category = normalize_string(category)
    qv = normalize_string(q)

    conditions: list[str] = []
    params: list[Any] = []
    n = 1

    if difficulty and difficulty != "全部":
        conditions.append(f"difficulty = ${n}")
        params.append(difficulty)
        n += 1
    if category and category != "全部":
        conditions.append(f"category = ${n}")
        params.append(category)
        n += 1
    if qv:
        conditions.append(f"(title ILIKE ${n} OR code ILIKE ${n})")
        params.append(f"%{qv}%")
        n += 1

    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    sql = f"""
        SELECT id, code, title, difficulty, category, created_at
        FROM questions {where}
        ORDER BY code ASC
    """

    try:
        async with pool.acquire() as conn:
            rows = await conn.fetch(sql, *params)
    except asyncpg.PostgresError as e:
        log.exception("list_questions")
        msg = str(e)
        hint = ""
        if "does not exist" in msg and "relation" in msg:
            hint = "（数据库可能没有 questions 表，请在 server 目录执行 npm run db:schema）"
        raise HTTPException(status_code=500, detail=f"读取题库失败{hint}")
    except Exception as e:
        log.exception("list_questions")
        raise HTTPException(
            status_code=500,
            detail=f"读取题库失败：{type(e).__name__}",
        )

    return {"questions": [dict(r) for r in rows]}


@app.post("/api/questions")
async def create_question(
    req: Request,
    _: Annotated[dict, Depends(require_role("teacher", "admin"))],
    body: CreateQuestionBody,
):
    pool: asyncpg.Pool = req.app.state.pool
    code = normalize_string(body.code)
    title = normalize_string(body.title)
    difficulty = normalize_string(body.difficulty) or "初级"
    category = normalize_string(body.category) or ""
    description = (
        "" if body.description is None else str(body.description)
    )
    requirements = (
        "" if body.requirements is None else str(body.requirements)
    )
    starter_code = (
        "" if body.starter_code is None else str(body.starter_code)
    )

    if not code or not title:
        raise HTTPException(
            status_code=400, detail="题目编号 code 与标题 title 不能为空"
        )
    if len(code) > 32:
        raise HTTPException(
            status_code=400, detail="题目编号过长（最多 32 字符）"
        )

    try:
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                INSERT INTO questions (code, title, difficulty, category,
                    description, requirements, starter_code)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING id, code, title, difficulty, category, description,
                    requirements, starter_code, created_at
                """,
                code,
                title,
                difficulty,
                category,
                description,
                requirements,
                starter_code,
            )
    except asyncpg.UniqueViolationError:
        raise HTTPException(status_code=409, detail="题目编号已存在")
    except asyncpg.PostgresError:
        log.exception("create_question")
        raise HTTPException(status_code=500, detail="保存题目失败")

    return JSONResponse(
        status_code=201,
        content=jsonable_encoder({"question": dict(row)}),
    )


@app.get("/api/questions/{code}/submissions")
async def question_submissions(
    req: Request,
    code: str,
    user: Annotated[dict, Depends(require_user)],
):
    pool: asyncpg.Pool = req.app.state.pool
    code = normalize_string(code)
    try:
        async with pool.acquire() as conn:
            qrow = await conn.fetchrow(
                "SELECT id FROM questions WHERE code = $1", code
            )
            if not qrow:
                raise HTTPException(status_code=404, detail="题目不存在")
            rows = await conn.fetch(
                """
                SELECT id, code, status, message, created_at
                FROM submissions
                WHERE question_id = $1 AND user_id = $2
                ORDER BY created_at DESC
                LIMIT 50
                """,
                qrow["id"],
                user_sub_int(user),
            )
    except HTTPException:
        raise
    except asyncpg.PostgresError:
        log.exception("submissions")
        raise HTTPException(status_code=500, detail="读取历史失败")

    return {"submissions": [dict(r) for r in rows]}


@app.get("/api/questions/{code}")
async def get_question(req: Request, code: str):
    pool: asyncpg.Pool = req.app.state.pool
    code = normalize_string(code)
    if not code:
        raise HTTPException(status_code=400, detail="缺少题目编号")

    try:
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                SELECT id, code, title, difficulty, category, description,
                    requirements, starter_code, created_at
                FROM questions WHERE code = $1
                """,
                code,
            )
    except asyncpg.PostgresError:
        log.exception("get_question")
        raise HTTPException(status_code=500, detail="读取题目失败")

    if not row:
        raise HTTPException(status_code=404, detail="题目不存在")
    return {"question": dict(row)}


@app.post("/api/submissions")
async def post_submission(
    req: Request,
    user: Annotated[dict, Depends(require_user)],
    body: SubmissionBody,
):
    pool: asyncpg.Pool = req.app.state.pool
    code = normalize_string(body.question_code)
    code_text = "" if body.code is None else str(body.code)
    if not code:
        raise HTTPException(status_code=400, detail="缺少 question_code")
    if not code_text.strip():
        raise HTTPException(status_code=400, detail="代码不能为空")

    try:
        async with pool.acquire() as conn:
            qrow = await conn.fetchrow(
                "SELECT id FROM questions WHERE code = $1", code
            )
            if not qrow:
                raise HTTPException(status_code=404, detail="题目不存在")
            status = "pass"
            message = "已保存（静态占位：未接真实编译器）"
            ins = await conn.fetchrow(
                """
                INSERT INTO submissions (user_id, question_id, code, status, message)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id, status, message, created_at
                """,
                user_sub_int(user),
                qrow["id"],
                code_text,
                status,
                message,
            )
    except HTTPException:
        raise
    except asyncpg.PostgresError:
        log.exception("submission")
        raise HTTPException(status_code=500, detail="提交失败")

    return JSONResponse(
        status_code=201,
        content=jsonable_encoder({"submission": dict(ins)}),
    )


@app.get("/api/health")
async def health(req: Request):
    pool: asyncpg.Pool = req.app.state.pool
    try:
        async with pool.acquire() as conn:
            await conn.execute("SELECT 1")
        return {"ok": True, "db": "up"}
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={"ok": False, "db": "down", "error": str(e)},
        )


def _mount_repo_static(app: FastAPI) -> None:
    """部署到 Render 等同域打开根目录 *.html（原 Express 静态目录行为）。"""
    from pathlib import Path

    from fastapi.staticfiles import StaticFiles

    root = Path(__file__).resolve().parent.parent.parent
    marker = root / "relilearn_c_teaching_system.html"
    if marker.is_file():
        app.mount(
            "/",
            StaticFiles(directory=str(root), html=False),
            name="site",
        )


_mount_repo_static(app)


def run() -> None:
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=port(),
        reload=False,
    )


if __name__ == "__main__":
    run()
