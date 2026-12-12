from __future__ import annotations

import argparse
import hashlib
import getpass
import hmac
import json
import mimetypes
import os
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("POLARIS_DATA_DIR", BASE_DIR / "data")).resolve()
UPLOAD_DIR = Path(os.environ.get("POLARIS_UPLOAD_DIR", DATA_DIR / "uploads")).resolve()
DB_PATH = Path(os.environ.get("POLARIS_DB_PATH", DATA_DIR / "polaris-guide.sqlite3")).resolve()
SECRET = os.environ.get("POLARIS_SECRET_KEY", "")
COOKIE_NAME = "polaris_session"
SESSION_SECONDS = 7 * 24 * 60 * 60
MAX_UPLOAD = 12 * 1024 * 1024
ALLOWED_IMAGES = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"}

app = FastAPI(title="Polaris Guide API", version="1.0.0")


def db() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=20)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    with db() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
            created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS content (
            id TEXT PRIMARY KEY,
            kind TEXT NOT NULL,
            slug TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            body TEXT NOT NULL DEFAULT '',
            image_url TEXT NOT NULL DEFAULT '',
            parent_id TEXT REFERENCES content(id) ON DELETE CASCADE,
            sort_order INTEGER NOT NULL DEFAULT 0,
            published INTEGER NOT NULL DEFAULT 1,
            extra_json TEXT NOT NULL DEFAULT '{}',
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS content_parent_order ON content(parent_id, sort_order);
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS user_progress (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            completed_json TEXT NOT NULL DEFAULT '[]',
            updated_at INTEGER NOT NULL
        );
        """)
    if not SECRET:
        raise RuntimeError("Set POLARIS_SECRET_KEY before starting Polaris Guide.")


def password_hash(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
    return salt.hex() + "$" + digest.hex()


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split("$", 1)
        candidate = password_hash(password, bytes.fromhex(salt_hex)).split("$", 1)[1]
        return hmac.compare_digest(candidate, digest_hex)
    except (ValueError, TypeError):
        return False


def sign_session(payload: dict[str, Any]) -> str:
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode()
    encoded = __import__("base64").urlsafe_b64encode(raw).rstrip(b"=").decode()
    sig = hmac.new(SECRET.encode(), encoded.encode(), hashlib.sha256).hexdigest()
    return encoded + "." + sig


def read_session(token: str | None) -> dict[str, Any] | None:
    if not token or "." not in token:
        return None
    encoded, signature = token.rsplit(".", 1)
    expected = hmac.new(SECRET.encode(), encoded.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        return None
    try:
        padded = encoded + "=" * (-len(encoded) % 4)
        payload = json.loads(__import__("base64").urlsafe_b64decode(padded))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def current_user(request: Request) -> dict[str, Any]:
    payload = read_session(request.cookies.get(COOKIE_NAME))
    if not payload:
        raise HTTPException(status_code=401, detail="Please log in.")
    with db() as conn:
        row = conn.execute("SELECT id, username, role FROM users WHERE id=?", (payload.get("uid"),)).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Session is no longer valid.")
    return dict(row)


def admin_user(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required.")
    return user


class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=1, max_length=200)


class ContentInput(BaseModel):
    kind: str = Field(min_length=1, max_length=40)
    slug: str = Field(min_length=1, max_length=120, pattern=r"^[a-z0-9][a-z0-9-]*$")
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(default="", max_length=1000)
    body: str = Field(default="", max_length=500000)
    image_url: str = Field(default="", max_length=2000)
    parent_id: str | None = None
    sort_order: int = 0
    published: bool = True
    extra: dict[str, Any] = Field(default_factory=dict)


def content_dict(row: sqlite3.Row) -> dict[str, Any]:
    item = dict(row)
    item["published"] = bool(item["published"])
    item["extra"] = json.loads(item.pop("extra_json") or "{}")
    return item


@app.on_event("startup")
def startup() -> None:
    init_db()


class SiteDataInput(BaseModel):
    value: dict[str, Any]


class ProgressInput(BaseModel):
    completed: list[str] = Field(default_factory=list, max_length=5000)


@app.get("/api/site-data")
def get_site_data() -> dict[str, Any]:
    with db() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key='site_cms'").fetchone()
    return {"value": json.loads(row["value"]) if row else None}


@app.put("/api/site-data")
def put_site_data(data: SiteDataInput, _: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    encoded = json.dumps(data.value, ensure_ascii=False, separators=(",", ":"))
    if len(encoded.encode("utf-8")) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Site content exceeds the 8 MB limit.")
    with db() as conn:
        conn.execute(
            "INSERT INTO settings(key,value,updated_at) VALUES('site_cms',?,?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at",
            (encoded, int(time.time()))
        )
    return {"saved": True, "bytes": len(encoded.encode("utf-8"))}


@app.get("/api/progress")
def get_progress(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    with db() as conn:
        row = conn.execute("SELECT completed_json FROM user_progress WHERE user_id=?", (user["id"],)).fetchone()
    return {"completed": json.loads(row["completed_json"]) if row else [], "initialized": row is not None}


@app.put("/api/progress")
def put_progress(data: ProgressInput, user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    completed = list(dict.fromkeys(item[:300] for item in data.completed if isinstance(item, str) and item.strip()))
    encoded = json.dumps(completed, ensure_ascii=False, separators=(",", ":"))
    with db() as conn:
        conn.execute(
            "INSERT INTO user_progress(user_id,completed_json,updated_at) VALUES(?,?,?) "
            "ON CONFLICT(user_id) DO UPDATE SET completed_json=excluded.completed_json, updated_at=excluded.updated_at",
            (user["id"], encoded, int(time.time()))
        )
    return {"saved": True, "count": len(completed)}


@app.get("/api/health")
def health() -> dict[str, Any]:
    with db() as conn:
        conn.execute("SELECT 1").fetchone()
        count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    return {"ok": True, "service": "Polaris Guide", "database": "SQLite", "users": count}


@app.post("/api/auth/register")
def register(data: Credentials) -> dict[str, Any]:
    username = data.username.strip()
    try:
        with db() as conn:
            cur = conn.execute(
                "INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
                (username, password_hash(data.password), "user", int(time.time()))
            )
            return {"created": True, "user": {"id": cur.lastrowid, "username": username, "role": "user"}}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="That username is already registered.")


@app.post("/api/auth/login")
def login(data: Credentials) -> JSONResponse:
    with db() as conn:
        row = conn.execute("SELECT * FROM users WHERE username=? COLLATE NOCASE", (data.username.strip(),)).fetchone()
    if not row or not verify_password(data.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect username or password.")
    token = sign_session({"uid": row["id"], "exp": int(time.time()) + SESSION_SECONDS, "nonce": secrets.token_hex(8)})
    response = JSONResponse({"ok": True, "user": {"id": row["id"], "username": row["username"], "role": row["role"]}})
    response.set_cookie(COOKIE_NAME, token, httponly=True, secure=os.environ.get("POLARIS_COOKIE_SECURE", "0") == "1",
                        samesite="lax", max_age=SESSION_SECONDS, path="/")
    return response


@app.post("/api/auth/logout")
def logout() -> JSONResponse:
    response = JSONResponse({"ok": True})
    response.delete_cookie(COOKIE_NAME, path="/")
    return response


@app.get("/api/auth/me")
def me(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    return {"user": user}


@app.get("/api/content")
def list_content(parent_id: str | None = None, kind: str | None = None) -> dict[str, Any]:
    sql = "SELECT * FROM content WHERE published=1"
    args: list[Any] = []
    if parent_id is None:
        sql += " AND parent_id IS NULL"
    else:
        sql += " AND parent_id=?"
        args.append(parent_id)
    if kind:
        sql += " AND kind=?"
        args.append(kind)
    sql += " ORDER BY sort_order, title COLLATE NOCASE"
    with db() as conn:
        rows = conn.execute(sql, args).fetchall()
    return {"items": [content_dict(row) for row in rows]}


@app.get("/api/admin/content")
def admin_list_content(_: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    with db() as conn:
        rows = conn.execute("SELECT * FROM content ORDER BY parent_id, sort_order, title COLLATE NOCASE").fetchall()
    return {"items": [content_dict(row) for row in rows]}


@app.post("/api/admin/content")
def create_content(data: ContentInput, _: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    now = int(time.time())
    item_id = uuid.uuid4().hex
    try:
        with db() as conn:
            conn.execute("""INSERT INTO content
                (id,kind,slug,title,description,body,image_url,parent_id,sort_order,published,extra_json,created_at,updated_at)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (item_id,data.kind,data.slug,data.title,data.description,data.body,data.image_url,data.parent_id,
                 data.sort_order,int(data.published),json.dumps(data.extra),now,now))
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"Could not create content: {exc}")
    return {"created": True, "id": item_id}


@app.put("/api/admin/content/{item_id}")
def update_content(item_id: str, data: ContentInput, _: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    with db() as conn:
        cur = conn.execute("""UPDATE content SET kind=?,slug=?,title=?,description=?,body=?,image_url=?,parent_id=?,
            sort_order=?,published=?,extra_json=?,updated_at=? WHERE id=?""",
            (data.kind,data.slug,data.title,data.description,data.body,data.image_url,data.parent_id,data.sort_order,
             int(data.published),json.dumps(data.extra),int(time.time()),item_id))
        if not cur.rowcount:
            raise HTTPException(status_code=404, detail="Content not found.")
    return {"updated": True, "id": item_id}


@app.delete("/api/admin/content/{item_id}")
def delete_content(item_id: str, _: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    with db() as conn:
        cur = conn.execute("DELETE FROM content WHERE id=?", (item_id,))
        if not cur.rowcount:
            raise HTTPException(status_code=404, detail="Content not found.")
    return {"deleted": True, "id": item_id}


@app.post("/api/admin/upload")
async def upload_image(file: UploadFile = File(...), _: dict[str, Any] = Depends(admin_user)) -> dict[str, str]:
    if file.content_type not in ALLOWED_IMAGES:
        raise HTTPException(status_code=415, detail="Upload a JPG, PNG, WebP, GIF, or AVIF image.")
    data = await file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(status_code=413, detail="Image exceeds the 12 MB limit.")
    ext = mimetypes.guess_extension(file.content_type) or ".img"
    name = uuid.uuid4().hex + ext
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": "/uploads/" + name, "filename": name}


@app.get("/api/admin/users")
def admin_users(_: dict[str, Any] = Depends(admin_user)) -> dict[str, Any]:
    with db() as conn:
        rows = conn.execute("SELECT id,username,role,created_at FROM users ORDER BY created_at DESC").fetchall()
    return {"users": [dict(row) for row in rows]}


# Serve user-uploaded media and the existing static frontend. Sensitive server/data paths are never exposed.
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR, check_dir=False), name="uploads")


@app.get("/{asset_path:path}", include_in_schema=False)
def frontend(asset_path: str):
    if not asset_path:
        asset_path = "index.html"
    candidate = (BASE_DIR / asset_path).resolve()
    if BASE_DIR not in candidate.parents and candidate != BASE_DIR:
        raise HTTPException(status_code=404)
    relative = candidate.relative_to(BASE_DIR).as_posix()
    if relative.startswith(("server/", "data/", "backups/")) or relative.startswith(".") or "/." in relative:
        raise HTTPException(status_code=404)
    if candidate.is_dir():
        candidate = candidate / "index.html"
    if not candidate.is_file():
        raise HTTPException(status_code=404)
    return FileResponse(candidate)


def create_admin(username: str, password: str) -> None:
    init_db()
    with db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE username=? COLLATE NOCASE", (username,)).fetchone()
        if existing:
            conn.execute("UPDATE users SET password_hash=?, role='admin' WHERE id=?",
                         (password_hash(password), existing["id"]))
            print(f"Updated administrator account: {username}")
        else:
            conn.execute("INSERT INTO users(username,password_hash,role,created_at) VALUES(?,?,?,?)",
                         (username,password_hash(password),"admin",int(time.time())))
            print(f"Created administrator account: {username}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["create-admin"])
    parser.add_argument("--username", required=True)
    parser.add_argument("--password", help="Optional; if omitted, prompt securely.")
    args = parser.parse_args()
    password = args.password or getpass.getpass("New admin password: ")
    if not args.password:
        confirm = getpass.getpass("Confirm admin password: ")
        if password != confirm:
            raise SystemExit("Passwords do not match.")
    create_admin(args.username, password)
